import 'dart:convert';
import 'dart:io';

import 'package:egg_tray_counter/app/app_version.dart';
import 'package:egg_tray_counter/features/capture/guided_capture_pane.dart';
import 'package:egg_tray_counter/features/home/home_screen.dart';
import 'package:egg_tray_counter/features/scan_flow/scan_flow_screen.dart';
import 'package:egg_tray_counter/models/capture_view.dart';
import 'package:egg_tray_counter/models/extra_capture.dart';
import 'package:egg_tray_counter/models/scan_result.dart';
import 'package:egg_tray_counter/models/scan_session.dart';
import 'package:egg_tray_counter/services/api_client.dart';
import 'package:egg_tray_counter/services/device_auth.dart';
import 'package:egg_tray_counter/services/frame_preflight.dart';
import 'package:egg_tray_counter/services/history_database.dart';
import 'package:egg_tray_counter/services/pending_scans.dart';
import 'package:egg_tray_counter/services/scan_failure.dart';
import 'package:egg_tray_counter/services/settings_store.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:image/image.dart' as img;
import 'package:image_picker_platform_interface/image_picker_platform_interface.dart';

import 'support/fake_server.dart';
import 'support/grid_06_fixtures.dart';
import 'support/multipart.dart';

const _base = 'https://staging.example.test';

class _Settings implements SettingsStore {
  _Settings({this.gallery = true});

  final bool gallery;

  @override
  Future<String> getBaseUrl() async => _base;
  @override
  Future<void> setBaseUrl(String value) async {}
  @override
  Future<PoseCalibration> getPoseCalibration() async => PoseCalibration.none;
  @override
  Future<void> setPoseCalibration(PoseCalibration calibration) async {}
  @override
  Future<void> clearPoseCalibration() async {}
  @override
  Future<String?> getHeightPilot() async => null;
  @override
  Future<void> setHeightPilot(String json) async {}
  @override
  Future<bool> getGalleryUploads() async => gallery;
  @override
  Future<void> setGalleryUploads(bool value) async {}
  @override
  Future<String?> getOperatorName() async => null;
  @override
  Future<void> setOperatorName(String value) async {}
}

class _History extends HistoryDatabase {
  final List<ScanResult> saved = [];

  @override
  Future<void> save(
    ScanResult result, {
    String appVersion = kAppVersion,
  }) async => saved.add(result);

  @override
  Future<List<ScanHistoryEntry>> recent({int limit = 20}) async => const [];
}

/// Unfinished scans in memory: rows, sessions and kept answers.
class _Pending implements PendingScanStore {
  final Map<String, PendingScanRow> rows = {};
  final Map<String, ScanSession> sessions = {};
  final Map<String, Map<String, dynamic>> results = {};

  void add(String scanId, {bool bodySent = false, Map<String, dynamic>? kept}) {
    rows[scanId] = PendingScanRow(
      scanId: scanId,
      createdAt: DateTime.utc(2026, 10, 15, 9),
      state: kept != null ? 'result_received' : 'failed',
      bodySent: bodySent,
    );
    sessions[scanId] = _session(scanId);
    if (kept != null) results[scanId] = kept;
  }

  void _update(String scanId, {String? state, String? error, bool? sent}) {
    final row = rows[scanId];
    if (row == null) return;
    rows[scanId] = PendingScanRow(
      scanId: scanId,
      createdAt: row.createdAt,
      state: state ?? row.state,
      attempts: row.attempts,
      lastErrorClass: error ?? row.lastErrorClass,
      bodySent: sent ?? row.bodySent,
    );
  }

  @override
  Future<PendingScanRow?> find(String scanId) async => rows[scanId];
  @override
  Future<PendingScanRow?> latest() async => rows.values.lastOrNull;
  @override
  Future<PendingScanRow> create(ScanSession session) async {
    add(session.scanId);
    return rows[session.scanId]!;
  }

  @override
  Future<void> recordAttempt(String scanId) async =>
      _update(scanId, state: 'uploading');
  @override
  Future<void> markBodySent(String scanId) async => _update(scanId, sent: true);
  @override
  Future<void> markFailed(String scanId, String errorClass) async =>
      _update(scanId, state: 'failed', error: errorClass);
  @override
  Future<void> storeResult(String scanId, Map<String, dynamic> body) async =>
      results[scanId] = body;
  @override
  Future<Map<String, dynamic>?> storedResult(String scanId) async =>
      results[scanId];
  @override
  Future<void> clearResult(String scanId) async => results.remove(scanId);
  @override
  Future<ScanSession> restore(String scanId) async => sessions[scanId]!;
  @override
  Future<void> remove(String scanId) async {
    rows.remove(scanId);
    results.remove(scanId);
  }

  @override
  Future<void> sweep() async {}
}

/// A complete session whose photo files are never read (nothing here
/// uploads): LEFT carries cell ID A1, as in [scanBody].
ScanSession _session(String scanId) {
  final session = ScanSession(scanId: scanId);
  for (final view in CaptureView.values) {
    session.setPath(
      view,
      '/no-such-dir/${view.name}-$scanId.jpg',
      cellId: view == CaptureView.left ? 'A1' : '',
      evidence: '{"view":"${view.name}"}',
    );
  }
  return session;
}

/// Labels of every button on screen.
List<String> _buttons(WidgetTester tester) => tester
    .widgetList<Text>(
      find.descendant(
        of: find.byWidgetPredicate((w) => w is ButtonStyleButton),
        matching: find.byType(Text),
      ),
    )
    .map((text) => text.data ?? '')
    .toList();

String _title(WidgetTester tester) =>
    tester.widget<Text>(find.byKey(const ValueKey('failure-title'))).data!;

/// The gallery picker, always choosing [path].
class _Picker extends ImagePickerPlatform {
  _Picker(this.path);

  final String path;

  @override
  Future<XFile?> getImageFromSource({
    required ImageSource source,
    ImagePickerOptions options = const ImagePickerOptions(),
  }) async => XFile(path);
}

void main() {
  late NoWait wait;
  late DeviceAuth auth;
  late _Pending pending;
  late _History history;

  setUp(() {
    wait = NoWait();
    auth = DeviceAuth(store: InMemorySecretStore());
    pending = _Pending();
    history = _History();
  });

  ApiClient Function(String) clientFor(FakeServer server) =>
      (base) => ApiClient(
        base,
        adapter: server,
        deviceAuth: auth,
        delay: wait.call,
        now: wait.clock,
      );

  void tallView(WidgetTester tester) {
    tester.view.physicalSize = const Size(1200, 3200);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
  }

  group('failure screen per class (a resumed scan through a fake server)', () {
    Future<void> resume(
      WidgetTester tester,
      FakeServer server,
      String scanId, {
      bool bodySent = false,
    }) async {
      tallView(tester);
      pending.add(scanId, bodySent: bodySent);
      await tester.pumpWidget(
        MaterialApp(
          home: ScanFlowScreen(
            cameras: const [],
            settings: _Settings(),
            history: history,
            pendingScans: pending,
            uploadPhotos: true,
            resume: pending.sessions[scanId],
            clientFor: clientFor(server),
          ),
        ),
      );
      // A resume claims nothing about the photos before the server answers.
      expect(find.text('Contacting the server...'), findsOneWidget);
      await tester.pumpAndSettle();
    }

    testWidgets('rejected (403 scan_forbidden): no retry, only a new scan or '
        'a retake, and the scan is forgotten', (tester) async {
      final server = FakeServer({
        'GET /health': [reply(jobsHealth)],
        'GET /v1/scans/f1/result': [
          reply(
            detail('scan_forbidden', 'This scan belongs to another device'),
            403,
          ),
        ],
      });
      await resume(tester, server, 'f1');
      expect(_title(tester), 'SCAN REJECTED');
      expect(
        _buttons(tester),
        unorderedEquals([
          'NEW SCAN',
          'RETAKE LEFT',
          'RETAKE RIGHT',
          'RETAKE STRAIGHT',
          'CLOSE',
        ]),
      );
      expect(pending.rows, isEmpty);
    });

    testWidgets('not authorised: CHECK APPROVAL only', (tester) async {
      final server = FakeServer({
        'GET /health': [reply(jobsHealth)],
        'GET /v1/scans/f2/result': [reply(detail('device_pending'), 403)],
      });
      await resume(tester, server, 'f2');
      expect(_title(tester), 'PHONE NOT AUTHORISED');
      expect(_buttons(tester), [
        'CHECK APPROVAL',
        'CLOSE - RESUME LATER FROM HOME',
      ]);
      expect(pending.rows['f2']?.lastErrorClass, 'not_authorised');
    });

    testWidgets('an unexpected answer is a processing failure with RETRY, and '
        'the scan is kept', (tester) async {
      final server = FakeServer({
        'GET /health': [reply(jobsHealth)],
        'GET /v1/scans/f3/result': [reply(detail('teapot'), 418)],
      });
      await resume(tester, server, 'f3');
      expect(_title(tester), 'PROCESSING FAILED');
      expect(_buttons(tester), ['RETRY', 'CLOSE - RESUME LATER FROM HOME']);
      expect(pending.rows['f3']?.lastErrorClass, 'processing_failed');
    });

    testWidgets('an answer for another scan is an app error with TRY AGAIN, '
        'and is not kept', (tester) async {
      final server = FakeServer({
        'GET /health': [reply(jobsHealth)],
        'GET /v1/scans/f4/result': [reply(scanBody('someone-else'))],
      });
      await resume(tester, server, 'f4');
      expect(_title(tester), 'APP ERROR');
      expect(_buttons(tester), ['TRY AGAIN', 'CLOSE - RESUME LATER FROM HOME']);
      expect(pending.results, isEmpty);
    });

    testWidgets('no server: upload failed with RETRY UPLOAD', (tester) async {
      final server = FakeServer({
        'GET /health': [dropBeforeBody()],
      });
      await resume(tester, server, 'f5');
      expect(_title(tester), 'UPLOAD FAILED');
      expect(_buttons(tester), [
        'RETRY UPLOAD',
        'CLOSE - RESUME LATER FROM HOME',
      ]);
    });

    testWidgets('photos sent, no answer for 3 minutes: KEEP WAITING and SEND '
        'PHOTOS AGAIN', (tester) async {
      final server = FakeServer({
        'GET /health': [reply(jobsHealth)],
        'GET /v1/scans/f6/result': [dropBeforeBody()],
      });
      await resume(tester, server, 'f6', bodySent: true);
      expect(_title(tester), 'RESULT NOT RECEIVED YET');
      expect(_buttons(tester), [
        'KEEP WAITING',
        'SEND PHOTOS AGAIN',
        'CLOSE - RESUME LATER FROM HOME',
      ]);
      expect(wait.elapsed, greaterThanOrEqualTo(const Duration(minutes: 3)));
      expect(server.log.where((r) => r.startsWith('POST')), isEmpty);
    });

    testWidgets('a stored result finishes the scan', (tester) async {
      final server = FakeServer({
        'GET /health': [reply(jobsHealth)],
        'GET /v1/scans/f7/result': [reply(scanBody('f7'))],
      });
      await resume(tester, server, 'f7', bodySent: true);
      expect(find.text('Scan result'), findsOneWidget);
      expect(history.saved.single.scanId, 'f7');
      expect(pending.rows, isEmpty);
    });

    testWidgets('a result naming a view this app cannot take shows text, '
        'never a RETAKE LEFT button (app 0.7.0)', (tester) async {
      final body = scanBody('f8')
        ..['rescan'] = {'recommended_view': 'corner', 'reason': 'x'}
        ..['block'] = {
          ...(scanBody('f8')['block'] as Map<String, dynamic>),
          'total_trays': null,
          'status': 'conflict',
        };
      final server = FakeServer({
        'GET /health': [reply(jobsHealth)],
        'GET /v1/scans/f8/result': [reply(body)],
      });
      await resume(tester, server, 'f8', bodySent: true);
      expect(find.byKey(const ValueKey('retake-unknown-view')), findsOneWidget);
      expect(_buttons(tester).where((b) => b.startsWith('RETAKE')), isEmpty);
    });

    testWidgets('a result naming STRAIGHT keeps its RETAKE STRAIGHT button', (
      tester,
    ) async {
      final straight = scanBody('f9')
        ..['block'] = {
          ...(scanBody('f9')['block'] as Map<String, dynamic>),
          'total_trays': null,
          'status': 'conflict',
        };
      final second = FakeServer({
        'GET /health': [reply(jobsHealth)],
        'GET /v1/scans/f9/result': [reply(straight)],
      });
      await resume(tester, second, 'f9', bodySent: true);
      expect(_buttons(tester), contains('RETAKE STRAIGHT'));
    });

    testWidgets(
      'a server that keeps no results offers only SEND PHOTOS AGAIN',
      (tester) async {
        tallView(tester);
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: ScanFailurePane(
                failure: const ScanFailure(
                  ScanFailureKind.resultLost,
                  'm',
                  serverKeepsResult: false,
                ),
                device: null,
                displayCode: null,
                onRetry: () {},
                onKeepWaiting: () {},
                onSendAgain: () {},
                onCheckApproval: () {},
                onRetake: (_) {},
                onNewScan: () {},
                onClose: () {},
              ),
            ),
          ),
        );
        expect(_title(tester), 'RESULT NOT RECEIVED');
        expect(_buttons(tester), [
          'SEND PHOTOS AGAIN',
          'CLOSE - RESUME LATER FROM HOME',
        ]);
      },
    );
  });

  group('home screen', () {
    Future<void> openHome(WidgetTester tester, FakeServer server, {bool gallery = true}) async {
      tallView(tester);
      await tester.pumpWidget(
        MaterialApp(
          home: HomeScreen(
            settings: _Settings(gallery: gallery),
            history: history,
            pendingScans: pending,
            clientFor: clientFor(server),
          ),
        ),
      );
      await tester.pumpAndSettle();
    }

    testWidgets('RESUME finishes a scan whose result is kept on the phone '
        'without the server', (tester) async {
      final server = FakeServer({
        'GET /health': [dropBeforeBody()],
      });
      pending.add('h1', bodySent: true, kept: scanBody('h1'));
      // No camera on the test host: RESUME falls back to the gallery screen.
      const camera = MethodChannel('plugins.flutter.io/camera');
      tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
        camera,
        (_) async => <Object>[],
      );
      addTearDown(
        () => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
          camera,
          null,
        ),
      );
      await openHome(tester, server);
      expect(find.textContaining('SERVER NOT REACHED'), findsOneWidget);
      await tester.tap(find.byKey(const ValueKey('resume-scan')));
      await tester.pumpAndSettle();
      expect(find.text('Scan result'), findsOneWidget);
      expect(history.saved.single.scanId, 'h1');
      expect(pending.rows, isEmpty);
      expect(server.log.where((r) => r != 'GET /health'), isEmpty);
    });

    testWidgets('DISCARD forgets the unfinished scan after a confirmation', (
      tester,
    ) async {
      final server = FakeServer({
        'GET /health': [reply(openHealth)],
      });
      pending.add('h2');
      await openHome(tester, server);
      expect(find.byKey(const ValueKey('resume-scan')), findsOneWidget);
      await tester.tap(find.text('DISCARD UNFINISHED SCAN'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('DISCARD'));
      await tester.pumpAndSettle();
      expect(pending.rows, isEmpty);
      expect(find.byKey(const ValueKey('resume-scan')), findsNothing);
    });

    testWidgets('a device check that gets no answer does not block a scan', (
      tester,
    ) async {
      final server = FakeServer({
        'GET /health': [reply(jobsHealth)],
        'POST /v1/devices': [dropBeforeBody()],
      });
      await openHome(tester, server);
      expect(find.byKey(const ValueKey('device-status')), findsOneWidget);
      expect(find.textContaining('DEVICE NOT CHECKED'), findsOneWidget);
      await tester.tap(find.textContaining('GALLERY'));
      await tester.pumpAndSettle();
      expect(find.text('Upload photos'), findsOneWidget);
    });

    testWidgets('the gallery scan button is shown only with the developer switch on', (tester) async {
      final server = FakeServer({
        'GET /health': [reply(jobsHealth)],
        'POST /v1/devices': [dropBeforeBody()],
      });
      await openHome(tester, server, gallery: false);
      expect(find.textContaining('CAMERA'), findsOneWidget);
      expect(find.textContaining('GALLERY'), findsNothing);
    });

    testWidgets('a phone the server says is pending cannot start a scan', (
      tester,
    ) async {
      final server = FakeServer({
        'GET /health': [reply(jobsHealth)],
        'POST /v1/devices': [
          reply({'status': 'pending'}, 201),
        ],
        'GET /v1/devices/me': [reply(detail('device_pending'), 403)],
      });
      await openHome(tester, server);
      await tester.tap(find.textContaining('GALLERY'));
      await tester.pumpAndSettle();
      expect(find.text('Upload photos'), findsNothing);
      expect(find.textContaining('waiting for approval'), findsWidgets);
    });
  });

  group('0.5.0 result screen', () {
    testWidgets("an older server's confirmed result is shown as an estimate "
        'and never says exact or confirmed; a resumed scan is not asked to '
        'declare', (tester) async {
      tallView(tester);
      final body = scanBody('k1');
      body['block'] = {
        ...body['block'] as Map<String, dynamic>,
        'status': 'confirmed',
        'confirmed_basis': ['declaration'],
        'note': 'Interior declared full by the operator.',
        'grid': [
          [
            {
              'x': 0,
              'y': 0,
              'status': 'verified',
              'stack_present': true,
              'z_layers': 59,
            },
          ],
        ],
        'inventory': {
          'physical_layers_observed': 59,
          'physical_layers_computed': 0,
          'physical_layers_declared': 0,
          'eligible_egg_trays': {
            'value': 59,
            'basis': 'declared',
            'note': 'occupancy declared by the operator',
          },
          'empty_cover_layers': {'value': null, 'basis': 'unknown'},
          'unknown_occupancy_layers': 0,
          'unknown_cells': 0,
        },
      };
      pending.add('k1', bodySent: true, kept: body);
      await tester.pumpWidget(
        MaterialApp(
          home: ScanFlowScreen(
            cameras: const [],
            settings: _Settings(),
            history: history,
            pendingScans: pending,
            uploadPhotos: true,
            resume: pending.sessions['k1'],
            clientFor: clientFor(
              FakeServer({
                'GET /health': [reply(jobsHealth)],
              }),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Scan result'), findsOneWidget);
      expect(find.text('DECLARE THE BLOCK'), findsNothing);
      expect(find.text('BLOCK ESTIMATE'), findsOneWidget);
      expect(find.text('ESTIMATE (OLDER SERVER)'), findsOneWidget);
      expect(
        find.text('Counted 59 + Assumed 0 = Estimated 59 tray layers'),
        findsOneWidget,
      );
      expect(find.text('Egg-filled trays: 59 (declared)'), findsOneWidget);
      final words = tester
          .widgetList<Text>(find.byType(Text))
          .map((t) => t.data ?? t.textSpan?.toPlainText() ?? '')
          .join(' | ')
          .toLowerCase();
      expect(words, isNot(contains('exact')));
      expect(words, isNot(contains('confirmed')));
      expect(words, isNot(contains('physically verified')));
      expect(history.saved.single.resultStatus, 'confirmed');
    });

    Future<void> showResumed(
      WidgetTester tester,
      String scanId,
      Map<String, dynamic> block,
    ) async {
      tallView(tester);
      final body = scanBody(scanId)..['block'] = block;
      pending.add(scanId, bodySent: true, kept: body);
      await tester.pumpWidget(
        MaterialApp(
          home: ScanFlowScreen(
            cameras: const [],
            settings: _Settings(),
            history: history,
            pendingScans: pending,
            uploadPhotos: true,
            resume: pending.sessions[scanId],
            clientFor: clientFor(
              FakeServer({
                'GET /health': [reply(jobsHealth)],
              }),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
    }

    testWidgets('a 0.6.0 estimate shows counted + assumed on the result '
        'screen and saves the estimate', (tester) async {
      await showResumed(tester, 'g6', h2Block06());
      expect(find.text('BLOCK ESTIMATE'), findsOneWidget);
      expect(
        find.text(
          'Counted 157 + Assumed 79 (range 75–80) = Estimated 236 tray layers',
        ),
        findsOneWidget,
      );
      expect(find.byKey(const ValueKey('assumption-line')), findsOneWidget);
      expect(find.text('Egg-filled trays: not checked'), findsOneWidget);
      final saved = history.saved.single;
      expect(saved.resultStatus, 'estimated');
      expect(saved.shownTrays, 236);
    });

    testWidgets('a 0.6.0 block withheld for depth shows the provisional '
        'figures but saves no total', (tester) async {
      await showResumed(tester, 'g7', s25Block06());
      expect(find.text('RETAKE NEEDED'), findsOneWidget);
      expect(find.text('NOT RELEASED: DEPTH NOT PROVEN'), findsOneWidget);
      expect(
        find.text('DECLARE THE BLOCK SIZE AND SCAN AGAIN'),
        findsOneWidget,
      );
      final saved = history.saved.single;
      expect(saved.resultStatus, 'needs_view');
      expect(saved.shownTrays, isNull);
      expect(saved.block!.totalTrays, isNull);
    });
  });

  group('blind declaration in the scan flow', () {
    late Directory dir;
    late ImagePickerPlatform previousPicker;

    setUp(() {
      dir = Directory.systemTemp.createTempSync('declaration_flow');
      final image = img.Image(width: 480, height: 480);
      for (final pixel in image) {
        final value = ((pixel.x ~/ 8 + pixel.y ~/ 8) % 2 == 0) ? 65 : 190;
        pixel.setRgb(value, value, value);
      }
      final photo = File('${dir.path}/block.png')
        ..writeAsBytesSync(img.encodePng(image));
      previousPicker = ImagePickerPlatform.instance;
      ImagePickerPlatform.instance = _Picker(photo.path);
    });

    tearDown(() {
      ImagePickerPlatform.instance = previousPicker;
      try {
        dir.deleteSync(recursive: true);
      } on FileSystemException {
        // Windows may still hold a file for a moment.
      }
    });

    /// Answers the count with the scan id the upload carried.
    Answer countReply() => (request) async {
      final parts = multipartParts(await readBody(request));
      return json(scanBody(parts.fields['scan_id']!, cellIds: const {}), 200);
    };

    /// Presses [key] on real time: the upload it starts reads the photo
    /// files, which fake time never finishes.
    Future<void> pressAndWaitForResult(WidgetTester tester, String key) async {
      await tester.ensureVisible(find.byKey(ValueKey(key)));
      final button = tester.widget<ButtonStyleButton>(find.byKey(ValueKey(key)));
      await tester.runAsync(() async {
        button.onPressed!();
        for (var i = 0; i < 100 && history.saved.isEmpty; i++) {
          await Future<void>.delayed(const Duration(milliseconds: 50));
        }
      });
      await tester.pumpAndSettle();
    }

    Future<void> pickThreePhotos(WidgetTester tester) async {
      for (final view in CaptureView.values) {
        await tester.tap(find.text(view.title));
        for (var i = 0; i < 20; i++) {
          await tester.runAsync(
            () => Future<void>.delayed(const Duration(milliseconds: 100)),
          );
          await tester.pump();
          if (find.text('Selected — tap to replace').evaluate().length >
              view.index) {
            break;
          }
        }
      }
      expect(find.text('Selected — tap to replace'), findsNWidgets(3));
      await tester.tap(find.byType(CheckboxListTile));
      await tester.pump();
      await tester.ensureVisible(find.text('UPLOAD AND COUNT'));
      await tester.tap(find.text('UPLOAD AND COUNT'));
      await tester.pump();
    }

    testWidgets('after the three photos the declaration is asked before '
        'anything is sent, and the upload carries it', (tester) async {
      tallView(tester);
      final server = FakeServer({
        'GET /health': [reply(jobsHealth)],
        'POST /v1/scans/count': [countReply()],
      });
      await tester.pumpWidget(
        MaterialApp(
          home: ScanFlowScreen(
            cameras: const [],
            settings: _Settings(),
            history: history,
            pendingScans: pending,
            uploadPhotos: true,
            clientFor: clientFor(server),
          ),
        ),
      );
      await pickThreePhotos(tester);
      // Blind: the declaration comes first, nothing has been uploaded.
      expect(find.text('DECLARE THE BLOCK'), findsOneWidget);
      expect(server.requests, isEmpty);
      expect(history.saved, isEmpty);
      expect(find.text('Scan result'), findsNothing);

      for (final key in ['decl-x-plus', 'decl-x-plus', 'decl-interior-full']) {
        await tester.ensureVisible(find.byKey(ValueKey(key)));
        await tester.tap(find.byKey(ValueKey(key)));
        await tester.pump();
      }
      await tester.enterText(find.byKey(const ValueKey('decl-operator')), 'OP7');
      await pressAndWaitForResult(tester, 'declare-continue');

      expect(find.text('Scan result'), findsOneWidget);
      final parts = multipartParts(
        server.calls('POST /v1/scans/count').single.body!,
      );
      final declared =
          jsonDecode(parts.fields['block_declaration']!) as Map<String, dynamic>;
      expect(declared['x'], 3);
      expect(declared['y'], 1);
      expect(declared['interior'], 'full');
      expect(declared['occupancy'], 'unknown');
      expect(declared['operator'], 'OP7');
      expect(declared['declared_at'], endsWith('Z'));
    });

    testWidgets('a skipped size can be supplied with the same guided photos '
        'before upload', (tester) async {
      tallView(tester);
      final messenger = tester.binding.defaultBinaryMessenger;
      for (final name in ['method', 'accelerometer', 'gyroscope']) {
        final channel = MethodChannel('dev.fluttercommunity.plus/sensors/$name');
        messenger.setMockMethodCallHandler(channel, (_) async => null);
        addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
      }
      final server = FakeServer({
        'GET /health': [reply(jobsHealth)],
        'POST /v1/scans/count': [countReply()],
      });
      await tester.pumpWidget(
        MaterialApp(
          home: ScanFlowScreen(
            cameras: const [],
            settings: _Settings(),
            history: history,
            pendingScans: pending,
            clientFor: clientFor(server),
          ),
        ),
      );
      Future<void> press(String key) async {
        final button = find.byKey(ValueKey(key));
        await tester.ensureVisible(button);
        await tester.tap(button);
        await tester.pump();
      }

      final pane = tester.widget<GuidedCapturePane>(
        find.byType(GuidedCapturePane),
      );
      final session = pane.session;
      final photo = '${dir.path}/block.png';
      for (final face in CaptureView.values) {
        session.setPath(face, photo);
      }
      pane.onComplete(session);
      await tester.pump();
      await press('declare-skip');
      // Stand in for camera captures with the local photo fixture.
      session.setExtra(ExtraView.corner, photo, side: kCornerFrontLeft);
      session.setExtra(ExtraView.elevated, photo);
      await press('extras-declare-size');
      for (final key in ['decl-x-plus', 'decl-x-plus', 'decl-y-plus', 'decl-y-plus']) {
        await press(key);
      }
      await press('declare-continue');
      expect(find.byKey(const ValueKey('extras-declare-size')), findsNothing);
      await press('edit-taps');
      await press('taps-done');
      expect(server.requests, isEmpty);
      await pressAndWaitForResult(tester, 'extras-upload');
      final parts = multipartParts(
        server.calls('POST /v1/scans/count').single.body!,
      );
      final size = jsonDecode(parts.fields['block_declaration']!) as Map<String, dynamic>;
      expect([size['x'], size['y']], [3, 3]);
      expect(parts.fields['scan_id'], session.scanId);
      expect(
        parts.files.keys,
        containsAll(['left', 'right', 'straight', 'corner', 'elevated']),
      );
      expect(parts.fields.containsKey('elevated_taps'), isFalse);
    });

    testWidgets('SKIP DECLARATION uploads without one', (tester) async {
      tallView(tester);
      final server = FakeServer({
        'GET /health': [reply(jobsHealth)],
        'POST /v1/scans/count': [countReply()],
      });
      await tester.pumpWidget(
        MaterialApp(
          home: ScanFlowScreen(
            cameras: const [],
            settings: _Settings(),
            history: history,
            pendingScans: pending,
            uploadPhotos: true,
            clientFor: clientFor(server),
          ),
        ),
      );
      await pickThreePhotos(tester);
      await pressAndWaitForResult(tester, 'declare-skip');
      expect(find.text('Scan result'), findsOneWidget);
      final parts = multipartParts(
        server.calls('POST /v1/scans/count').single.body!,
      );
      expect(parts.fields.containsKey('block_declaration'), isFalse);
    });
  });
}
