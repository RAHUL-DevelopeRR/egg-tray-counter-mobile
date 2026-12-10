# Why every emulator scan said RETAKE NEEDED: end-to-end debug and plan (8 Dec 2026)

**Sources.**
- The five stored staging answers (`raw/`, read-only through the admin routes).
- The 15 photos exactly as the app sent them (`photos/`, SHA-256 checked against the archive keys).
- The model's boxes drawn on them (`overlays/`).
- Offline replays (`replay_stored.mjs`) on committed Worker 0.7.3 and on the local build: both reproduce all five
  staging answers exactly.
- Five per-scan analyses and one fact check (`debug-analysis.json`).
- Evidence tags: [M] model or Worker output, [V] visual reading of a photo by an AI agent (not truth), [U] handwritten
  label, [R] offline replay, [S] synthetic.

## 1. What happens to one scan, end to end

| Step | Where | What happened on these scans |
|---|---|---|
| 1. Photos chosen | app 0.7.1, "Gallery (testing)" | Three photos from the emulator's gallery. The capture source is recorded as `uploaded_photo`, with **no phone heading**. |
| 2. Block size | app | Sets 1–3 declared 4 × 3, 5 × 1, 4 × 1; sets 4 and 5 skipped. |
| 3. Prepare and upload | app → staging Worker | Each photo is turned upright and scaled to 1600 px on its long side (e.g. 725 × 1600 for a tall MUTAA original), then sent with the declaration to `/v1/scans/count`. |
| 4. Model | Worker → Roboflow `projec-mutta/2` (confidence 0.35) | One `egg_tray` box per tray layer it sees, with x, y, width, height and confidence. **3 paid calls per scan.** |
| 5. Columns | Worker `spanColumns` | Boxes are grouped into stack columns by x position only. Groups of 3 or more boxes are counted. Each column's layers are counted by walking down its boxes at its own pitch (`walkLayers`), filling at most 2 missed layers per gap. |
| 6. Photo checks | `captureQuality`, `faceColumns` | Per photo: too small or far, angled, sideways-looking, pitch changing across the face. Per column: span and walk disagree, missing layers, top of the stack showing, a stack behind, a column at the frame edge. |
| 7. Side check | `sideCheck` | A gallery photo has no heading, so the Worker cannot know whether LEFT and RIGHT are really the side faces. For a block deeper than one row it then refuses: "not confirmed as a side face … hidden stacks cannot be computed". **This is by design: a gallery scan never gives a deep total.** |
| 8. Grid and stacking rule | `buildBlock`, `stackingRule` | The front and side readings are placed in an X × Y grid. Hidden stacks would get the full height H by the farm rule, but H needs two clean readings on two faces, one a back corner. Missing → `no_rule_height`. |
| 9. Answer | Worker → app | `block.status` `needs_view` and no total on all five; the app shows **RETAKE NEEDED** with every conflict as a bullet. |

## 2. Scan by scan: what the model labelled and why it was refused

| Scan | Photos | Model labelling | Why no total |
|---|---|---|---|
| 1 | Field block 9b4c783e, the only genuine three-face set | **Good** on all three photos: one box per egg row, a few harmless duplicates. Columns read 15/15/15/14, 16/15/16 and 15/14/15 [M]. Empty cover trays are boxed on some stacks and not others, which causes the 15 vs 16 at the front-left corner. | Gallery photos carry no heading (by design). The stacking rule found no clean back-corner height. |
| 2 | L-100 | **Very good:** 5 × 20 on all three photos [M], matching the label 100 [U]. | The side photos are the front again, from an angle, so the repeat-front refusal fired correctly. |
| 3 | L-80 (img-30, 31, 25) | STRAIGHT good, but **78**: 20/19/20/19 [M] against 80 [U], the known stack-end misses. LEFT poor (oblique view). RIGHT **unusable**: a close, high corner view with boxes spanning 4–5 trays at confidence 0.35–0.58. | Not a genuine three-face set; photo checks failed on the side photos. |
| 4 | MUTAA near | **Major errors to unusable.** At about 20 px per layer the model boxes about every other tray. Boxes land on other blocks, a step block and floor piles. | Too far; the sides are other faces. |
| 5 | MUTAA far | **Major errors to unusable.** Same problems, plus an elevated view where boxes span two trays. | The same reasons. |

**Counts per status: 0 exact, 0 estimated, 0 conflict, 5 needs_view.** Nothing wrong was released, and none of
these blocks has a physical count. No accuracy can be scored from this.

## 3. What went wrong

**A. The test itself, on my side.**
- Four of the five photo sets are not real STRAIGHT/LEFT/RIGHT sets, and the only real one is 3 deep. A gallery
  scan of a deep block can never release a total.
- So the 15 paid calls could only exercise refusals. They did show that the app → server path works, but they could
  not show a count.

**B. Real problems in the product, found by the trace.** All are verified; none released a wrong number.

| # | Problem | Severity | Owner |
|---|---|---|---|
| 1 | "**no full height for the hidden stacks … retake this side closer**" appears on all five answers. No retake can clear it: in gallery mode it is impossible, and scans 2 and 3 were declared one row deep, so they have no hidden stacks. The side it names is picked by a 0-0 tie, not by evidence. | misleading message | Worker |
| 2 | Gallery refusals state "**this block is N stacks deep**" as fact. N is just the larger column count of the two side photos and ignores the declared size: scan 3 was declared 4 × 1 and told "4 deep". | misleading message | Worker |
| 3 | The declaration shows "**not compared**" with no reason on the gallery path. | misleading message | Worker + app |
| 4 | A declared depth of 1 is ignored: the depth comes from the side photos, so the stacking rule runs on invented hidden stacks (12 on scan 2, 8 on scan 3). This is the cause of #1 on one-row blocks. | weakness, a decision | Worker |
| 5 | The reason that actually decided scans 3–5 (the photo check) is not among the bullets. It appears only once, below the button, after 10–15 bullets that no retake can clear. | misleading message | app + Worker |
| 6 | "The trays look **sideways** … hold the phone level" is given for level photos taken from above or at a grazing angle. | misleading message | Worker |
| 7 | Columns are grouped by x only, so loose trays, floor piles and other blocks join stack columns. It fails safe here, but the retake text then names the wrong cause. | weakness | Worker |
| 8 | A weak 3-box fragment can set a photo's reference pitch and make the real near stack look "recessed" (scan 3 RIGHT). | weakness | Worker |
| 9 | **Model:** at about 20 px per layer it boxes every other tray, and the column then agrees with itself (half-reads pass the checks, the FR04/S03 class). On oblique, elevated or corner views boxes span several trays. Empty cover trays are boxed inconsistently. | weakness | model |
| 10 | **Framing mismatch.** The Worker doubts any column that ends less than one box height from the top or bottom of the frame (`end_at_frame_edge`). The phone's framing check and the advice "fill the frame" push the other way. On the one genuine block (scan 1) every back-corner reading is doubted. **With live camera headings, a CORNER photo and the declaration, the replay still withholds it (`no_rule_height`) [R].** | weakness, important | app + Worker |
| 11 | `suggested_inputs` asks for the block size even when one was sent and disagrees with the photos. | misleading message | Worker |
| 12 | img-30's stack-end misses (78 for 80): the known S03/S04 class, reproduced live. | known | model + Worker |

**C. The most important finding for the farm.** Even the one genuine block (scan 1) would most likely be withheld in
a live scan:
- Its side photos repeat the front, so it needs the **CORNER photo**. The CORNER reading rests on model boxes on an
  oblique view, exactly where this debug shows the model is weakest. CORNER reading has never been validated on a
  real photo.
- Its framing leaves less than one tray-height of margin above and below the stacks, so the Worker doubts every
  reading the stacking rule needs (#10).

## 4. The plan

Every item says what it needs. Nothing below is started without the OK it names.

### Now, free, offline (no deploy, no install, no paid call)

1. **The messages.** Draft Worker fixes for problems #1, #2, #3, #5, #6 and #11, with tests; scan 2 shows the
   expected change.
   - These change wording only. A total that is withheld stays withheld, and no total changes.
   - They go to staging only with your OK, and only after the app compatibility check.
2. **A decision for you on #4.** Should a declared depth of 1 override the side photos' column count? It changes how
   one-row blocks are judged. I would show it first as an offline replay listing every case that changes, as the
   rules require.
3. **Capture card for the next field visit.** Leave about one tray-height of floor and of space above the top in every
   photo (#10). Stand square, at mid-height, not from above (#6, #9). Keep other blocks and loose trays out of the
   frame (#7). This is the cheapest fix for the most important finding.
4. **The blind human tally** of img-30 and img-36 (`reports/stack-review-20261208/manual-check/index.html`, ready). It
   settles the ±1 disputes behind the 8 Dec conclusions.

### Next, needs a physical block, not the farm

5. **A small test block wherever you are:** for example 2 × 2 or 3 × 2 stacks of about 5–10 egg trays each, counted by
   hand before scanning. That is a true physical count [P], the first in the project.
   - Scan it live with the Redmi (app 0.7.1, guided camera): STRAIGHT, LEFT, RIGHT, the block size, and the CORNER
     photo when asked.
   - It tests what no gallery scan can: phone headings, the side check, the CORNER reading on a real photo, and the
     framing rule.
   - Cost: about 4–5 paid calls per scan. I state the number before each scan; you approve it.
   - If the trays must hold eggs for the model to box them, use filled ones or say so. Empty trays may be boxed
     differently, which is itself worth knowing.
6. **The CORNER photo from the 20 Nov field 3 × 3 (e11ea3e8).** It is in the staging archive, but its raw boxes were
   never stored. One paid call through staging would give its real CORNER reading for the first time. Your OK first.

### Then, decisions only you can make

7. **Model.** A targeted retraining candidate for stack ends, cover trays and oblique views (#9). This is a paid
   training run, Plan 4 Phase 4, and needs your OK and its cost first. Compare it with V2 on held-out blocks, scored
   per stack.
8. **App releases.** Any app fix (framing, messages) needs the release keystore: the phone runs 0.7.1+32, and its
   source and key were on the lost laptop.
   - If the keystore can't be found, a new key means uninstalling the app on the Redmi. That loses its history and
     needs a new device approval (now possible with the new admin token).
   - That choice is yours.
9. **Farm day A** (Plan 5 Phase 3): audit the stacking rule by opening 2–3 blocks during load-out. Take physical
   per-stack counts with the protocol and the capture card above.

### What not to repeat

- **No more gallery scans of non-genuine sets.** They can only produce refusals.
- **Gallery scans are only for one-row blocks with real side photos.** The 99-tray row from 7 Nov is the only such set
  on record, and the only gallery test that could show a released number.
