# Which error is it: detector, grouping or counting? img-30 and img-36, runs A to C (8 Dec 2026)

The first deliverable of [Dec_8_plan.md](../../Dec_8_plan.md): a per-stack review of two saved development photos, and
the plan's runs A to C on both encodings of each. All of it is offline. It made no detector calls, no deploys and no
installs, and changed no Worker code. Every number is tagged:
- **[V]** reviewed from the photo by AI agents (not a physical count);
- **[U]** the handwritten label;
- **[M]** the Worker's output on saved boxes;
- **[S]** synthetic.

## What was reviewed, and how

| Photo | Encodings (saved box sets) | Scene |
|---|---|---|
| img-30 (block G03, MUTAA L-80) | `batch-10` straight (7 Oct, 81 boxes), `L-80` straight (31 Oct re-encode, 82 boxes) | one face of 4 stacks, square-on |
| img-36 (block G15, MUTAA L-109) | `batch-12` straight (117 boxes), `L-109` straight (121 boxes) | a front face with a short front-left stack, the back stack above it, a set-back short stack and a stack behind it at the right |

**How the review was done:**
- `prep.py` painted out the handwritten count and numbered every saved box by its index.
- Two Claude Code reviewers (A and B) then worked blind to each other, to the labels, to the registry and reports, and
  to every counter output.
  - Each recorded the stacks from the pixels: role, depth row, whether top and bottom are visible, and the visible
    tray layers counted rim by rim on 2-4x crops.
  - Each gave an edit for every saved box: keep, drop, split over stacks, or split over trays.
  - Each listed every visible tray that has no box.
- **What "blind" covers.**
  - Checked in the agents' logs: no reviewer opened any file outside its review pack and its scratch folder (307 file
    and command references, 0 outside), and none ran Grep or Glob.
  - Not blind to the counter's grouping: the pack's colours and strip crops follow the Worker's x-grouping of the
    boxes. It did not steer them: both reviewers split img-36's mixed column, which that grouping merges.
- A third agent reconciled them, re-inspecting every disagreement and recounting at least two agreed stacks per photo.
  - img-30: A and B agreed on all four target stacks.
  - img-36: they disagreed only on stack ids, neighbour stacks and cover counts, never on a target count.
- I rendered the corrected boxes (`review/<set>/corrected.jpg`) and checked the two decisive spots myself.

The review is **[V]**, not reviewed by the user, and is not a physical count. Files:
- `review/<photo>.reviewed.json` (reconciled);
- `review/<photo>.annotators.json` (A and B).

**The runs** (`run_abc.mjs`, local Worker 0.7.3 plus the uncommitted guard, dist `D65FB432`):

| Run | Input | Counter |
|---|---|---|
| A | the saved V2 boxes | today's counter (`spanColumns` + `faceColumns`) |
| A+sep | A with the October separator's upper segments removed first (the automatic arm of `reports/ownership-check-20261207`) | the same |
| B | the reviewed boxes: duplicates dropped, wide boxes split, missed trays added at the stack's pitch | the same |
| C | B's boxes grouped by the reviewed stack | `walkLayers` per stack, so gaps are filled only inside one stack |

Each counter column is matched to a reviewed stack by the owners of its boxes. A column holding two stacks is reported
as merged.

## Per position

The reference is the reviewed count of **visible** layers [V]. "–" means no column was read for that stack.

| Photo | Stack | Reviewed [V] | A | A+sep | B | C | Cause of A's error |
|---|---|---:|---|---|---|---|---|
| img-30 / L-80 | S3 front | 20 | 20 / 20 | 20 / 20 | 20 / 20 | 20 / 20 | |
| | S4 front | 20 | **19** / 20 | **19** / 20 | 20 / 20 | 20 / 20 | detector: the top tray's only box spans S3 and S4 (batch-10 only) |
| | S5 front | 20 | 20 / 20 | 20 / 20 | 20 / 20 | 20 / 20 | |
| | S6 front, bottom cut by the frame | 20 | **19** / **19** | **19** / **19** | **19** / **19** | **19** / **19** | counter: the frame-cut bottom box (height 22 against about 45) sits 15 px under the box above and is merged as a duplicate |
| img-36 / L-109 | S3 back row, above S4 | 10 | – / – | – / – | **22** / **22** (merged with S4) | 10 / 10 | grouping: one column holds S3 and S4 |
| | S4 front, short | 10 | **16** / **17** (merged with S3) | 10 / 10 | – / – | 10 / 10 | grouping |
| | S5 front | 20 | 20 / 20 | 20 / 20 | 20 / 20 | 20 / 20 | |
| | S6 front | 20 | 20 / 20 | 20 / 20 | 20 / 20 | 20 / 20 | |
| | S7 front | 19 | **18** / **18** | **18** / **18** | 19 / 19 | 19 / 19 | detector: the bottom tray has no box |
| | S8 front | 20 | 20 / 20 | 20 / 20 | 20 / 20 | 20 / 20 | |
| | S9 front | 21 | **20** / **20** | **20** / **20** | 21 / 21 | 21 / 21 | detector: no box on a green egg tray resting on a pulp sheet on top (see open question 1) |
| | S10 set back, short | 5 | – / – | – / – | 5 / 5 | 5 / 5 | detector: only 2 of 5 trays boxed, so no column (3 or more boxes needed) |
| | S11 two rows back, a sliver | 14 | – / – | – / – | – / – | – / – | detector: no box at all (cannot be placed for B) |

**Per physical stack** (13 target stacks; the two encodings of a photo are one scene, not two samples). Counts are
stacks read right in both encodings, with "+1" for a stack right in one encoding only:

| Run | img-30 (4 stacks) | img-36 (9 stacks) | All 13 |
|---|---|---|---|
| A | 2 +1 | 3 | 5 +1 |
| A+sep | 2 +1 | 4 | 6 +1 |
| B | 3 | 6 | 9 |
| C | 3 | 8 | 11 |

- **Independent detector misses B fixes, by stack:**
  - img-30 S4's top (one encoding only);
  - img-36 S7's bottom;
  - img-36 S9's top, conditional on open question 1;
  - img-36 S10, a set-back short stack the reviewers were unsure belongs to the block.
  - Only S7 is a front-row miss that holds in every reading.
- **Grouping errors only C fixes:** one mixed column (img-36 S3 above S4).

**Sensitivity to open question 1.** If S9's green tray is not a layer:
- S9's reference becomes 20.
- A is right at 13 of 26 readings, and B's gain is 5 rather than 7.
- The reviewed front row is 109, the label.
- The separator's 108 is then wrong at one position (S7), not two.

**Readings right, out of those scored** (each encoding counted separately; img-30: 4 per encoding; img-36: 9 per
encoding):

| Run | img-30 | L-80 | img-36 | L-109 | All 26 |
|---|---|---|---|---|---|
| A | 2 | 3 | 3 (3 wrong, 3 none) | 3 (3 wrong, 3 none) | 11 |
| A+sep | 2 | 3 | 4 (2 wrong, 3 none) | 4 (2 wrong, 3 none) | 13 |
| B | 3 | 3 | 6 (1 wrong, 2 none) | 6 (1 wrong, 2 none) | 18 |
| C | 3 | 3 | 8 (0 wrong, 1 none) | 8 (0 wrong, 1 none) | 22 |

**Face verdicts [M] and sums:**

| Set | A | A+sep | B | Reviewed front row [V] | C, front row | Label [U] |
|---|---|---|---|---:|---:|---:|
| img-30 | accepted 78 | accepted 78 | accepted 79 | 80 | 79 | 80 |
| L-80 | accepted 79 | accepted 79 | accepted 79 | 80 | 79 | 80 |
| img-36 | withheld (flagged) 114 | **accepted 108** | withheld (flagged) 127 | 110 | 110 | 109 |
| L-109 | withheld (flagged) 115 | **accepted 108** | withheld (flagged) 127 | 110 | 110 | 109 |

## What it shows

1. **Both kinds of error are real, and they are different stacks.**
   - Detector errors that B removes:
     - img-30 S4 top (one encoding);
     - img-36 S7 bottom, S9 top and S10 (both encodings).
     - 7 of 26 position readings.
   - Grouping errors that only C removes:
     - img-36's mixed front-left column, S3 above S4 (both encodings);
     - 4 position readings.
   - B alone does not fix the mixed column: with every box correct, the counter still reads S3 and S4 as one column of
     22. This is the same mechanism as the 20 Nov field 3×3 (12 read as 16).
2. **Every detector miss is at a stack end**, top or bottom. The October miss taxonomy found the same, so end misses
   recur across blocks.
   - The two whole stacks with no column (S10, S11) are set-back or far stacks, outside the front row.
3. **Fixing ownership alone releases wrong faces.**
   - The automatic separator fixes S4 (16 → 10) on img-36.
   - That turns a correctly withheld face into an **accepted 108**. It is still short at S7, whose bottom tray has no
     box; it is short at S9 too if the green tray counts.
   - It is wrong against the review (110 [V], or 109 without the green tray) and against the label (109 [U]).
   - This is the risk the plan's gate for run D guards against. An automatic assignment that only cleans the grouping
     uncovers the detector's end misses and releases them.
4. **One residual is in the counter, not the detector or the grouping.**
   - img-30 S6's bottom tray is cut by the frame, and its short box is merged as a duplicate. B and C both read 19.
   - The face already carries the `end_at_frame_edge` and `end_box_cut_short` doubts. The face verdict is still
     "accepted", as in the 1 Nov taxonomy.
5. **C is an upper bound, not a prediction.**
   - It uses reviewed boxes and reviewed ownership.
   - With them, every stack that had at least one box was read right (16 of 16 on img-36; 6 of 8 on img-30).

**The plan's decision rule (step 2):**
- **B (detector):** by physical stack, B fixes four stacks.
  - Only one is a firm front-row miss: S7's bottom.
  - The other three are img-30 S4 (one encoding only), S9 (conditional on question 1) and S10 (block membership
    unsure).
  - End misses also recur in the 1 Nov taxonomy. So the case for a detector candidate is real but thin on this sample.
- **C (grouping):** it fixes the one mixed column. That points to stack assignment.
- **Neither dominates**, so both apply.
- **Run D (automatic assignment):** it should not advance alone. Point 3 shows how it turns a withheld face into a
  wrong release unless end misses are also handled. It was not built here; the plan gates it on this result.

## Limits

- **Small sample.** Two scenes and four encodings, all development images.
  - img-36 is in the detector's training pool ("leaked").
  - Both were used before: in the October gate tuning, and img-30 in the miss taxonomy.
- **Development review only.** Nothing here is held-out evidence.
  - The plan's bar for D ("separate block groups, zero newly wrong released totals") cannot be met with saved data.
  - The only ownership-annotated groups built the separator, and img-47 and img-49 stay reserved.
- **The unit differs from the product's.** The reference counts egg-tray layers and leaves pulp covers out
  (`covers_on_top`). The product unit is tray layers with cover trays included.
- **The reference is visible layers [V], not a physical stack count.**
  - img-30 S6's bottom is cut by the frame: more trays may stand below it.
  - img-36's back stacks are only partly visible.
- **Box placement.** Missed trays added for B are placed at the stack's pitch, not drawn.
  - S11 and the neighbour stacks had no box, so nothing was placed for them.

## Independent check (added 8 Dec, later): see [manual-check/](manual-check/README.md)

**Against earlier AI counts of the same photos**, made by other runs before 8 Dec:

| Earlier count | Agreement with this review |
|---|---|
| 31 Oct three-counter consensus | 11 of 11 |
| 1 Nov Opus counter | 7 of 7 |
| 1 Nov Fable counter | 4 of 12 |

The Fable counter is one lower on img-30 S6 and on img-36 S3 to S9, which are exactly the stacks behind the
detector-miss and "separator 108 is wrong" conclusions.

**Those conclusions stand on AI counts that another AI counter disputes.** A blind human tally page and its scoring
script are ready in `manual-check/`; no human count has been made yet.

## Open questions for the user

1. **img-36 S9:** a green plastic tray holding eggs rests on a pulp sheet on top of the stack. The reviewers counted it
   as a layer (21). Without it the front row reads 109, the label. Should such a tray count as a layer of the block?
   The review was not changed to match the label.
2. **Next step.** Which of these should come next?
   - A targeted detector candidate for stack-end trays (a training run: your OK, paid).
   - A stack-assignment prototype (run D) that withholds whenever a stack end is uncertain.
   - Both, in that order.

## Reproduce

From the repository root, after `npm.cmd --prefix cloudflare-worker run build`, with Python 3, Pillow and NumPy:

```powershell
python reports/stack-review-20261208/prep.py
node reports/stack-review-20261208/run_abc.mjs
node reports/stack-review-20261208/run_abc.mjs --json > reports/stack-review-20261208/run_abc.json
python reports/stack-review-20261208/render_corrected.py
node reports/stack-review-20261208/explore_positions.mjs
```

- `prep.py`: the review packs.
- `run_abc.mjs`: the tables above (also saved as `run_abc.txt`).
- `render_corrected.py`: review/<set>/corrected.jpg.
- `explore_positions.mjs`: the step 3 synthetic cases.
- `save_reviews.py`: rebuilds the review files from the review workflow's journal.

## Step 3 and step 4 of the plan, the same day

- **Step 3, offline [S].** `cloudflare-worker/test/stack_positions.test.mjs` now asserts position, height, evidence
  class and total separately.
  - **Correct:**
    - 4 → 8;
    - its swapped order 8 → 4;
    - the 12/13 front conflict;
    - a rear stack visible only at its top (withheld by the guard, rear 8 kept);
    - equal heights on a 2 × 2 (placed by the corner reading; without one, the total is withheld);
    - duplicate side photos and exchanged side photos (both withheld);
    - a gap in the front row and inside a deep block (both withheld);
    - a check that a right total at the wrong positions fails.
  - **Known wrong, kept as `todo`:**
    - A front stack's missing end box on STRAIGHT releases **11 for 12**. Both side photos read that corner 4, but
      faces one layer apart keep the reading with fewest filled layers (STRAIGHT on a tie) and mark the total
      `estimated`.
      - It is related to S03/S04 (one tray missed on a face), but not the same: there, one reading is short; here, two
        agreeing photos are overruled.
      - Changing the tie-break would change a release rule, which is the user's call.
    - A withheld front-row gap is drawn closed: the far stack shows at x = 1, not x = 2.
  - The November 3×3 stays in `reports/nov20-field-replay-20261207/replay.mjs` (reproduced unchanged).
  - **Phone part:** not run. No `adb` on this machine.
- **Step 4.** No existing blind or physical recount sheet has data.
  - `reports/blind-count-20261101/sheet.csv`: 0 of 57 rows filled.
  - `datasets/field-2026-10/counts.csv`: an empty B01 template.
  - The only manual per-stack records are WH-99 and MECH-DONE, which are excluded as truth.
  - None links to the five November jobs.
