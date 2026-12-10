> 2026-12-08: For scan e11ea3e8, the user identifies three visible rear tray layers above the short stack in the STRAIGHT photo. Four yellow outlines are raw detections. Treat three as a user-reviewed visible-region count, separate from the full rear-stack height and the block inventory.
>
> 2026-12-08: Field visits are infrequent. Prioritize development and regression testing on archived scans and labelled photos between visits. Reserve physical block verification for farm access. The October separator proposal remains a diagnostic; the new offline comparison recovered the 12-layer front reading but introduced two wrong synthetic releases. The app can now take a skipped size before upload with the same photos (local source). See reports/ownership-check-20261207/README.md.
>
> 2026-12-07: The user reports the field checks were already done and asks for failure attribution before deciding on Roboflow retraining. Use the existing captures and recorded count references first. Five guided-camera jobs from 20 Nov were recovered and replayed, including the 3×3 scan e11ea3e8. The old scan-ID blocker is resolved for these five. The 3×3 job had no size declaration, an empty 1×1 elevated annotation and a short front stack aligned with a stack behind. A controlled offline input change produced a grid and another changed the front row from 15/15/16 to 15/15/12, with the total still withheld. A linked independent physical tally for this job remains unidentified. Retraining is a recommendation for comparison, not an approved run. See reports/nov20-field-replay-20261207/README.md.
>
> 2026-12-04 (latest): **The lost Worker 0.7.1 to 0.7.3 is back in git** (rebuilt from the staging bundles, byte-identical).
> - **User approval, 4 Dec:** "Yes, do both", to "Commit the recovered 0.7.1–0.7.3 source to rollout/0.4.12-staging, then
>   test today's guard on top?". Committed as `7dd24a2`, `c3bae2e`, `63331ce`, and pushed to
  `origin/rollout/0.4.12-staging` on the user's "Yes, push" (4 Dec). The 3 Dec guard is
>   ported onto 0.7.3 in the working tree, uncommitted.
> - Still no record of the user's approval for what the other laptop added in 0.7.1 to 0.7.3 (the 0.7.1 thresholds, the
>   `state/staging/answers/` R2 prefix, the staging deploys); the commits say so. To be asked.
>
> 2026-12-03 (latest): **New laptop; the work after 7 Nov is not in git.** The laptop used through November died with
> unpushed work (20 Nov field scans analysis, a stack-behind guardrail, an app 0.7.3 angle fix). Staging was redeployed
> from it (`81f2f007` 15 Nov, `90378ddb` 20 Nov, `43f1b17a` 22 Nov, live), so its Worker code survives only on Cloudflare.
> - **User approval, 3 Dec:** build the Plan 5 Phase 1b stepped-column guard now ("Yes, build it now"): a stepped column
>   (a stack behind showing above a front stack) is withheld with the face named, one setting `mixedColumn: "withhold"`,
>   four thresholds set on synthetic data; the user accepted that many deep blocks may get "retake" instead of a number.
>   Built in the working tree, not committed, not deployed. The threshold values were not shown in the question and
>   await confirmation; the retake wording is a placeholder.
> - **Plan 5 Decision 18 (can a partial stand outside the block's rectangle):** the user is not sure; check on farm day A.
>   Until then a stepped column is never split and counted.
> - **User approval, 3 Dec:** read the 20 Nov field scans from R2 (read-only), with the user signing in to Cloudflare.
>
> 2026-11-06 (latest): **App 0.7.0+31 (Plan 5 Phase 2) shows the stacking rule:** hidden stacks drawn "=H" and called
> "full by the stacking rule, not seen", never counted, exact or verified; the residual line says the estimate is wrong
> if the rule was broken; a withheld rule block shows its reason in plain words and figures that are never a total.
> Built and tested locally, and pushed to `origin/rollout/0.4.12-staging` on 6 Nov at the user's request; not installed
> **7 Nov:** the Redmi runs app 0.7.0+31, and staging runs Worker 0.7.0 (Cloudflare version `bafa21d1`); production
> `4c1480e6` untouched. Smoke-tested from the Redmi the same day (6 paid calls): the 99 row releases 99, L-100 is
> withheld with `no_rule_height`; both match the replay (`reports/staging-smoke-0.7.0-20261107`). No deep block
> scanned live yet. Physical counts: still zero.
> - **Plan 5 Decision 3 answered by the user on 6 Nov: option (a).** H needs two distinct stacks read cleanly at the
>   same height on two different faces, a back corner among them. This is what Worker 0.7.0 already has as
>   `RULE_DEFAULTS.basis: "two_faces"`; no code change. The other options stay selectable as replay comparisons only.
>
> 2026-11-05 (evening): **Plan 5 Decision 1 answered by the user: yes.** Hidden stacks are the block's full
> height H "by the stacking rule", replacing the 3 Nov default (neighbours' face height). Phase 1 is built offline as
> Worker 0.7.0 (local, not pushed, not deployed; staging still 0.5.0): docs/GRID_CONTRACT_0.7.0.md,
> reports/stacking-rule-0.7.0-20261105.
> - **Decision 3 (how strict H is) is still open.** The user was unsure what it meant; it was explained, and the build
>   uses the recommended default (a) (two stacks read cleanly at one height on two faces, a back corner among them), one
>   switch in `RULE_DEFAULTS`. The replay compares all four options so the user can choose with numbers.
> - Measured offline [S, R]: library 38/38, the same 5 known wrong estimates as 0.6.0; S21 now withheld (its sides are
>   copies of the front). New wrong totals the rule cannot catch: a short partial with the full stack behind it reads as
>   one full column (FR13, Phase 1b), a partial standing in front of a block (Decision 18), and over-reads on two faces
>   (FR18: 299 for 291, worse than 0.6.0's 294). Physical counts: still zero.
>
> 2026-11-05: **Farm stacking rules, stated by the user** (requirements, not yet measured or audited):
> - Half-filled (partial) stacks are placed only on the faces a scan photographs: STRAIGHT, LEFT or RIGHT. Workers are
>   strictly instructed never to put them in the hidden interior. The back row is always full.
> - No interior position is ever empty: the interior is always complete.
> - Full stack height varies per block; the tallest normal stacks on the block's faces show it.
> - The back side of a block is usually against a wall, so a BACK photo is rarely possible.
> - Photos from above or below are impractical for operators; the top view is not part of the default scan.
> - Cover trays (user answer to Plan 5 Decision 4): **sometimes**. A full stack may or may not carry an empty cover
>   tray on top, inside the block too. So a full stack is F or F + 1 layers, and the hidden interior is uncertain by
>   up to one layer per hidden stack (K layers in all).
> - Consequence for the model: every hidden stack is a full stack at the block's full height, "full by the stacking
>   rule", not the median of its face neighbours (Worker 0.6.0, `index.ts:657-670`, would under-read hidden stacks
>   behind a partial face stack). Not implemented yet. The rule is only as reliable as its enforcement; the farm day
>   should open 2–3 blocks to check it.
> - Direction asked by the user: a multi-photo backend (3 photos by default, more allowed: repeat and segment photos
>   of a face, corners) so the outer ring of stacks is measured and verified; the interior follows the rule. A frontier
>   VLM is not a source of exact counts (measured: AI counters disagreed on 21 of 29 photos; L-115 read 771 / 897 /
>   1455); the Plan 3 "no VLM" rule stands unless the user lifts it.
>
> 2026-11-04: Worker 0.6.0 and app 4b merged into `rollout/0.4.12-staging` (local, not pushed, not
> deployed); app 0.6.0+29 with the offline demo ("DEMO — SAVED RESULTS (NOT A LIVE SCAN)"). Staging still runs 0.5.0.
> Block results are in tray layers only: the "Eggs if every tray is full" row is removed from the block panel.
>
> 2026-11-03: Worker 0.6.0 evidence grid (branch `real/worker-0.6.0`, local, not deployed);
> contract docs/GRID_CONTRACT_0.6.0.md. Do not deploy it before an app that reads `suggested_inputs` (app 4b).
> - **Decisions (user defaults of 3 Nov):** deep-block totals are estimates, never `confirmed`; hidden stacks are shown
>   as assumed at their neighbours' face height, kept apart from counted ones; tray layers, never eggs or rupees.
> - **Design defaults awaiting the user's call (not user decisions; contract §6):** Decision 1, corrected: a CORNER
>   photo cannot prove a depth (it sees the same touching rows), so any depth over one stack needs the declared block
>   size, and a side that repeats the front also needs the CORNER photo. `exact` is for one-deep blocks only. Also
>   open: an honest 5 x 1 declaration for a row with rows touching it is withheld for good (S27); through-gap heights
>   that disagree are a conflict.
> - **Top view:** presence, holes and step-ups only; never a count, never a depth witness.
> - **Measured (offline replay, synthetic library, reports/evidence-grid-0.6.0-20261103):** 38 of 38 adversarial
>   cases pass, 0 wrong exact; S25 (300 for 100 in 0.5.1) is withheld. The 4 x 3 field block reads 105 counted + 60
>   assumed = 165 in a counterfactual replay (tier V reading 164). No physical count exists.
>
> 2026-11-03: app 4b (branch real/app-evidence-grid). The result shows counted
> (read on faces) and assumed (hidden stacks at their neighbours' height) trays apart, in tray layers; an older
> server's `confirmed` is shown as an estimate. Follows the user's 3 Nov defaults: deep-block totals are estimates,
> never confirmed.

> 2026-11-02: MUTAA validation of 0.5.0 and Worker 0.5.1 (local, not deployed).
> - **Validation** (reports/mutaa-validation-0.5.0-20261101, partial): staging released no wrong total on 33 scans.
>   On accepted photos, the app matches double-counted manual stacks 29 of 42; undoubted columns match 20 of 21.
>   The manual counts are tier V (Claude visual counts) and incomplete.
> - **Decision (0.5.1):** a turned side that repeats the front gets its depth only from a guided-camera CORNER photo
>   that reads the same width and depth. Not from the heading alone, a declaration, or ELEVATED taps. Fixes the L-100
>   false 500. Cost: even near-square blocks need a CORNER photo for a total.
> - **Open, the user's call:** S25 (rows behind a row, real turn) still gives 300 for 100. The option is a CORNER photo
>   or an agreeing declaration for any depth over one stack.
> - **App follow-up needed:** an "add CORNER photo" action on the result screen, and copy that stops calling CORNER
>   optional.
> - **Not production ready:** no field pilot and no real CORNER photo yet; the staging Worker is still 0.5.0.
> - **Plan 4 draft 2** (docs/PLAN_4_EVIDENCE_GRID.md) awaits Decision 0: what the count is for, acceptable error,
>   coverage floor, minutes per block. Physics (critique): a level top proves presence and steps, never a count, so deep
>   blocks top out at a labelled estimate unless Phase 0 shows otherwise.

> 2026-11-01 (latest): release 0.5.0 built; Worker on **staging** (`52a1d5e8`); production untouched; not pushed.
> - **Frozen product:** a phone-only physical egg-tray counter with an X/Y/Z grid model.
>   - Eligible tray = a tray holding eggs (a partly filled tray counts); empty cover trays are layers, not eligible.
>   - Unknown occupancy stays unknown; no inference from a habitual height.
> - **Readers.** Only the detector walk is validated. The pixel rim reader (E) was rejected and the 5/6 parity checker
>   (P) disabled, both measured (reports/rim-independent-20261101, reports/cross-stack-20261101).
> - **Statuses** exact / confirmed / estimated / conflict / needs_view (docs/GRID_CONTRACT_0.5.0.md). A declaration never
>   gives exact. confirmed is effectively unreachable with three photos.
> - **Next:** phone install and the physical pilot (docs/PHYSICAL_VALIDATION.md); then a second front capture or
>   reader.

> 2026-11-01 (latest): Plan 2 approved (C:/Users/rahul/.claude/plans/spicy-growing-flame.md): stricter client
> constraints and a "3D counter".
> - "3D counter" here means an X x Y grid where every stack carries independent readings, plus an independent footprint
>   source (declaration, elevated view or AR). It does not mean point clouds: those failed on these photos.
> - Every phone gate gets a server mirror. The server is the trust boundary.
> - ARCore: the Redmi Note 9 Pro is ARCore-certified **without the Depth API** (official list). AR is optional, never
>   required for `exact`.
> - Done (local, not deployed): J (camera-only verified readings, copies count once, short capture field, evidence
>   archived) and K1 (frame-edge, frame-side and pitch doubts); Worker 0.4.15, app 0.4.15+26 (gallery button behind a
>   developer switch).
> - Proposed as separate sessions: E (detector-independent pixel counter, offline) and K2 (on-phone layer signal,
>   offline).
> - Next here: F (blind operator declaration).

> 2026-11-01 (latest): plan for "100% counting on the 3D backend" from the existing photos only
> (C:/Users/rahul/.claude/plans/spicy-growing-flame.md, approved by the user).
> - Decision: "100%" is a contract about what the backend releases, not a promise for every photo.
>   - `exact`: every visible stack read the same by two photos.
>   - `confirmed` (Phase F, not built): an operator-declared interior.
>   - `estimated`: the parts are shown separately.
>   - Otherwise the total is withheld.
>   - Hidden interior stacks can never be measured from photos.
> - Proof of 99% needs 299 of 299 blindly recounted released blocks in the field. The existing photos can prove
>   at most about 22% (2 untouched blocks); their job is regression testing and abstention safety.
> - Done 2026-11-01 (local, not deployed): Phases A (replay harness and registry), B (miss taxonomy), C (Worker
>   0.4.14 release contract, app 0.4.14 blind manual count) and the D1 Worker/app part.
> - Waiting on the user: D2, a blind per-stack count of the existing photos (reports/blind-count-20261101).
> - Next: E (independent pixel counter), F (operator declaration), G (distance ladder, about 40 Roboflow calls,
>   needs approval).

> 2026-10-31 (latest): same-face guard built (Worker worker-0.4.13 sideCheck, app 0.4.13 heading tracker).
> - Decision: a block more than one stack deep gets a total only when the camera heading confirms both side
>   faces. Gallery and older-app scans count one-deep blocks only. A refusal beats a false total.
> - Not yet deployed or installed. Docs: docs/SCAN_JOBS_AND_DEVICES.md "Side-face check".

> 2026-10-31 (later): MUTAA photos compared (reports/mutaa-manual-vs-backend-20261031).
> - On close, square-on faces the backend per-stack equals the visual count (9/10 stacks). Manual equals
>   the user totals for L-80 and L-100.
> - Far faces read about half and are refused.
> - Wrong view roles (LEFT/RIGHT = front) gave 500 "estimated" for a 100-tray block. A same-face guard is
>   the top fix.
> - No genuine trio exists in the field photos.

> 2026-10-31: the Redmi runs APK 0.4.12+23 (new release key), pointed at staging and approved as F39D-8C65.
> The 0.4.11 data on the phone was removed with the uninstall, at the user's choice. NETWORK TEST on Jio LTE:
> all OK over both IPv4 and IPv6. Staging is still in observe mode. Still 0 physical counts.

> 2026-10-26 (later): the staging Worker is 0.4.12 in observe mode, version ef7c1dd3. ADMIN_TOKEN is set
> from work/secrets/staging-admin-token (a new token; the old file was lost with the old machine).
> Production is still 4c1480e6 and open. APK 0.4.12+23 is built (SHA-256 4da7db0a...) and signed with a NEW
> release key (cert 29013b98..., kept in C:\Users\rahul\.egg-tray-signing, back it up). The key cannot upgrade
> 0.4.11, so the phone needs a CSV export and uninstall first. Not installed yet.

> 2026-10-26: new machine (C:\Users\rahul, fresh clone of main 1800db9). 0.4.12 is code-complete but NOT
> deployed, built or installed: staging is still 47cb2378 (0.4.11), production 4c1480e6, and the phone runs 0.4.11.
> Wrangler is already logged in here. Staging has no ADMIN_TOKEN, and the old token file did not come across.
> The local debug key differs from the phone's 27a05295 signer, so there is no in-place upgrade without the old key.
> There are still 0 physical counts. Plan and corrections: the 2026-10-26 PROGRESS.md entry.

> 2026-10-15: release 0.4.12 code (staging only; production 4c1480e6 stays open and unchanged).
> Contract docs/SCAN_JOBS_AND_DEVICES.md (read its "As built" section). Decisions: phones get their own
> device id + secret (secure storage, never in the APK), approved by the admin with scripts/devices.py
> (EGG_ADMIN_TOKEN, local file work/secrets/staging-admin-token, git-ignored); staging rolls out in
> AUTH_MODE=observe (0.4.11 still works) and switches to enforce after the phone is approved; one
> stored job per scan id (retries replay, other photos 409); staging hand counts live under
> state/staging/ because production shares the bucket and stays open; the app keeps unfinished scans
> on disk and tells upload failed / result lost / processing failed / rejected / not authorised apart.
> Evaluation on existing data (reports/eval-20261015, experiment-stack-faces-20261015,
> experiment-walk-fill-20261015): MUTAA = photos already in the repo; 24 usable image-level labels,
> 0 physical counts, 0 counted genuine three-view sets; accepted results are nearly all in-sample.
> Next milestone is decided by data, not code: physical per-stack counts on >= 3 new blocks as
> STRAIGHT/LEFT/RIGHT sets at three distances, then detector retraining on far and cross-stacked faces
> held out by block; walk fix V4 and stack separation C in shadow mode meanwhile.

> 2026-10-14 (later): step 1 counting fixes in source (Python, Worker, app 0.4.11+22), not
> deployed or built: merged face readings, one-layer ambiguity -> "estimated", gap fill capped
> at 2 layers, box/pitch < 0.75 -> retake, block `status` exact/estimated/conflict/needs_view
> drives the app icon and history. See the latest PROGRESS.md entry.

> 2026-10-14: 13 Oct field scans replayed (reports/field-scans-20261013/): 4 new blocks, none
> with a manual count, so still no accuracy figure. 3 withheld (gate refused 6/12 faces: too far
> away / corner block), 1 total 165 with 60 computed. Phone still 0.4.9; Jio IPv6 to workers.dev
> 50% loss vs IPv4 0%. Production Worker is 4c1480e6 (no block model). Field-count discipline
> (manual count per scan) is the gating requirement for every next step.

> 2026-10-12: "backend offline" / failed scans = dropped TLS handshakes and
> 40-66% packet loss on the path to the *.workers.dev addresses from the
> operator's Jio/Wi-Fi connections (reports/network-20261012/); the Workers
> are healthy. App 0.4.9 retries, waits longer, uploads 1600 px photos
> (counts measured identical) and words the error. Tilt limit 8 deg with a
> smoothed sensor. Proposed real fix: custom domain on the owner's Cloudflare
> zone. Phone has 0.4.9 (99-block gallery scan exact on the phone in 25 s);
> 0.4.10 (result icon fix) built, SHA-256 50914fda4f963bfd..., delivered to the user, not yet installed.

> 2026-10-10: Redmi has APK 0.4.7; 0.4.8 is built (no screen trim, whole
> frame shown) but not installed because the phone was unplugged. The capture
> screen never rotates; the hand decides portrait or sideways; photos are
> uploaded upright without a rotation tag. Staging Worker f5776f0d refuses
> sideways photos and accepts narrow faces that fill the height. Measured on
> synthetic phone stills: sideways counts match upright exactly once the
> screen trim is gone (reports/orientation-20261009/). Still needed: a hand
> test sideways on the phone, then real field scans with hand counts.

> 2026-10-09 13:30: APK 0.4.5+16 on the phone. Capture screen = full-screen
> camera; portrait/landscape follows how the phone is held (no button), live
> checks rotation-aware. Landscape not yet tried by hand. Field data still
> awaited; score with scripts/export_manual_counts.py + replay_field_scans.py.

> Midday 2026-10-09: counting now uses the walk counter (51/53 exact on
> references, 99 block exact on staging); rescan reasons include "hold the
> phone level at mid-height". Staging ec90aef6. Rim-edge verification being
> built. Tonight: scripts/replay_field_scans.py on the field scans.

> 2026-10-09: manual count is inside the app (RECORD MANUAL COUNT on the
> result screen -> per-stack form -> SAVE AND SEND -> R2 scans/<id>/manual-count/
> latest.json). Phone picker fixed by using the Android Photo Picker. APK
> 0.4.0+11 (SHA 0c48ffea...) installed on the Redmi with the staging URL.
> End-to-end verified on the phone (APK now 0.4.1+12 with DONE - NEXT BLOCK);
> scoring: scripts/score_field_blocks.py. No accuracy claim yet. Field test today.

> Staging Worker now serves block_model_v1 (version a012c14e..., probed OK 2026-10-08). Production unchanged. Field test tomorrow uses APK 0.4.0 + staging URL.

> Day 1 of the 3-day block scope (2026-10-08, Claude Code): block model wired
> end to end. Worker model_spatial_v1 now returns block_model_v1 (STRAIGHT = X
> face, LEFT/RIGHT = Y faces, interior COMPUTED, observed/computed kept apart,
> total only when faces agree) plus a capture gate (pitch gradient <= 1.2,
> coverage >= 0.45 or 0.25 for a lone stack, height >= 0.4; tuned on the 39
> tagged photos: 17/18 frontal accepted, 18/21 non-frontal rejected). TS port
> proven bit-identical to Python on all 180 archived columns. APK 0.4.0+11
> built (block panel, isometric block view). Suites: backend 21, Worker 39,
> Flutter 74, all green. Not deployed, not committed, not installed (BlueStacks
> off). Next: deploy to the STAGING Worker on user approval, install APK, Day 2
> field test per docs/FIELD_TEST_BLOCK_20261009.md.

> Block model (2026-10-08, Claude Code): user's target is X-face count x
> Y-face count x height -> 3D block -> total. Implemented
> backend/app/vision/block_model.py: grid from two face results (layer_span),
> shared corner counted once, recessed face stacks -> missing front cell with
> the stack behind promoted, interior cells ASSUMED (typical height) unless a
> top-view occupancy grid is supplied; totals keep observed and assumed
> separate; verified only when every cell is observed and faces agree. 8 tests
> pass (14 with layer_span). Photogrammetry stays diagnostic. Next: port span +
> block to the Worker response, APK block render and capture rule, 2-day field
> test with on-site per-stack counts. 3-day scope agreed in principle.

> Per-stack verification (2026-10-08, Claude Code): 13 straight-on labelled
> photos cut into stack columns and inspected. New span counter
> (backend/app/vision/layer_span.py, 6 tests pass) = first-to-last box span /
> median spacing + 1. On 53 resolved stacks: raw V2 boxes 58% exact, span 75%
> exact, 100% within ±1; nine single-block scenes within 2 of the user total.
> Per-stack 20s are inferred from scene totals, not physical recounts.
> Unresolved: img04/img09 (multi-depth), img50 (close-up perspective).
> Next: stack segmentation by depth, rectify before counting, APK frontal
> rule, user confirms labels. See reports/field-labelled-20261007/README.md.

> Field labels (2026-10-07, Claude Code): user supplied 52 WhatsApp photos with
> handwritten verified stack-face totals (Downloads/FileOfEggLabels, copied to
> datasets/field-2026-10/labelled-20261007/). Labels are scene/region totals,
> not per-stack; transcription in labels.csv awaits user confirmation.
> Production V2 baseline: block faces 1/39 exact, MAE 59.1; frontal fill-frame
> faces 12/18 within 5% (median 4.2%), angled 0/16 and distant 0/5 within 5%.
> Next: confirm labels, obtain un-annotated originals, enforce frontal capture,
> test tiled/per-face inference. See reports/field-labelled-20261007/README.md.

> Claude Code handover (2026-10-07): Read docs/CLAUDE_CODE_HANDOFF.md first.
> The staging integration is complete enough for diagnostic testing, but the
> requested recognizable tray 3D model is not implemented. The current dots are
> sparse matched image features. No exact count may be derived from point count,
> reprojection error, or the 3D box. Preserve physical_trays=null and
> verified=false. The next implementation must add dense depth/meshing only
> after checking calibrated overlap, then add tray/stack identity and count
> validation against physically counted held-out scenes. Production Worker and
> default APK URL are unchanged. Working tree is dirty by design; do not reset,
> commit, or push without explicit user instruction.

> Latest integration checkpoint (2026-10-07): APK 0.3.4+10 now reaches the
> staging Worker /v1/reconstruct and existing AWS Lambda. Wide-pair sparse
> geometry displayed in BlueStacks; all four API pairs matched direct Lambda.
> Production Worker/default APK URL remain unchanged. AWS image is now
> pilot-20261007-integration, digest 8511bd3af2afb02a8d7c8107bc83f2032c14299eefbd504cf6105e0d30218dba.
> Backend/Worker/Flutter checks passed (82/20/66 tests; final analyzer clean).
> Remaining emulator pair/rotation checks and full UI audit are pending.
> User expects recognizable tray geometry: current output is ONLY sparse
> matched feature points. Dense depth/meshing and tray-instance association are
> absent; a successful geometry status or low pixel error does not establish
> exact counting. Preserve physical_trays=null and verified=false. See
> reports/reconstruct-integration-20261007/README.md. No commit/push authorized
> by the current integration prompt. Earlier checkpoints below are historical.
>
> Current deployment (2026-10-07): AWS CLI login now works. Lambda
> egg-tray-vision-pilot in ap-south-1 has the protected two-view reconstruction
> route /candidate/reconstruct; image pilot-20261007, digest
> sha256:4ef6034d8adb553478d86f73a131d6c8dff3ba943cf1d49a063b11315cda70fb.
> Photo replay returned 200 and repeatable AWS geometry: 175 matches, 125
> fundamental inliers, 76/94/100 sparse points under assumed focal lengths.
> Windows fits differ (121 inliers, 67/86/100 points). Neither result is a tray
> count: unknown calibration, arbitrary scale and unresolved stack identity/
> occupancy keep physical_trays=null and verified=false. Existing Worker/APK
> are not integrated with AWS. Temporary EC2 builder and its access resources
> were removed. See reports/aws-reconstruction-deploy-20261007/. The older
> checkpoints below describe historical states, including the earlier auth block.
>
> Current verification (2026-10-07): AWS public health is still HTTP 200 and
> unauthenticated candidate requests receive 401. AWS Core now returns Unknown
> tool after reconnection, blocking account changes/protected replay. No new
> deployment or mobile AWS integration occurred. A NEW local overlapping-wide
> pair yielded 175 strict SIFT matches/121 fundamental inliers and 67/86/100
> sparse points under assumed focal lengths. These are uncalibrated geometry
> hypotheses, not tray counts. Reviewed visible references remain 99 and 19;
> physical inventory remains unresolved. APK 0.3.3+9 hit a BlueStacks white
> rendering screen despite accessible home controls. OpenGL-only restart is
> complete; the post-change upload/result test is pending following desktop
> interaction interruptions. No new mobile count was obtained. See
> reports/aws-user-test-20261007/ for the current evidence.
>
> Current AWS milestone (2026-10-06): The Python diagnostic is now hosted on
> Lambda egg-tray-vision-pilot in ap-south-1. Its HTTPS health route returns 200;
> candidate requests require a server-side token in SSM SecureString. The saved
> three-photo replay returned 16 proposals, zero accepted cross-view matches,
> null physical/eligible inventory and verified=false, matching the local result.
> Hosting is verified; successful 3D reconstruction/exact inventory is not.
> Production APK/Worker still use Roboflow V2. The temporary image builder is
> terminated and its access resources removed. See reports/aws-vision-check-20261006/.
> The Oct 5 deployment notes below are historical and superseded by this update.
>
> Reporting update (2026-10-01): Both monthly reports now use larger A4 print
> typography. September includes a user-supplied app screenshot with 89/92/92
> per-photo detections for a user-reported six-times-fifteen 90-tray scene.
> The screenshot says COUNT NOT VERIFIED; no fused total or independent
> physical recount is established from it. See reports/monthly-review-2026/.
>
> Reporting clarification (2026-10-01): August and September 2026 monthly
> progress reviews are saved in `reports/monthly-review-2026/`. In those reports
> "actual" means manually reviewed visible tray layers unless a physical
> recount is expressly documented. A single 100-vs-99 assisted total is 98.99%
> count agreement, not 99% field accuracy; its five stack counts are only 1/5
> exact. Production V2, mobile APK and exact inventory verification are unchanged.
>
> Current milestone (2026-09-28): user requested V5 clean control plus a small

Current follow-up (2026-09-28): reports/stack-heatmap-followup-20260928/README.md
supersedes the earlier dataset/metric snapshot below. Eleven reviewed faces152
visible-layer targets across2retained conservative groups;915 image paths495
contents127near links after excluding36unrelated resume screenshots and adding4
crops. Old frozen947-path inventory remains historical and was not all egg imagery.
Four actual development arms: frozen/BCE1/11 MAE13; thawed/BCE0/11 MAE13.818;
frozen/count3/11 MAE5.091; thawed/count2/11 MAE4.818; all0/2groups exact.
Count checkpoint selection reduces suppression but location errors remain large;
results are validation-selected development evidence, not independent acceptance.
Optional last-block training preserves architecture/inference loading and BN stats.
All occupancy remainsunknown and inventorynull/unverified. V5full-frame control
stillineligible, sources/labels missing for queued exports, productionV2unchanged.
Current priority: semantic center/pitch audit, varied reviewed whole-scene groups,
separate localizer/occupancy supervision, eligible control; then cost-approved AWS
and untouched physical warehouse acceptance. No APK/cloud deployment this session.

> stack heatmap/rim/sequence experiment, leakage-safe development and AWS setup.
> A new physical holdout is a production gate; it must not block development.
> User now has AWS account; no billable resources without explicit approval.
> Implemented inventory947 paths527 unique, seven reviewed faces125 centers,
> two conservative groups, target QA, PyTorch baseline, actual two-group CV,
> solver/localization audit, optional authenticated research backend and AWS
> container/Spot request preparation. V5 frozen subset incomplete: six TRAIN
> crops118 boxes, VALID/TEST empty; not trained. Occupancy remains unknown.
> Heatmap raw six-face training fit6/6 exact hides19 missed/19 spurious positions.
> Grouped held-out result0/7 exact MAE12.142857; candidate rejected. No V2/APK
> replacement or cloud deployment. Only SceneCertifier may eventually verify
> inventory; current candidate route always null total/false verification.
> See reports/stack-heatmap-20260928/README.md and
> model-improvement/stack-heatmap/aws/README.md for measured results, blockers
> and next steps. Historical entries below remain historical snapshots.
>
> Latest focused preparation (2026-09-24): five rectified faces/99 visible-layer
> labels prepared locally and uploaded to Roboflow as TRAIN only; dataset395.
> All five cloud label totals verified at20/20/20/20/19. No training/new model
> yet. img04/img05 are diagnostic only: both have historical TRAIN near-duplicates
> and visual references are not user-confirmed physical counts. No current photo
> is certified as an independent warehouse test.
> See reports/two-view-20260924/focused-training/README.md and validation-candidates.json.
>
> Latest crop diagnostic (2026-09-24): fresh wide76/side19; manual corrected-face
> inference19/22/20/22/17 versus visual reference20/20/20/20/19. Sum100 masks
> per-stack errors (absolute sum7). Automatic localization gives8 regions for5
> stacks. Cropping/rectification helps this known photo but is not an automatic
> exact count or 3D solution. Report and next training configuration:
> reports/two-view-20260924/crop-experiment/README.md. No new model deployed.
> Paid tag-filter editing is blocked; all training is not proven unavailable.
>
> Latest recount/retraining checkpoint (2026-09-24): assistant manual visible
> reference 99 wide (20/20/20/20/19), 19 side; fresh backend V2 returns 76/19.
> 118 approximate correction boxes applied to existing Roboflow records; UI
> confirms 99/19 labels and both TRAIN. These are not held-out test examples.
> Training NOT started: curated tag-filter editor requires paid plan. V5 draft
> only; no generated version, subscription change, new model or deployment.
> See reports/two-view-20260924/manual-corrections/README.md for IDs/next steps.
>
> Latest experiment (2026-09-24): supplied wide/side pair tested for two-view
> reconstruction. Strict mutual SIFT found 2 matches; relaxed matching had
> 11/52 fundamental inliers. No accepted 3D count or point cloud. See
> reports/two-view-20260924/README.md. User-confirmed side reference is 19;
> wide-scene physical total and unchanged arrangement remain unconfirmed.
> Next input: continuous corner sweep showing full top/base and fixed stock.
>
> Latest deployment: private R2 scan archive is LIVE for new valid scans,
> Worker 4c1480e6-0136-4514-8640-b67b02eb98ac. Download hash verified.
> Operator retrieval only; old scans not recovered; APK retrieval UI pending.
> Python diagnostic host prepared/tested, not deployed: user has no cloud account
> and has not chosen paid Cloudflare. Four-photo RF counts 76/87/19/19; bands and
> matching unresolved. See reports/warehouse-20260923 and docs/VISION_HOSTING.md.
>
> Historical server-side clarification (2026-09-23): user wants prior inference inputs,
> not gallery photos. Recent scans have metadata only; no Worker image archive.
> Roboflow library has dataset assets, but no recovered Redmi scan provenance;
> visible Vision Events use case has zero events. Python 3D/band service remains
> local, not deployed. Durable scan-photo storage/retrieval is still required.
>
> Latest addition (2026-09-23): version 0.3.3+9 adds native photo uploads with
> LEFT/RIGHT/STRAIGHT slots alongside live camera capture. Both use the existing
> backend. APK built, signature verified and installed on Redmi; upload screen
> checked. Full picker/submission device test paused because phone was on a call.
> Uploads have no verified camera pose and do not establish ground truth.
> Previous phone images cannot be fetched from this Worker's metadata-only logs;
> no image archive/retrieval route exists. Connected Redmi recovery found two
> gallery photos of the old result screen, not tray inputs. Private app cache
> access is blocked by Android release-package protections; external cache empty.
>
> Current direction (2026-09-23): warehouse-wide physical egg-containing tray
> counts with block identity, calibrated multi-view fusion, band evidence and
> occupancy classification. Read docs/WAREHOUSE_3D_ACCEPTANCE_PLAN.md first.
> APK 0.3.2+8 adds torch control; this is not deployment of hybrid counting.
> Fresh Worker health reports hybrid_ready=false and Roboflow projec-mutta/2.
> Local candidate band analysis is not connected to the deployed Worker.

> Historical checkpoint (2026-09-16): the active work is the **local MUTAA 3D/band
> candidate**, documented in `docs/3D_BEAM_COUNTING_ARCHITECTURE.md` and
> `reports/mutaa-20260916/README.md`. 35 originals have fresh V2 results and
> automatic band/ROI evidence; real 3D identity and eligible totals remain
> unresolved. 62 Python tests and 12 Worker tests pass. APK remains 0.2.2+5;
> latest recorded live Worker is ab67cd59-3f4e-4628-a0fa-d085f56a3fe8.
> No new deployment, APK or retraining. Earlier deployment/training priorities
> below are historical and do not override the current research-only scope.
> Read the latest PROGRESS.md and context.md entries first.

# Current development context

Latest live state (2026-09-16): user-requested APK compatibility repair deployed
as ab67cd59-3f4e-4628-a0fa-d085f56a3fe8. Health supports model_spatial_v1 again;
legacy no-contract/no-ID requests retain baseline behavior. Earlier rollback
version below is historical. Exact hybrid remains unfinished; no APK rebuild.
See reports/backend-compatibility-20260916/README.md and latest progress append.

## Latest publication request — 2026-09-15

User authorized pushing all pending repository changes, including PROGRESS.md,
context.md, supporting documentation and individual-tray photo/annotation data,
to codex/hybrid-cell-counting. This is a development checkpoint; the existing
no-APK-rebuild and no-production-replacement requirements remain active.

## Latest clarification — retraining, 2026-09-15

User requested appending context and explaining retraining and the band counts.
See docs/100_TRAY_SCENE_PLAN.md, latest clarification, for the execution sequence.
Retraining has not started. Six unique newly supplied photos have incomplete
draft foreground labels; they supplement development data. Need full visible
tray labels, shell/egg occupancy review, unchanged-model inference, varied
arrangements and a scene-separated held-out evaluation before model promotion.
19/19/20/19/19 are assisted brightness-band candidates, not RF predictions or
verified physical trays. Do not add one per stack or force the known total.
Physical and eligible counts remain unresolved. Production and APK stay unchanged.

Updated: 2026-09-15. Read with `PROGRESS.md` before work.

Latest focused training audit (2026-09-24): five rectified faces were uploaded
to Roboflow, UI-verified at 20/20/20/20/19 labels and assigned TRAIN. No new
version or training run exists. Do not present img04/img05 as an independent
post-training test: dataset_reconciliation.csv shows each has a near-duplicate
in historical TRAIN (img04 visual32/V2=29; img05 visual120/V2=124). Both counts
are saved visual references, not physically user-confirmed truth. The current
wizard shows395 source images and283/76/36 splits with a required tag filter;
scene-grouping and focused-image inclusion in the generated version remain
unverified. Keep these candidates diagnostic-only. Next valid step is to capture
and physically recount a new scene, reserve it before training, audit grouped
splits, then train/evaluate per stack. See
`reports/two-view-20260924/focused-training/README.md`.

Latest override: local per-stack research only; no APK rebuild or baseline
replacement. See `reports/user-100-tray-case-20260915/RESEARCH_20260915.md`
and the latest append below for 19/19/20/19/19 assisted band candidates and
unresolved physical/eligible counts. Earlier results remain historical.

User has now authorized implementing the 100-tray plan. Confirmed truth: five
columns with 20 egg-containing trays each; one extra empty atop the middle.
The supplied WhatsApp folder has result screens and an annotated scene, not
original capture views; originals requested. Local service now rejects treating
egg_tray detections as stack faces (44 backend tests passed). Assisted existing
layer counter failed this scene with 40/10/10/11/11 candidates; do not promote it.
Evidence and truth: reports/user-100-tray-case-20260915/. Continue development
without replacing the user's rolled-back production baseline during experiments.

CURRENT OVERRIDE: user requested rollback to the original no-cell-ID baseline.

New planning evidence (2026-09-15): user reports a separate scene with 100
egg-containing trays plus one empty; screenshots show 84/90/87, unverified.
Treat this as user-reported truth, not the prior 32-tray reference. See
docs/100_TRAY_SCENE_PLAN.md for model audit/training plus per-stack geometric
reconstruction and validation plan. No production change authorized by this
planning question; keep the requested baseline running.
Wrangler confirmed version 621a5a9c-f486-455f-9a15-0965ca3a710f now receives
100% traffic. Health/ready passed; fresh photo upload tests hit TLS connection
resets and are unverified. Local code remains the newer implementation. APK
0.2.2's model_spatial_v1 preflight is incompatible with this restored baseline;
no APK changes were requested/performed in the rollback. The September 14
deployment status below is historical, superseded by this explicit request.

Latest verified status: OAuth succeeded and the updated Worker is DEPLOYED,
version 0519381f-b99e-4015-8279-cb2c0f99f7f2. Live health and a no-floor-ID
model_spatial_v1 inference request passed. The APK 0.2.2 backend-contract
mismatch is resolved. Older authentication/deployment blockers below are
historical. Exact hybrid counting remains unfinished; hybrid_ready is false.
See reports/cloudflare-deployment-20260914/README.md and latest PROGRESS.md.

The user requests continued development, not a rewrite. Existing repository:
`https://github.com/RAHUL-DevelopeRR/egg-tray-counter-mobile`.

## Latest user requirements — optional markers and measured evaluation

- Floor-cell IDs are OPTIONAL. The user captures LEFT, RIGHT and STRAIGHT; without floor IDs the backend must use model localization, visual stack association and layer evidence. Calibrated markers/height enhance counting when present. Do not block scans solely because IDs are absent.
- Count physical trays containing eggs, not merely agreement between whole-photo totals. Preserve spatial evidence and avoid duplicate counting across views.
- The user requested manually counting a selected photograph and remembering it, then comparing RF and hybrid predictions to that reference before building an Android APK. A saved reference is now in reports/manual-reference-20260913/reference.json: 16 + 16 = 32 visible trays, explicitly a non-blind visual recount of an existing benchmark photo, not a physical inventory audit.
- The user reports Cloudflare and Roboflow authenticated. Browser inventory showed account/workspace URLs, but page control timed out. Do not report the user as unauthenticated; CLI/API access and fresh inference remain unverified.
- The user requests a solid execution plan and reusable prompt. See docs/COUNTING_EXECUTION_PLAN.md.

## Earlier clarified requirement (apply with optional-marker update above)

The user explicitly clarified that “boxed strips” means **painted floor boxes and wall-height reference marks**, not just horizontal tray edges.

Build one photo-counting flow: LEFT / STRAIGHT / RIGHT → automatic physical-cell identification and calibrated geometry + server-side Roboflow V2 tray evidence + optional layer-edge evidence → per-cell hybrid fusion → sum each unique accepted cell once. Do not leave model, height and grid counting as unrelated modes.

- Fix the reported backend-offline issue and deploy the compatible gateway.
- Keep RF bounding boxes and spatial evidence; do not reduce everything to whole-photo totals.
- Recognize floor boundaries/IDs automatically where reliable; manual correction is a fallback.
- Recognize calibrated wall marks and account for depth/perspective before estimating tray-rim height. A floor homography cannot measure a vertical stack by itself.
- Preserve physical cell identity across views. Different-view totals of 40, 40 and 100 can represent different cells; neither compare nor sum them blindly.
- Reject unresolved evidence disagreement; no arbitrary correction factors or fabricated counts.
- Count only egg-filled trays; compute eggs as accepted trays × 30. Detecting the `egg_tray` class alone does not establish egg-filled status.
- Keep expensive vision processing server-side. Reuse Python/OpenCV behind the Cloudflare gateway when Workers cannot run it effectively.
- User authorizes necessary Cloudflare/Roboflow authentication, deployment, new APK build, and verified source publication. Request only genuinely required login actions; continue independent work while blocked.
- Keep private credentials server-side and out of APK, source, logs and documentation.
- Retain V2 `projec-mutta/2`; do not promote V3/V4/tiled models without evaluation.
- Preserve the frozen benchmark. Do not claim 100% accuracy: the supplied handover explicitly says the isolated warehouse result does not establish overall accuracy.

## Delivery requirements

Build and verify a new version, intended `0.2.2+5`, with root artifact `egg-tray-counter-0.2.2-hybrid.apk`. Run Flutter clean/pub get/analyze/tests, Worker/backend tests, APK metadata/signature checks and available emulator/device end-to-end checks. Clearly distinguish completed tests from blocked tests.

Final report should include commit SHA, artifact version/path/hash, service URL/health/readiness, actual model version, RF/height/hybrid benchmark metrics, device results and remaining limitations. Update `PROGRESS.md` before ending substantial sessions.

## Existing reference documents

- `docs/codex-context/CODEX_HANDOVER.md`
- `docs/codex-context/MASTER_SPECIFICATION.md`
- `docs/codex-context/AI_CONTINUATION_PROMPT.md`
- `docs/codex-context/SESSION_DIGEST.md`
- `README.md`

These describe historical state; the clarified requirements above supersede the old split-mode design.

## Latest conversation and work checkpoint

- 2026-09-14: 0.2.2+5 APK BUILT and verified at egg-tray-counter-0.2.2-hybrid.apk. SHA-256 1ae72eb5fefab5ad695603b4cfaeb79d51e32a62c4a2a2224ae8ff042c8a7a4b. It is an incomplete development build; exact hybrid counting and compatible backend deployment remain unfinished. Its debug signer differs from the old APK, so an in-place upgrade is unavailable without the original key. No device test occurred. See reports/APK_0.2.2_BUILD.md. This supersedes earlier statements that no new APK exists.

- 2026-09-13 continuation: Flutter/Android setup recovered; analysis clean, 16 mobile tests and 44 backend tests passed, Worker compilation/dry-run/11 tests passed. Source version is 0.2.2+5; release build underway, no new APK yet verified. Existing live Worker successfully called Roboflow V2: img04 fresh count 29 versus retained visual reference 32, error 3/9.375%. See reports/manual-reference-20260913/LIVE_EVALUATION.md. This was a per-image check using separate benchmark scenes, not three-view validation. Deployment CLI remains unauthenticated; old live contract does not support changed mobile preflight. Exact hybrid integration remains unfinished.

- Full available user/assistant conversation is preserved in `previous_chat.md`, with the supplied continuation brief included. Read it when the concise context here is insufficient.
- The user asked whether the existing three-angle Roboflow analysis was enough. The answer was that three views are useful but not independent proof of correctness; the user then explicitly said, “Okay do the hybrid verification.”
- The user authorized opening Cloudflare and Roboflow sign-in pages. Tabs were opened for the user; authenticated access is not yet confirmed.
- Current branch: `codex/hybrid-cell-counting`, based on main at `8073dbe`. Remote main was fetched and matched the local starting commit.
- Backend/OpenCV and Worker dependency setup succeeded. Hybrid backend/gateway code exists only as untested local edits; see the exact file list and review concerns in `PROGRESS.md`.
- The chosen draft approach uses surveyed ArUco floor/wall references and camera calibration to recover 3D pose, then analyzes each configured physical column. This is not yet a field-tested implementation of arbitrary painted-line recognition.
- No mobile integration, live deployment, new benchmark or new APK has been completed. Never describe version 0.2.2 as built or working.
- Latest request (2026-09-13) resumes implementation toward exact or near-exact counting of trays containing eggs using one hybrid flow. The earlier documentation-only checkpoint is superseded.
- Live checkout inspection found the previously described uncommitted hybrid draft absent. New standalone height/fusion policy is in backend/app/vision/hybrid.py with 20 synthetic unittest cases; API/mobile integration and image evidence extraction remain incomplete.
- The new core distinguishes egg-containing tray count from actual egg count. Trays times 30 is capacity unless every accepted tray is established to contain 30 eggs. Existing UI behavior is not changed by this core.
- Real surveyed calibration and per-layer occupancy evidence are still needed; the user was asked for the dataset folder path. See docs/hybrid-evidence-contract.md and the current correction at the top of PROGRESS.md.

## 2026-09-14 clarification — runtime, deployment and unfinished counting

The existing live backend works: app -> Cloudflare Worker -> Roboflow V2 ->
Worker -> app. Deployment is separately blocked because local Wrangler has no
usable authentication (whoami rechecked), not because Cloudflare inference is
offline. The prior device codes expired. Existing Worker secrets continue to
serve existing requests. Do not conflate browser login, CLI authorization and
runtime Roboflow inference.

The deployed Worker is the old photo-count baseline. Local optional-marker
model_spatial_v1 code preserves detections but deliberately has no accepted
inventory total; Python hybrid policy is not connected to live images/API.
Robust stack matching, occupancy, automatic evidence extraction and the Python
gateway remain to be implemented. Authentication alone will not fix these.
The app preflight currently rejects the old deployment's missing contract.

User now explicitly requests appending progress/previous context and pushing
GitHub. Preserve the source/tests/reports as an unfinished development checkpoint
on codex/hybrid-cell-counting; do not describe this push as deployment or an APK
release. Read previous_context.md for a concise resumption snapshot and the
latest PROGRESS.md append for verification and next steps.


## 2026-09-15 — latest ground-truth and architecture decision

User requested appending the discussion, relevant images and architecture and
pushing GitHub. See docs/COUNTING_ARCHITECTURE.md and
reports/user-100-tray-case-20260915/README.md for linked diagrams/evidence.
Keep physical truth separate from model output: five columns of 20 filled plus
one empty atop column 3 is user-reported inventory. Diagnose instance errors;
do not force any scan to 100. Markers remain optional. Calibrated geometry helps
pose/height; 3D displays evidence and cannot reveal hidden occupancy. Near-100%
requires held-out evaluation and coverage reporting, not one known-image match.
Original capture triplet is still missing. Preserve the rolled-back baseline
while developing the candidate hybrid; this publication is not a deployment.


## 2026-09-15 — local per-stack research checkpoint

User's pasted engineering task explicitly prohibits APK rebuild and replacing
production Worker 621a5a9c-f486-455f-9a15-0965ca3a710f. Keep that override active.
See reports/user-100-tray-case-20260915/RESEARCH_20260915.md for the full report.
New local stack_measurement candidate ranks signed-edge paired bands across
p/2,p,2p hypotheses; old serving layer algorithm is preserved pending validation.
The existing individual-tray-as-stack guard remains intact. No RF training,
model promotion, production deployment or Android build occurred.

Assisted real-image results: legacy 40/10/10/11/11 -> exploratory bands
19/19/20/19/19. Band MAE against reported physical per-column truth is 1.0;
physical and eligible totals remain null. Bands follow brightness/egg structure,
not yet validated physical tray rims. No +1/global multiplier or truth counts
enter inference. Exact physical101/eligible100 NOT reached.

Added geometry-only input, pending101-instance truth records with no invented
geometry, one-to-one bbox-IoU scoring, detection-based stack proposals, native
rectification and versioned measured-height adapter using existing calibration.
52 backend tests passed during development; final checks are recorded in the
report. Source overlays, signal plots, measurements, post-inference scoring and
failed attempts are archived. Manual ROIs are not automatic localization. Real
RF boxes, original triplet, reviewed labels, occupancy training examples and
physical calibration are missing; those measurements cannot be claimed.

Next: full-resolution top/bottom-complete captures/raw RF boxes and per-instance
rim/visibility review; evaluate automatic proposals, physical rim identity and
endpoint evidence, then independent held-out arrangements. Preserve old frozen
benchmarks. Continue only locally/candidate route; do not rebuild Android yet.


## 2026-09-15 — individual tray photographs received

Archived14 attachments as6 byte-unique photographs under
reports/individual-trays-20260915/ with hashes and duplicate mapping. Visually
reviewed: four foreground loaded trays in images1/2, one central loaded tray
in4/5; image3 blurred; image6 mixed/nested/sparse-content stacks needs review.
Added10 selected foreground observation boxes as manual drafts, not10 unique
physical trays. Background annotations incomplete; no training-ready export.
No inference, retraining, deployment or APK rebuild. New scene totals unknown;
never transfer the earlier100-tray truth to these captures. Next: review full
instance/rim labels, confirm small-stack physical counts and egg-vs-shell
occupancy, run unchanged model and measure matched detection errors.
Verification: unique source hashes preserved; annotation boxes in image bounds;
all JSON parsed. This intake changes data/docs only; no runtime tests required.


## 2026-09-16 — live APK/backend compatibility fix

User reported reachable server but optional-marker FormatException before
upload and explicitly requested a fix. Confirmed live baseline health lacked
model_spatial_v1 required by APK0.2.2. Deployed compatibility repair version
ab67cd59-3f4e-4628-a0fa-d085f56a3fe8 with existing model/settings/secrets retained.
Modern model_spatial_v1 scans accept no floor IDs and return spatial evidence;
old no-contract/no-ID requests retain the original baseline route. Explicit
cell-ID contract still validated. This supersedes the previous production
rollback state for this user-requested repair, not for experimental hybrid work.
Compile,12 Worker tests and dry-run passed; live health advertises required
contract. See reports/backend-compatibility-20260916/ for runtime evidence.
No retraining or APK rebuild. Exact hybrid remains unfinished; modern total
stays unresolved. Next: verify a fresh phone scan; continue research separately.


## 2026-09-16 — new upload timeout and reported severe undercount

User reports2/2/25 on views each said to contain100 trays; screenshot separately
shows Dio45-second sendTimeout. Counts are user-reported, not independently
replayed. Compatibility repair did not solve model accuracy or upload reliability.
Source inspection: CameraController uses ResolutionPreset.max; ApiClient sends
original files with45-second send and receive timeouts. Large payload/network
conditions are plausible causes, not confirmed without phone/file evidence.
Band algorithm remains local assisted research and is NOT in the deployed Worker.

APK logs are not uploaded to backend. SQLite history stores result summaries,
not raw images/detection JSON/network traces. Worker observability is enabled,
but modelDiagnostics currently lacks a scan_complete console event; legacy/cell
routes emit counts. Thus historical per-view details may be unavailable even if
request events exist. Do not claim the2/2/25 request was found in logs.
ADB checked: no connected device. Requested USB debugging connection and scan
time/ID to capture upload timing, bytes, network errors and actual input photos.
Need compare returned raw boxes to exact uploaded images before changing model
thresholds or retraining. No additional APK build or deployment in this diagnosis.

## Device diagnosis update — 2026-09-16

USB ADB connection is authorized; Redmi Note 9 Pro has APK 0.2.2 (build 5).
App-specific live log capture started; failing scan reproduction requested.
Release app private cache is inaccessible through run-as. Connection success
alone does not establish that upload timeout or counting accuracy is fixed.

Physical-device retry result (2026-09-16): phone screen directly verified
96/89/98 model detections, projec-mutta/2, 9127 ms, count not verified. Upload
completed on this attempt. Historical timeout and 2/2/25 remain unexplained;
no claim of permanent fix. Bands remain offline research, not deployed.


## 2026-09-16 — MUTAA local 3D/band candidate checkpoint

User supplied a detailed research prompt and two sketches: complementary X/Y
views, per-stack Z evidence, shared corner counted once, egg-containing trays
only, explicit SOP constraints. No deployment, APK rebuild or immediate training
in this task. Starting branch codex/hybrid-cell-counting, HEAD bd8abb4b6ecc8c0fcfaff5e9661b5688e212d558.

Completed: recursively archived all 35 MUTAA originals with SHA-256, dimensions,
top-level EXIF and contact sheet (35 unique); preserved prompt/sketches. Fresh
unchanged projec-mutta/2 inference obtained for all 35 through current gateway,
confidence35/overlap50/class egg_tray. Saved gateway JSON, request mappings,
EXIF-oriented boxes, automatic stack polygons, beam hypotheses and 35 overlays.
Gateway does not expose full raw upstream RF JSON; this remains a limitation.
First pass hit HTTP503 Worker exceeded resource limits on batches05-12; later
retries and one-large-image/two-small-companion batches recovered all inputs.
Original images unchanged. This is not proof of the earlier phone timeout cause.

Implemented local POST /candidate/count-3d for images plus hash-bound saved RF
boxes (disabled for APP_ENV=production). Reuses existing localization and band
analysis, preserves RF/band/height disagreement, unknown occupancy and SOP
violations. SIFT/RANSAC proposes correspondences but never certifies identity.
Explicit-coordinate grid accounting deduplicates shared physical cells, handles
known gaps/unequal heights and blocks conflicts/unknown occupancy. Synthetic
fixtures validate 200/180 totals, shared-anchor dedup and harmonic abstention.

Real findings: image07 RF56, band candidates16/20/22/19/19 from five incomplete
proposals; image10 RF12 and only one partial ROI despite multiple visible stacks.
Image17 broken egg/shell falsely classified egg_tray; image24 empty tray also
uses generic egg_tray label. No accepted cross-view anchor for tentative07/10/11.
Real X/Y grid, physical totals and eligible totals remain unresolved. No audited
real-world98% accuracy claim. No MUTAA truth imported from the old100-tray scene.

Verification: 62 Python backend tests passed; targeted Ruff passed; TypeScript
compiled and12 Worker tests passed (prior compatibility changes included in
publication). Original/source hashes checked,35 results present. Existing AnyIO
deprecation and Node module-type warnings only. All current context docs updated.

Artifacts: reports/mutaa-20260916/README.md, RESULTS.md, scene-groups.json,
per-image-results.json, cross-view-prototype.json, raw/, analysis/, originals/,
design/. Architecture/SOP: docs/3D_BEAM_COUNTING_ARCHITECTURE.md.
APK stays0.2.2+5; latest recorded live Worker stays
ab67cd59-3f4e-4628-a0fa-d085f56a3fe8. No new deployment/retraining/APK.

Blockers/next: user physical totals and scene identity still pending. Review
stack-face/rim/corner/occupancy annotations; test a separate localized-crop V2
ablation and audited labels before training. Complete calibrated correspondence
and per-layer occupancy before claiming an image-to-3D exact count. Instrument
large multipart/base64 resource use separately; do not deploy as part of research.
Commit/push requested to codex/hybrid-cell-counting; verify remote ref after push.

## 2026-09-17 — regional quality and physical-grid candidate milestone

Continued from d5ddcc8 on codex/hybrid-cell-counting. Added source/view/layer
provenance to the existing X/Y/Z accounting core, stronger provisional mutual
SIFT + RANSAC + face-coverage/projected-overlap filtering, regional top/middle/
bottom diagnostics, explicit SOP/visibility declarations and structured targeted
recapture recommendations. Local candidate contract revision candidate-20260917
uses geometry/cells and lowercase statuses, rejects expected truth inputs and
string boolean flags, and cannot claim verified inventory. This is a local
research contract change, not a deployed mobile contract migration.

Verification: 65 backend tests passed; after final SOP/production-guard additions,
all 13 spatial candidate tests passed again. All 13 Worker tests, TypeScript,
targeted Ruff and Wrangler deploy --dry-run passed. Synthetic accounting gives
200/180/195, counts shared front/right and rear left/right stacks once, separates
201 physical from 200 eligible with an empty tray, and withholds totals for
unknown occupancy or unobserved rear positions. Harmonic and regional darkness
checks pass. These are synthetic correctness results, not camera accuracy.

Replayed 35 archived MUTAA originals with matching SHA-256 hashes: regional
analysis on 106 historical proposed faces; one bottom-dark warning (image05),
one possible top crop and eight possible base crops. Missing/incomplete ROIs
remain unassessed; unflagged regions are not certified. Thresholds are pilot
heuristics. Zero new RF calls, no training. Tentative 07/10/11 group still has
zero supported correspondence proposals; same-scene grouping and physical
truth remain unknown. See reports/candidate-20260917/README.md and JSON artifacts.

Worker source now uses native Buffer base64 (compile-time Node types added),
sequential hashing and existing sequential inference, with safe byte-size/stage
logs. Local 12,597,763-byte encoding benchmark: identical output in three runs;
median old 2295 ms versus native 10.93 ms. This does not measure Worker peak RAM
or prove a production resource-limit fix; multipart remains buffered. npm install
reported three high advisories in the dependency tree; no blanket dependency
upgrade was attempted in this counting milestone.

APK stays 0.2.2+5. No deployment, APK rebuild or model change. Latest recorded
Worker version stays ab67cd59-3f4e-4628-a0fa-d085f56a3fe8 (historical, not refreshed).
OpenCV stays local. No hosted Python service or WebSocket integration was added.

Blockers and exact next steps:
1. Confirm one unchanged LEFT/STRAIGHT/RIGHT triplet and independent per-X/Y
   physical/filled/empty counts, including gaps. User confirmation remains pending.
2. Freeze truth separately; annotate complete faces/endpoints, shared corners and
   occupancy. Do not inherit old100-tray truth or correct predictions toward it.
3. Calibrate quality and identity gates on labeled examples; run crop-RF ablation
   before deciding on retraining. Validate per-layer occupancy and unseen coverage.
4. Only then integrate hosted Python with Cloudflare, run resource/load validation,
   and implement guided Android capture against the stabilized production contract.
5. Publish this checkpoint and verify the remote branch matches local HEAD.

## 2026-09-18 — production scope accepted; assigned-view demo executed

User's new production-architecture prompt supersedes the prior research-only
restriction. Requested next work: SceneSolver, deterministic SceneCertifier,
containerized Python, Cloudflare object/session integration and guided Android;
production promotion/APK still require the explicit live/device/truth gates.
User confirms no Python container host is available yet.

Immediate user-directed demonstration completed using supplied RIGHT, LEFT,
STRAIGHT files, despite user confirming they are separate arrangements/count
references. Exact originals/hashes and a pre-run tentative visual reference saved
in reports/production-20260918. Hashes match MUTAA image01/image02/image04; this
is not an unseen blind benchmark. No physical truth supplied.

Fresh unchanged projec-mutta/2 gateway request passed: RIGHT15 LEFT8 STRAIGHT34.
Local FastAPI candidate request passed: faces1/1/3; band candidates RIGHT14,
LEFT10, STRAIGHT8/11/16. Gateway15.17s plus local10.24s. No supported shared-stack
correspondence. X/Y, physical/eligible totals unresolved; verified=false and
recapture_required. No manual reference or expected totals fed into inference.
This is an attempted reconstruction, not a successfully reconstructed 3D scene.
The always-abstaining candidate cannot validate a production certifier. It also
did not establish an automatic unrelated-scene classification.

Saved gateway/candidate inputs and outputs, reconstruction.json, comparison.json,
demo-summary.json and report. Reproducible runner scripts/run_triplet_demo.py;
Ruff passed and live/local requests returned200 with result invariants checked.
No production logic changed; full automated suites were not rerun for this
report/runner-only change. No deployment, training or APK build. APK0.2.2+5.

Next: implement requested production solver/certifier/service/mobile work; obtain
an unchanged triplet and independent per-cell truth for valid 3D regression.
Prepare hosting only when a target is available. Do not replace unobservable
geometry/occupancy with a known-total correction or forced verification.

## 2026-09-18 — current device and publication state

The phone was reported as connected, but restarting ADB and running adb devices
-l returned an empty device list. Treat device capture, APK logs, camera
quality, upload timing and live inference as unverified until an authorized
serial is visible. No agent patch for live lighting/orientation measurement or
the preview endpoint is present in the tracked checkout.

The next implementation reference is the “Live capture pilot and device gate”
section in docs/COUNTING_EXECUTION_PLAN.md: enumerate an authorized device,
capture one reproducible scan with logs, validate the three uploaded files and
server response, then add local quality/orientation gates and bounded preview
sampling. These gates may reject unusable evidence; they cannot prove hidden
trays or egg occupancy. Preserve the old no-ID route and keep verified totals
disabled until same-scene, independently counted validation data exists.

## 2026-09-18 — tools inventory reference

tools.md now documents the MCP servers/plugins configured in the external
config.toml, their prerequisites and auth requirements. It deliberately omits
token values and separates project-required tools (Flutter/Android/ADB,
server-side Roboflow and Cloudflare when deploying) from optional integrations.
The file is a configuration inventory, not proof that any remote MCP is
currently authenticated.

## 2026-09-18 — live constraint gate landed in the app source

The checkout now contains the capture gate, not just a plan for it:
`mobile/lib/services/frame_evidence.dart` (measurement), `frame_preflight.dart`
(judgement and thresholds), `live_frame_preflight.dart` (camera YUV plane plus
accelerometer, still decoding), and the reworked capture pane that shows the
reason and the fix on the viewfinder, locks capture while blocked, persists a
level reference, verifies the written still, and attaches the evidence report to
the upload. `flutter analyze` is clean and 54 tests pass, including a harness
over the ten labelled evaluation frames: 0/10 pass the app guide and 2/10 pass a
full-frame guide, which is why the old 2/10-exact baseline describes captures
the app would now refuse.

Android toolchain paths: ANDROID_HOME/ANDROID_SDK_ROOT =
<repo>/work/toolchains/android-sdk, ADB =
work/toolchains/android-sdk/platform-tools/adb.exe (serial f76d5e20, Redmi Note
9 Pro), Java needs
JAVA_TOOL_OPTIONS=-Djavax.net.ssl.trustStoreType=Windows-ROOT -Djavax.net.ssl.trustStore=NONE.
The 0.3.0+6 release APK built and installed; the live banner is still unverified
because the phone is locked with a pattern, so ADB cannot read or drive its UI.
Still true and unchanged: no exactness claim, no accepted inventory total, no
hidden-layer or egg-occupancy detection, and no Worker deployment from this
machine until `wrangler login` is run.

## 2026-09-22 — live capture review and BlueStacks verification

Completed the existing capture pilot with orientation-aware Y-plane sampling,
independent sensor/frame timing, stale-frame rejection, still-image verification,
per-capture evidence replacement, and serialized camera lifecycle cleanup.
Image-edge framing checks are advisory: background edges cannot establish that
all trays are visible. Phone tilt is measured; left/right viewpoint is guidance,
not calibrated camera pose or 3D reconstruction.

Verification: full Flutter suite 59 passed; flutter analyze reported no issues.
The subsequent BlueStacks layout fix also passed both lifecycle widget tests.
The evaluation-photo replay passes quality checks on 10/10 frames; historical
count MAE remains 22.9. This supersedes the earlier interpretation that rejecting
those photos by edge heuristics demonstrated a useful accuracy improvement.
Fresh gateway smoke returned LEFT 8, RIGHT 15, STRAIGHT 34, accepted=false,
total_trays=null. The unrelated demo scenes cannot validate inventory accuracy.
No Worker deployment, model retraining or Python service deployment occurred.

Built 0.3.1+7 and installed on the phone before the user disconnected it.
Phone remained locked, so its live capture UI was not verified. At user request,
enabled BlueStacks ADB and started Pie64 (127.0.0.1:5555). APK installation and
launch succeeded; home showed SERVER REACHABLE. Live preview reported tilt 90
degrees and locked capture. Home/reopen succeeded. Emulator screenshot exposed
an overlapping guidance panel; moved it outside the preview to a full-width
scroll panel. Final artifact and screenshot verification: see
reports/live-capture-20260922/README.md.

Next: validate warnings using a real phone and controlled dim/bright/blur/tilt
conditions; collect unchanged LEFT/RIGHT/STRAIGHT scenes with independent filled
and empty counts per stack. Calibrate quality thresholds using those captures.
Only then evaluate count error and false acceptance. Stack visibility, true
viewpoint calibration and hidden occupancy remain unimplemented/unverified;
no exact-count or 100-percent accuracy claim is supported.
> Deployment update (2026-10-05): User asked to host the Python vision backend
> on AWS and verify real-photo 3D reconstruction. AWS is the requested host.
> AWS Core briefly reconnected: account 608942062000 in ap-south-1 now has a
> private seven-day S3 pilot bucket and ECR repository. Reauthentication is
> required again before upload/build; no Lambda image, function, or endpoint
> exists yet. This machine has no local AWS CLI/profile or Docker. The local
> diagnostic returns an unresolved count for the saved photos; see
> reports/aws-vision-check-20261005/. Hosting does not certify tray identity,
> egg occupancy, or exact warehouse inventory. Keep production V2 separate
> until a physically recounted, scene-held-out acceptance test passes.
>
> 2026-12-08: The operator wants the visible stacks at their physical positions before the total. The example with heights 4 and 8 should show two stacks. In this depth-face example we tested 4 at the front and 8 at the back. Twelve trays is the sum, with capacity for 360 eggs when every tray is full. This is an illustrative layout, separate from the November field reference.
>
