<p align="center"><img src="assets/readme/mascot.png" width="184" alt="A golden egg in a carton holding a clipboard"></p>

<h1 align="center">Egg Tray Counter</h1>
<p align="center"><strong>Android inventory pilot for counting stacks of egg trays</strong></p>
<p align="center">Flutter · TypeScript · FastAPI</p>
<p align="center"><a href="#run-the-local-pilot">Quick start</a> · <a href="#what-has-been-demonstrated">Staging evidence</a> · <a href="#repository-map">Repository map</a></p>

> [!NOTE]
> Pilot · Photo scans can ask for a retake and withhold a total. Field accuracy has yet to be established.

An Android inventory pilot for counting stacks of egg trays. Operators can record a measurement-assisted count offline or capture left, right and straight views for a photo-assisted estimate. The photo workflow can ask for a retake and withhold a total when the views provide insufficient evidence.

## Run the local pilot

The repository documents Windows setup with PowerShell, Python 3.11+, Flutter and the Android SDK. The Flutter package requires Dart 3.9 or later in the Dart 3 line.

```powershell
Copy-Item .env.example .env
.\scripts\setup_windows.ps1
.\scripts\run_backend.ps1
```

The local FastAPI path defaults to a mock provider. Check `http://localhost:8000/health` and open `http://localhost:8000/docs` for the API. In a second PowerShell window:

```powershell
.\scripts\run_mobile.ps1
```

Set the Android emulator's API URL to `http://10.0.2.2:8000`. This exercises local integration. The staging photo workflow uses the separate Cloudflare Worker. Keep detector credentials on the backend.

## What has been demonstrated

The [7 November 2026 phone-to-staging smoke test](reports/staging-smoke-0.7.0-20261107/README.md) used app `0.7.0+31` and Worker `0.7.0` on a Redmi Note 9 Pro. One gallery scan returned a 99-tray estimate and the other withheld a total when the views failed the rule for hidden stacks. Both matched the offline replay. Physical counts and live scans of deep blocks are still needed to establish accuracy.

The [Grid + Height guide](docs/grid-height-pilot.md) describes the offline workflow. It uses measured heights and floor-cell references to help an operator count and recount.

## Repository map

| Path | Role |
| --- | --- |
| [mobile/](mobile/) | Flutter capture, scan results, offline counting and history |
| [cloudflare-worker/](cloudflare-worker/) | TypeScript scan API and result rules used in staging |
| [backend/](backend/) | Local FastAPI, mock/provider integration and counting experiments |
| [ml/](ml/) and [reports/](reports/) | Dataset reconciliation, replay and evaluation evidence |

## Verify a change

```powershell
.\scripts\test_all.ps1
```

Confirm Flutter checks ran in the output. With the Android toolchain installed, run `flutter test` from `mobile/` to check the client separately. In `cloudflare-worker/`, install dependencies with `npm install` and run `npm test`.

For field validation, compare accepted totals with manually counted scenes, including hidden and uneven stacks. Report exact-count accuracy on accepted scans, mean absolute error, false accepts and coverage together. Keep staging smoke tests and field accuracy results labeled separately.
