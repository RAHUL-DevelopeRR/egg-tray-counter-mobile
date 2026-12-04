# CLAUDE.md: Egg Tray Counter

@AGENTS.md

This file states the end goal and the standing rules. Current state lives in `PROGRESS.md` (newest entry first)
and `context.md` (requirements and decisions). Facts here that can go stale carry a date. When this file and a
newer `PROGRESS.md` entry disagree about state, `PROGRESS.md` wins. When they disagree about a rule, ask the user.

## 1. Read before you touch anything

0. **Check you have the latest work.** The working branch is `rollout/0.4.12-staging`. As of 4 Dec 2026 it holds
   the 7 Nov work (`f2fec126`), the Worker 0.7.1 to 0.7.3 source recovered from staging (`7dd24a2`, `c3bae2e`,
   `63331ce`) and the 3 to 4 Dec status files; `main` is `f2fec126` plus the PR #2 merge. Work done after 7 Nov on
   another laptop was never pushed; only its Worker code was recovered (see §4). If the newest `PROGRESS.md` entry
   in your checkout is dated 7 Nov or earlier, you are on an old copy: say so and ask the user before building on it.
1. `AGENTS.md`, then `PROGRESS.md` from the top down to and including the "2026-11-05 - HANDOVER" entry, then the
   top of `context.md`. The handover's "Rules that stay in force", "Worktrees" and "Known open issues" still
   apply; only its next steps are superseded.
2. `docs/PLAN_5_MULTI_PHOTO.md` (the active plan) and `docs/GRID_CONTRACT_0.7.0.md` (the active wire contract; it
   changes only what `docs/GRID_CONTRACT_0.6.0.md` says about hidden stacks).
3. `reports/stacking-rule-0.7.0-20261105/README.md` for the measured behaviour of the current Worker.

Several of these were not updated after 5 to 6 Nov 2026. The top `PROGRESS.md` entry (headed 6 Nov) was appended
to in place on 7 Nov: its first bullets say "not deployed, not installed", and its later bullets record the
install, the staging deploy and the smoke test. Plan 5 (top bullets and status line), the 0.7.0 contract (header,
§1 and §5) and the 0.7.0 report still say "not deployed", "staging runs 0.5.0" or "Decision 3 still open".
Wherever they do, the 6 to 7 Nov bullets of the top `PROGRESS.md` entry govern.

## 2. The end goal: what "100% accuracy" means here

The user's goal is a phone app that counts the trays in a block of stacked egg trays with 100% accuracy. A camera
cannot see the stacks inside a block. On 1 Nov 2026 the user approved a plan (the plan file is not in the
repository) whose core decision is recorded in `PROGRESS.md` ("2026-11-01 - plan to exact counting") as:

> "100%" means zero wrong `exact` or `confirmed` totals, with coverage reported beside it. Hidden interior stacks
> cannot be measured from photos.

`context.md` records the same decision: "100%" is a contract about what the backend **releases**, not a promise
for every photo. Two things changed afterwards. On 3 Nov the user's defaults made deep-block totals estimates
that are never `confirmed`, and `confirmed` is no longer returned at all. `exact` was narrowed to one-deep blocks
as a design default that still awaits the user's call (`docs/GRID_CONTRACT_0.6.0.md` §6). What error is acceptable
on a deep block's `estimated` total is Plan 4 Decision 0, still open. Ask the user before treating any tighter or
looser wording of "100%" as settled.

Work to these five promises:

1. **A total released as `exact` is never wrong.** The target is zero (the 1 Nov definition;
   `docs/PHYSICAL_VALIDATION.md`, "What is scored"; proposed as bar S1 in Plan 5 §8.5).
2. **Anything that is not measured says so.** A total that includes hidden stacks is `estimated`, shows counted and
   assumed parts apart, and states the rule it rests on.
3. **When the evidence is not there, the total is withheld** and the result says why: a face or stack to retake
   where one can be named, otherwise the missing input (the declared block size, a CORNER photo) or the plain
   reason. A refusal beats a false total.
4. **Coverage is reported next to accuracy.** A bar with no coverage floor is passed by withholding everything
   (Plan 4 §11), so every accuracy figure comes with the share of scans that released a total. The floor itself is
   part of Plan 4 Decision 0.
5. **`estimated` totals have their own bars.** Plan 5 §8.5 proposes: released one-deep totals exact, deep totals
   within the tolerance from Plan 4 Decision 0. Report results as counts per status (`exact`, `estimated`,
   `conflict`, `needs_view`). Never state "0 wrong `exact`" without the number of `exact` releases and the number
   and error of `estimated` ones. Almost every release today is `estimated`.

**What counts as proof.** Only physical counts taken under Plan 5 §8.1, on blocks not used in development: two
counters blind to each other and to the app, on paper; hidden stacks counted by `lift_count`,
`exposed_on_loadout` or `built_counted` (a view from above is never a count; the in-app manual count is not
used); the answer hash recorded before counting starts; the first released answer scored; the build frozen before
any photo is opened. As of the last `PROGRESS.md` entry (7 Nov 2026) there are **zero physical counts**: every
figure in the repository is a development figure. The unit of proof is the block: 0 wrong in 30 released blocks
supports "at most about 10% wrong", and "at least 99%" needs 299 of 299 (`docs/PHYSICAL_VALIDATION.md`,
Statistics).

**The road to the finish** (Plan 5 §7 and §8; Plan 4 Phase 5):

1. Farm day A (Plan 5 Phase 3): audit the farm's stacking rules by opening 2 to 3 blocks, and take the first
   physical counts.
2. The farm day A gate (§8.6). If its bars pass, the stacking rule stays the default provisionally, until a
   load-out log reaches 30 blocks with 0 rule breaks. With 1 to 2 breaks the user decides. With common breaks the
   rule cannot be the default, the plan stops after Phase 2 and the user chooses the way on.
3. Multi-photo work (Plan 5 Phases 4 to 6). Nothing from it goes to staging before the farm day A gate. Its
   offline parts may be built earlier, but ask first: a failed gate wastes that work.
4. Farm day B (Plan 5 Phase 7): a pre-registered blind pilot of a frozen build.
5. Production needs its own approval after the Plan 4 Phase 5 bar: a pre-registered run until 30 blocks are
   released as `exact` or `confirmed` with 0 wrong, stopping at the first wrong one, plus a coverage floor. Plan 4
   is a draft and that bar predates the stacking rule. With `confirmed` retired and `exact` limited to one-deep
   blocks, how `estimated` deep blocks count toward it is undecided: ask the user.

Do not claim 100%, 99% or any accuracy figure that was not measured that way. One scan that matches a known total
is count agreement, not an accuracy rate.

## 3. The product in one screen

- **Counting path:** Flutter app (`mobile/`, Android only) → Cloudflare Worker (`cloudflare-worker/src/index.ts`,
  one file) → Roboflow detector `projec-mutta/2` (confidence 35, overlap 50, class `egg_tray` = one tray layer).
  The Worker builds an X × Y grid of stacks with a height each and returns a total in tray layers, or withholds it.
  The app always sends `scan_contract: model_spatial_v1`.
- **`backend/` is not on the counting path.** It is the offline research library and an AWS Lambda diagnostic. The
  Worker reaches the Lambda through the staging-only route `/v1/reconstruct` (the app's experimental 3D screen),
  and would through `/candidate/rim-count` only if `RIM_VERIFY` were set; it is off. The FastAPI count API is a
  superseded design.
- **Capture:** STRAIGHT, LEFT, RIGHT by default. A block more than one stack deep also needs the declared block
  size, and a CORNER photo as well when a side photo repeats the front. ELEVATED is optional and never suggested.
  Gallery photos skip the live checks, so they never read a stack twice and never give a deep total.
- **Unit:** tray layers, cover trays included. No result shown to the operator is in eggs or rupees. Occupancy is
  not measured: a detected `egg_tray` box does not prove the tray holds eggs.
- **Statuses** (`result_status` = `block.status` on the `model_spatial_v1` path): `exact`, `estimated`,
  `conflict`, `needs_view`. `confirmed` came from Worker 0.5.x only; since 0.6.0 it is never returned, and the app
  shows an older server's `confirmed` as an estimate.
  - `exact`: a one-deep block in which every stack and every gap is read the same by two different trusted
    captures, with no doubt, no gap-filled layer and no ambiguity. With three photos only the front corners are
    read twice, so most one-deep rows are `estimated` too (the saved 99-tray row replays as `estimated` 99).
    Nothing else is `exact`.
  - `estimated`: a consistent block with hidden stacks, a single reading, or an ambiguity. Every block that uses
    the stacking rule is `estimated` at most. It can still have no total (`withheld_reason` `height_unknown`).
  - `conflict`, `needs_view`: no total. A failed stacking-rule check (`no_rule_height`, `one_side_only` and the
    others in contract 0.7.0 §2) comes back as `conflict` with the reason in `inventory.withheld_reason`. The
    answer names what is needed: a face or stack to retake, the declared block size, or a CORNER photo.
- **Legacy answers, kept for old clients only:** the top-level fields of a `model_spatial_v1` answer stay
  `status: "rescan_required"`, `accepted: false`, `total_trays: null`. The Worker also still answers two old
  request shapes (`scan_contract: cell_identity_v1`, and no contract at all) with `status: "verified"` and
  `total_eggs`, and returns `block.total_eggs` when nothing is assumed. None of this is covered by the release
  contract. Do not use, extend or quote it as a result, and ask before removing it.
- **Hidden stacks (Worker 0.7.0):** T = N + K × H − E. N is the sum of the face stacks; K is the number of hidden
  stacks, max(0, X − 2) × (Y − 1) with both sides photographed; H is the block's full height "by the stacking
  rule"; E is what the operator reports missing or short inside. H is the largest height that two distinct face
  stacks read cleanly on two different faces, one of them a back corner (`RULE_DEFAULTS.basis: "two_faces"`).
- **The stacking rule is the user's statement, not a measurement** (5 Nov 2026): partial stacks stand only on the
  photographed faces, the back row is always full, no inside place is empty, cover trays are used "sometimes".
  No block has been opened to check it.

Source at the merge to `main` (`91bee2fa`, 3 Dec 2026): Worker `worker-0.7.0` (`PIPELINE_VERSION`),
`grid_contract` `"0.7.0"`, job fingerprint version 3, app `0.7.0+31`. Read on 3 Dec 2026 with `wrangler deployments
list`: staging `egg-tray-counter-api-staging` on Cloudflare version `43f1b17a` (deployed 22 Nov from the other laptop;
its code was rebuilt byte-identically and committed as `63331ce` on 4 Dec, worker-0.7.3; `bafa21d1` was the 7 Nov
0.7.0 deploy), production `egg-tray-counter-api` on `4c1480e6` (23 Sep, older code, open mode), the test phone on
app 0.7.0+31. `wrangler deployments list` reads the live versions without changing anything.

## 4. Where the work stands and what is next

As of 7 Nov 2026: Plan 5 Phases 1 (Worker 0.7.0) and 2 (app 0.7.0+31) are built, on staging and on the test
phone. The smoke test that day proved only that the phone reaches Worker 0.7.0: two gallery-path scans, a one-deep
row (rule not used) and a withheld block. No deep block has been scanned live, so no stacking-rule total has been
produced outside offline replay.

The next step named in `PROGRESS.md` is **farm day A planning** (Plan 5 §8.2):

- Waiting on the user: Plan 5 Decision 15 (dates, people, the written rule for picking blocks to open, the
  load-out log, whether the app gets a research capture mode first) and Decision 18 (can a partial stand outside
  the block's rectangle).
- Can be drafted offline for the user's review: `scripts/score_physical_pilot.py` (named in the plans, not built),
  the protocol card, a proposed opened-block selection rule, a person-hours estimate.
- Ask first: the research capture mode. It is part of Decision 15 and means a new app build and install.
- Last, after the user's answers: the build freeze (commit plus replay hash) before any farm-day photo is opened.
  After the freeze, change no Worker or app code until the photos are scored.

**After 7 Nov, not in git as of 3 Dec 2026** (from the user's screenshots of the other laptop's session and the
"Block Size, Corner and Top Photo" page of 21 Nov; not verified against code). On 4 Dec 2026 the Worker part (0.7.1
to 0.7.3, as deployed to staging) was recovered and pushed; `PROGRESS.md` 3 and 4 Dec say what it contains. The
rest below is still lost:

- Field scans were taken on 20 Nov, among them a 3 × 3 block. Its heights were read from photos, not counted by
  hand, so they are not physical counts. No block size was typed on the day, so no model or total was shown.
- The user reported three bugs: background trays counted as part of a stack; ±1 differences between stacks
  "under low lighting"; left/right angles not settling until a perfect view.
- The session's findings: the background trays are a stack behind showing above the front stack, with measurably
  narrower boxes (front-right 12 read as 16 on field scan 2; this is the FR13 case below, now seen in the field).
  A guardrail with a no-wrong-number gate was being built. The ±1 does not follow the light level; it comes from
  photos taken from above, a missed bottom tray, or an empty cover tray on top. An angle fix was written for app
  0.7.3 but not built (not enough free disk on that laptop).
- `PROGRESS.md` was edited there. Read those entries once the work is pushed; they replace this paragraph.

Plan 5 still reads "draft 3, not approved". Answered: Decision 1 (yes), Decision 3 (option (a)), Decision 4
("sometimes"); Decision 2 was carried out with the user's OK when staging got Worker 0.7.0. Decisions 5 to 10 are
open with the plan's default built as `RULE_DEFAULTS` switches, and 11 as the app's wording. Decisions 12 to 19
are open. Plan 4 Decision 0 (what the count is for, acceptable error per block, minimum share released, minutes
per block) is open and sets every tolerance in Plan 5 §8.5, so those bars are proposals until it is answered.

Decision and phase numbers collide between plans. Always write the plan with the number ("Plan 5 Decision 3",
"Plan 4 Phase 5").

Known wrong or unprotected cases in the current Worker. Do not hide them: report them in every summary, and fix
one only when its "waits on" condition is met.

| Case | What happens | Waits on |
|---|---|---|
| FR18 | one over-read on each of two faces lifts H; 299 released for 291, and the printed range (293 to 299) misses the truth | farm day A's cover-tray count. The plurality guard catches it but is off because covers are "sometimes"; turned on it also withholds FR17, a genuine block. Do not switch it on without the user |
| FR13, FR13-side, FR13-corner (Phase 1b) | a short partial with the full stack behind it reads as one full column (+4 to +12). Seen in the field on 20 Nov (12 read as 16). Since the 3 Dec guard (working tree, not deployed): withheld when the width step is visible; with box noise, steps of 0.90 and shallower still release, and one or two far boxes (FR13-few) are never seen | the 20 Nov field replay; farm day A photos; reconciling with the guard deployed to staging on 15 to 22 Nov from the other laptop |
| FR13-outside | a partial standing in front of the block is missed (8 short) | Plan 5 Decision 18 |
| FR14, S29 | a hidden hole nobody reports (291 for 271; 180 for 160) | residual risk of the rule; the result says the estimate is wrong if the rule was broken |
| FR04 | every face under-read the same way (261 for 291) | nothing on the result warns of it; Plan 5 answers under-reads only with repeat photos (Phase 4) |
| S03, S04, R04 | one tray missed on a face stack (79 released for 80) | no fix chosen |
| S07 | two front stacks merged into one column (60 for 80) | no fix chosen |

Most of these are kept as `todo` tests (as of 3 Dec 2026, with the uncommitted Phase 1b guard: 23 in `rule.test.mjs`,
of which 14 are FR13 noise tests; as of 6 Nov: 28; 4 in `replay_benchmark.test.mjs`
for S03, S04, S07 and S29). R04 has no `todo`: its only check is `no_wrong_exact`, which passes. Leave a `todo`
in place until the case is really fixed.

Also open: the intermittent failure in `mobile/test/pending_scan_test.dart` ("the declaration and the optional
extras survive a relaunch and are uploaded again on resume"), to be found first in Plan 5 Phase 4; the four
unfixed app notes in the 5 Nov handover (one prints "Assumed 0" when the assumed part is unknown); CORNER and
ELEVATED reading are not validated on real photos; staging is still `AUTH_MODE` `observe`.

## 5. Never do these

- **Never run `npm run deploy` or a bare `wrangler deploy`.** Both target production. `README.md`,
  `previous_chat.md` and two files in `docs/codex-context/` still say `npx wrangler deploy`; they are stale.
  Production is not deployed over without a promotion the user has approved, and not with the config as it stands:
  the top-level block of `wrangler.jsonc` sets no `AUTH_MODE` or `STATE_PREFIX`, so current code would open the
  manual-count and inference routes there (`PROGRESS.md`, 26 Oct). A promotion needs its own written plan.
- **Never print, log, commit or paste a secret:** the staging admin token, the keystore password, the Roboflow API
  key, the vision service token, a device secret. The admin token is read from `EGG_ADMIN_TOKEN` and piped, never
  echoed. Nothing private goes into the APK, source, docs or chat.
- **Never open the personal photo gallery on the phone.**
- **Never edit frozen evidence:** `accuracy-evaluation/*`, the hashed heatmap reports, original photos, earlier
  reports, and the inputs and truths of the 38-case replay library (`cloudflare-worker/test/replay_benchmark.mjs`).
  A correction is a new errata file or a new dated report folder. A library case is never deleted; its expected
  check changes only on purpose, with the reason in a comment beside it. Do not run
  `accuracy-evaluation/run_baseline.py`: it writes into the frozen folder, makes paid calls and posts to the
  production Worker.
- **Never quote the frozen "2/10 exact, MAE 22.9" baseline as a current benchmark.** Four of its ten labels
  (img01, img02, img03, img06) were retired by `accuracy-evaluation/ERRATA-20261015.md`.
- **Never let truth reach a prediction.** Labels and counts are joined after prediction, never used to pick a
  threshold, a variant or an answer. No correction factors, no "+1 per stack", no forcing a scan to a known total,
  no carrying one scene's truth to another. `scripts/tests/test_label_perturbation.py` must stay green.
- **Never score against test records.** Exclude the staging manual counts `PHONE-TEST-*` and `EMU-TEST-*` from
  every score, and do not use `MECH-DONE` or `WH-99` as truth (`PROGRESS.md`, 26, 29 and 31 Oct).
- **Never add counts from different photos.** Readings of one physical stack are fused into one value; a shared
  corner stack counts once.
- **Never build these as a count source** (Plan 3 rule, kept by Plan 5; the "no VLM" part stands unless the user
  lifts it): a VLM or any AI visual counter; photogrammetry, NeRF, point clouds or meshes; a new neural network.
  Also out of scope in Plan 5 §12: a top-view reader, and operator stack correction on the result screen.
- **Never re-wire a rejected reader without new data:** the pixel rim reader (`RIM_VERIFY` stays off), the 5/6
  parity checker, the on-phone layer signal (`mobile/lib/services/layer_signal.dart`), the stack heatmap model.
- **Never change a release guard or a `RULE_DEFAULTS` switch on your own.** Each is a user decision. A change is
  one named switch, shown first in an offline replay with every newly released case listed, and no case that was
  right or withheld may become a wrong released total.
- **Never widen `exact` on your own.** Both limits are built as defaults and both are the user's call: `exact` for
  one-deep blocks only (`docs/GRID_CONTRACT_0.6.0.md` §6), and no `exact` from a repeat, part or close photo
  (Plan 5 Decision 17, to be decided after farm day B).

## 6. Ask the user first, every time

Recorded rules (`PROGRESS.md` 5 Nov handover; Plan 5 §7; Plan 4 §9). Each needs its own OK, and the `PROGRESS.md`
entry records that it was given:

- **Any deploy.** Staging is `npx wrangler deploy --env staging`, after `npm test` with 0 failures and
  `npx wrangler deploy --env staging --dry-run`, whose output must show `AUTH_MODE` `observe` and `STATE_PREFIX`
  `state/staging/`. `npm run check` dry-runs the production configuration and is not that check.
- **Any install on a phone.** Upgrade in place with `adb install -r` and the same release key.
- **Any `git push`.**
- **Any paid detector call,** with the number of calls stated before and reported after. Anything that posts to
  `/v1/scans/count` or to `serverless.roboflow.com` is paid; grep before running an unfamiliar script. Known:
  - a live scan from the app; any inference through a Roboflow connector or MCP tool;
  - staging: `scripts/validate_build_staging.py`, `scripts/replay_field_scans.py`;
  - Roboflow directly: `model-improvement/evaluate_count_model.py` and
    `model-improvement/evaluate_tiled_count_model.py` without `--self-check`,
    `model-improvement/compare_warehouse_detector.py`, and any request to a backend started with
    `scripts/run_backend_roboflow_v2.ps1`;
  - **production, hard-coded:** `scripts/audit_mutaa_baseline.py`, `scripts/run_triplet_demo.py`,
    `scripts/evaluate_stack_crops.py`, `scripts/audit_warehouse_20260923.py`. Say so when you ask.
- **Any training run or detector retrain** (Plan 4 Phase 4), and any change to `MODEL_ID`, `CONFIDENCE` or
  `OVERLAP`. A retrained detector needs a fresh held-out pilot before it replaces `projec-mutta/2`. mAP alone is
  not product accuracy.
- **Any billable cloud resource.**

Not written down as rules, but ask anyway:

- Committing, unless the user has already told you to in this session. Work on `rollout/0.4.12-staging` (the
  user's working branch, 3 Dec 2026); do not commit to `main` directly.
- Any secret change, device approval or revoke (`scripts/devices.py`; a revoke is final).
- Creating a new signing key or a new admin token when one is missing. Both live outside git on the machine used
  through 7 Nov 2026 (`PROGRESS.md`, 26 Oct), and both were replaced once before at the user's choice. An APK
  signed with another key cannot upgrade the phone in place.
- Uninstalling the app or clearing its data. It loses on-phone history, unsent counts and the staging URL, and
  creates a new device id that must be approved again.
- Any change in the Roboflow workspace (labels, versions).
- Regenerating `benchmarks/registry-20261101` (`scripts/build_replay_registry.mjs` overwrites it).
- Any new prefix or kind of object in the R2 bucket, and any delete there. Staging and production share
  `egg-tray-scan-archive`; staging state lives under `STATE_PREFIX` `state/staging/`.
- Removing the side-session worktrees named in the 5 Nov handover.

Before any Worker deploy, check what the apps installed on phones pointed at that environment will show for the
new answers (the contract's compatibility table; `mobile/test/worker_070_compat_test.dart`). When an old app would
mislead the operator, the app goes first. A fresh install points at production (`defaultBaseUrl` in
`mobile/lib/services/settings_store.dart`); set the staging URL in Settings before any scan.

## 7. How to say things

- A value that rests on the stacking rule is never called "counted", "measured", "exact", "verified", "physically
  verified" or "confirmed" (Plan 5 §3). A value that rests on a declaration is never called "exact", "confirmed"
  or "physically verified"; say "as declared".
- Hidden stacks are "full by the stacking rule, not seen". Two captures that agree are "read the same in two
  photos" (the built default; Plan 5 Decision 11 is still the user's call). The app tests that ban these words
  stay.
- Provisional figures are never a total: not a headline, not a history total, not an export.
- Tag every number with its evidence class, using Plan 5 §1: [P] physical count, [M] measured system output,
  [V] AI visual count of photos, [U] stated by the user or a handwritten label, [R] offline replay, [S] synthetic
  case, [C] current code, [E] expected, [math]. Tiers are never pooled. [V] and [U] are not physical truth.
- Say what a result does not show. "Passes 38 of 38" still releases 5 known wrong estimates.
- Report a test as passed only if you ran it. If a toolchain is missing, say "not run", not "passes".

## 8. Working in each part

Machine paths in the docs do not travel. `C:\Users\DELL` and `C:\Users\dharani` are older machines;
`C:\Users\rahul` was the working laptop through 7 Nov 2026 and holds what git does not (the release keystore, the
staging admin token, Flutter, the Android SDK). On any other machine, find the tools or ask.

**Worker** (`cloudflare-worker/`):
- A fresh clone needs `npx wrangler types` once, or the build fails with TS2688.
- `npm test` builds with `tsc` and runs `node --test test/*.test.mjs`, offline. As of 6 Nov 2026: 270 tests, 238
  pass, 0 fail, 32 todo; on 3 Dec 2026 with the uncommitted Phase 1b guard: 361 tests, 334 pass, 0 fail, 27 todo.
- Every check the app makes before upload has a matching check in the Worker. The server is the trust boundary; a
  phone-only gate protects nothing (Plan 2, approved by the user on 1 Nov).
- Response keys only gain. Add no new block status: old apps show an unknown one as RETAKE NEEDED. Three-photo
  requests keep fingerprint version 3. A stored job replays its stored answer.
- `wrangler.jsonc` is parsed by a test: no inline comments, no trailing commas. Staging stays `AUTH_MODE`
  `observe` unless the config and the pinning test in `observe.test.mjs` change together, on purpose.
- When a test's expected value changes, write the reason in a comment beside it.
- Line numbers quoted in Plan 5 refer to Worker 0.6.0. Re-check before editing.

**App** (`mobile/`):
- Run `flutter test` and `dart analyze lib test` from `mobile/`. As of 6 Nov 2026: 262 of 262, analyzer clean.
- `version:` in `pubspec.yaml` and `kAppVersion` in `lib/app/app_version.dart` change together.
- A release build needs `mobile/android/key.properties` and fails without it rather than signing with the debug
  key. After a build, check the signer, the version name and code, and that no secret is inside the APK.
- The block panel reports tray layers only. Legacy wording survives in three places: the `result.accepted` branch
  in `lib/features/scan_flow/scan_flow_screen.dart` ("Verified cells", "TOTAL EGGS"), the per-photo "VERIFIED"
  row in its `else` branch, and the `'verified'` case in `lib/features/scan_flow/result_look.dart`. Do not copy
  that wording, and ask before removing any of it.

**Python** (`backend/`, `ml/`, `scripts/`):
- `.\scripts\test_all.ps1 -SkipFlutter` runs backend lint and tests, `ml/tests`, `scripts/tests` and the Worker
  tests. The backend had 34 lint errors on record (1 Nov), so the script may stop at its first step; report that
  as it is.
- Offline replays (`scripts/replay_benchmark.mjs`, `scripts/replay_saved_scans.mjs`,
  `scripts/compare_replay_versions.mjs`, `scripts/replay_stacking_rule.mjs`) make no detector call. Always write
  to a new output folder; `scripts/evaluate_labelled.py` defaults to an existing report folder, so pass `--out`.
- The TypeScript replay harness is the reference for current rules. The Python counterparts stop at 0.4.11.

**Windows:** edit UTF-8 files with the editor tool, not PowerShell `Get-Content` / `Set-Content` round-trips
(they added a BOM and garbled non-ASCII text once already).

## 9. Do not trust these for current state

- History: `README.md` (describes APK 0.2.1; says the repository is private and to deploy with
  `npx wrangler deploy`), `docs/architecture.md`, `docs/api.md`, `docs/deployment.md`, `docs/vision-pipeline.md`,
  `docs/testing.md`, `docs/roboflow-migration.md`, `docs/roboflow_endpoint.md`, `docs/CLAUDE_CODE_HANDOFF.md`,
  everything in `docs/codex-context/`, `docs/100_TRAY_SCENE_PLAN.md`, `docs/COUNTING_EXECUTION_PLAN.md`,
  `docs/WAREHOUSE_3D_ACCEPTANCE_PLAN.md`, `docs/COUNTING_ARCHITECTURE.md`,
  `docs/3D_BEAM_COUNTING_ARCHITECTURE.md`, `docs/RELEASE_0.5.0.md`, `previous_context.md`, `previous_chat.md`,
  `tools.md` (another agent's tool inventory) and `mobile/README.md`.
- Superseded in part: `docs/GRID_CONTRACT_0.5.0.md` and `docs/PHYSICAL_VALIDATION.md`, on the counting unit
  ("eligible tray"), the in-app manual count as truth, and `confirmed`. The 0.5.0 contract is still the reference
  for the upload fields, which 0.6.0 and 0.7.0 keep unchanged, and the Statistics section of
  `PHYSICAL_VALIDATION.md` still stands.
- Roboflow: no saved Workflow is on the product path; the Worker calls `projec-mutta/2` directly. Checked in the
  workspace on 3 Dec 2026: the two saved Workflows that name a model both point at the old version 1 model. Do
  not use a Workflow for inference.

## 10. Before you end a session

Follow `AGENTS.md`. In this repository that means a new dated entry at the top of `PROGRESS.md`, above the
existing ones: date, title, agent, branch; what changed; "Verified (measured, local)" with exact counts; current
artifact versions (Worker source, staging and production Cloudflare versions, app version, APK hash, what each
phone runs); paid calls spent; blockers and decisions waiting on the user; next steps in order. Do not append to
an older entry, and never rewrite or delete one in `PROGRESS.md` or `context.md`. Update `context.md` when a
requirement or decision changed, and record every approval the user gave.

If state changed outside the log (a merge, a deploy, an install), write it down with how you verified it. As of
3 Dec 2026 the merge of PR #2 (`rollout/0.4.12-staging` into `main`, merge commit `91bee2fa`) is not in
`PROGRESS.md`; the last mention there still calls PR #2 open.

Push before you stop, with the user's OK. Weeks of work after 7 Nov sat on one laptop that could not be reached;
an unpushed commit is one lost machine away from gone.
