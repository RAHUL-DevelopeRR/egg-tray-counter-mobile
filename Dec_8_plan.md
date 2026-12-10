# December 8 plan for recreating the tray layout and validating the count

**Keep the current Roboflow model and Flutter renderer for the next iteration.** Use the archived photos to test whether each visible tray rim can be assigned to the correct physical stack before counting layers. This addresses a reproduced field failure and can start between visits. Use the next load-out to record what was physically inside each stack.

## What a correct scene means

For the example below, assume one stack wide and two deep. The STRAIGHT photo defines the front. Coordinates start at zero, with `x` increasing to the operator’s right and `y` increasing toward the back.

| Physical position | Expected scene | If STRAIGHT reads 13 and both sides read 4 at the front |
|---|---:|---|
| Front (0,0) | 4 layers | Disputed. Show the three photo readings. |
| Back (0,1) | 8 layers | Keep the supported 8 at the back. |
| Whole block | 12 trays | Withhold the total pending resolution. |

The acceptance test compares **both positions and both heights**. A single tower of 12, two towers of 8 then 4, or a guessed 13 all fail. In the clean synthetic replay the app can show **4 → 8** and the Worker labels the deep-block total *estimated*. If all 12 trays are full, that is **360 eggs**. For actual inventory, count 30 per full tray, add the eggs individually counted in partial trays, and exclude empty covers. Unknown fill means actual eggs remain unknown. [Position regression test](cloudflare-worker/test/stack_positions.test.mjs) · [Counting units and recount protocol](docs/PHYSICAL_VALIDATION.md)

## Project status on December 8

| Area | Evidence and remaining gap |
|---|---|
| Detector and early alternatives | On the same ten development images, V2 scored 2 exact with mean absolute error of 22.9 trays, V3 scored 2 and 20.7, and V4 scored 1 and 21.4. None passed both promotion criteria. Tiling, a learned heatmap and a separate rim reader were also investigated. V2 (`projec-mutta/2`) remains the baseline for visible tray boxes. [Model comparison and experiments](reports/nov20-field-replay-20261207/README.md) |
| Photo-to-grid counting | The Worker groups 2D boxes into columns, estimates layers from spacing, maps accepted face readings to grid cells and reconciles shared corners. The app draws a stack per cell. Deep blocks use a declared footprint. Hidden heights may come from the farm stacking rule and stay labelled as estimates. The current release contract reserves `exact` for qualifying one-deep blocks. [Worker](cloudflare-worker/src/index.ts) · [Grid contract](docs/GRID_CONTRACT_0.7.0.md) · [App renderer](mobile/lib/features/scan_flow/block_view.dart) |
| November field scans | Five guided jobs were recovered. One 1×1 returned 10 and four withheld the total. For `e11ea3e8`, five photos arrived and CORNER read 3×3. Missing declared dimensions blocked the grid. Supplying 3×3 in replay restored the grid, but RIGHT had poor framing and other evidence still conflicted. No independent physical tally has been linked to these jobs. The archived CORNER interpretation is reproduced by a fixture because its raw boxes were unavailable. [Five-job replay](reports/nov20-field-replay-20261207/README.md) |
| Why the foreground height was wrong | In that scan the operator identified **three visible rear layers** under four yellow boxes. The counter reads three from those four boxes alone and twelve from the foreground alone. Combined, it reads **16**, including a gap it filled across the depth boundary. The hidden portion of the rear stack remains unknown. The October separator improved grouping on development polygons from 48/74 to 58/74. In the later replay it corrected the foreground reading but introduced two new wrong synthetic totals, both 278 for 279. [Annotated photos and comparison](reports/ownership-check-20261207/README.md) |
| Evidence available for evaluation | The registry has 72 face records and 22 trio replays. Of 24 usable labelled photos across 19 block IDs, 18 match the historical detector pool. Only img-47 and img-49 are tagged untouched. Four of 22 trio replays release a total, all variants of the same substituted 99-row case. These are useful regression tests. Field accuracy still requires independent block counts. [Replay registry](benchmarks/registry-20261101/README.md) · [Dataset audit](reports/ownership-check-20261207/README.md) |
| Mobile and deployment | Local app 0.7.0+31 can recover a skipped size before upload, omit empty elevated taps, and show ordered heights for a line of stacks. Local Worker 0.7.3 includes the uncommitted stepped-column guard, build hash prefix `D65FB432`. Last recorded staging deployment is `43f1b17a`, production `4c1480e6`. Latest recorded full checks were 266 Flutter tests passed, analyzer clean, and 337 Worker tests passed with 27 TODO. The local UI and guard still need device validation. [Progress log](PROGRESS.md) |
| Separate 3D experiment | Two overlapping photos reached the staging reconstruction service and returned sparse feature points. One wide pair gave 100 points under a particular focal assumption. Scale and tray identities were unresolved. That service uses a separate path from Roboflow and the inventory grid. [Reconstruction checkpoint](reports/reconstruct-integration-20261007/README.md) |

## Work in order

### 1. Establish what the saved photos can prove

Start with img-30 (accepted 78 against a face label of 80) and img-36 (the separator accepts 108 against 109). Review the originals at full resolution. For each visible rim, record the photo, stack identity within the view, whether the top and bottom are visible, and any duplicate, missing detection or ambiguous ownership. Map the same stack across views only where a shared corner or other visible boundary identifies it. Link any existing independent recount to its scan ID and unchanged block. Keep a face label, a visible segment and a full physical stack count as separate references. [Miss analysis](reports/miss-taxonomy-20261101/README.md) · [October ownership annotations](reports/experiment-stack-faces-20261015/README.md)

**Record the reviewed height or an explicit unknown for each position.** Keep all views, crops and re-encodes of a physical block in one split. Use the five November jobs as transfer checks, disclosing that the 3×3 failure has already been inspected. Reserve the two untouched images and fresh physical blocks for evaluation after the method is fixed.

### 2. Isolate detector errors from stack-assignment errors

Run the following offline comparisons on the same photos, keeping capture metadata, declared dimensions and release rules fixed. Preserve the original annotations and detections.

| Run | Change from baseline | Question answered |
|---|---|---|
| A | Saved V2 boxes and current counter | What does the user get today at each position? |
| B | Reviewer-corrected visible boxes and the same counter | How much error remains with missed, duplicated and oversized boxes corrected? |
| C | The same corrected boxes with reviewed stack ownership before gap filling | How much remaining error comes from grouping or cross-view placement? |
| D | Saved V2 boxes with the proposed automatic stack assignment | How much of the improvement is achievable on unseen inputs? |

For D, split a mixed column into candidate foreground and rear segments. Keep each segment’s source boxes. Match segments against stack boundaries and depth order in the side or corner photos. A visible rear segment supplies evidence about that stack but may expose only its top. Fill a missing layer only between observations assigned to the same stack. Reconcile repeated sightings at one `(x,y)`. If two placements still fit, retain the known cells and request the specific view that distinguishes the disputed ones. Equal heights on two faces alone cannot identify either face. Prototype this offline while the current withholding rule remains in force.

Advance D only if it improves per-position agreement on separate block groups, preserves supported neighbours in conflict cases, and introduces zero newly wrong released totals on the scored regression sets. Report any lost correct releases as well. If B gives a substantial gain and the missed or duplicate rims recur across blocks, trial one targeted Roboflow candidate on identical phone-prepared images with counting code fixed. If most of the gain comes from C, spend the next iteration on stack assignment. If even C fails, inspect footprint, camera orientation and shared-corner mapping. [Existing comparison script](reports/ownership-check-20261207/compare.mjs)

Reproduce the baseline from the repository root with Node, the installed Worker dependencies and Python with NumPy. The last command compares the existing separator with the baseline. Runs B, C and D above are proposed experiments.

```powershell
npm.cmd --prefix cloudflare-worker run build
node --test cloudflare-worker/test/stack_positions.test.mjs
node reports/nov20-field-replay-20261207/replay.mjs
node reports/ownership-check-20261207/compare.mjs
```

### 3. Verify the phone output and choose the next photo

Replay the 4 → 8 case, its swapped order, the 12/13 front conflict and the November 3×3. Include equal-height sides, missing stack ends, a real gap, duplicate views and a rear stack visible only at the top. Check the coordinate, displayed height, evidence status and total independently. Use a case with a correct sum at the wrong positions to catch a visually plausible failure.

When ADB is available, check the guided front, left and right capture on the phone, then the pre-upload size prompt, optional corner capture and final drawing. For an unresolved front/rear overlap, ask for a step sideways to expose their common boundary. For insufficient framing on RIGHT, ask for that face closer with the floor and tops visible. Record which request resolves the cell, the extra photos and elapsed time. A gallery replay can verify display and transport. Live heading checks require guided camera captures. [Mobile result tests](mobile/test/block_result_test.dart) · [Recorded phone smoke test](reports/staging-smoke-0.7.0-20261107/README.md)

### 4. Collect physical truth during routine load-out

First look for existing blind recount sheets that match the recovered jobs. At the next available load-out, use the existing protocol on **2–3 blocks being opened anyway**, including an unequal-height example if available. Photograph and scan each unchanged block before anyone moves trays. Mark the front and record the scan ID, orientation, footprint, build version and answer hash. Two counters, blind to the app and each other, record each stack by coordinate as it becomes accessible. Record physical layers, full trays, empty covers, partial trays and their actual eggs where egg inventory is required. Preserve both sheets and reconcile differences. Record wall access, hidden gaps or short stacks, and any partial stack outside the declared rectangle. [Validation records](benchmarks/validation-schema/) · [Farm protocol, §8](docs/PLAN_5_MULTI_PHOTO.md)

Use that first visit to audit the farm rule. Continue the position-keyed count during normal load-outs between visits. Freeze the chosen build and scoring rules before a separate blind pilot on fresh blocks. The earlier plan proposes about 15 fresh blocks for the pilot and 30 independently recounted **released** blocks with zero wrong for a later promotion decision. Treat those as proposed milestones. Even 0 wrong in 30 independent releases leaves a one-sided 95% upper error bound of about 9.5%. Report how many blocks were attempted to obtain those releases. [Physical validation](docs/PHYSICAL_VALIDATION.md) · [Pilot and release gates](docs/PLAN_5_MULTI_PHOTO.md)

**Publish a scorecard for each frozen build.** Include visible-rim misses and duplicates, stacks assigned to the wrong cell, exact per-position heights, whole layouts with every cell correct, wrong released totals by status, coverage (released / attempted), and operator minutes per block. Score physical tray totals and actual egg totals separately where each has a reference. List unscorable cells and withheld blocks. Pre-agree the minimum useful coverage, maximum operator time and acceptable estimate error before the blind pilot. A label of `exact` requires zero tray error on every scored release with that label.

## When Blender helps

**For counting, the next useful 3D object is the verified stack grid.** Flutter already renders it. Blender can later use the same coordinates to render a tray mesh per layer. A useful first Blender experiment would be a known 4-in-front, 8-at-back scene, rendered from front, side and corner cameras with per-stack IDs. That tests occlusion, swapped depth and ownership against known synthetic geometry. Run it locally first. A cloud batch becomes worthwhile if many camera positions, lighting conditions or tray colours are needed. AWS Deadline Cloud supports submitting a prepared Blender scene to a render queue. [AWS Blender guide](https://docs.aws.amazon.com/deadline-cloud/latest/userguide/blender.html)

**For a scaled visual replica of the exposed surfaces**, use an unchanged block and an overlapping sequence of phone stills taken while moving around the accessible faces. Keep a recognizable corner in adjacent shots, include a known measured dimension for scale, and reserve an independent length and camera view for checking the result. Recover camera poses and sparse points, estimate dense depth, fuse it into a mesh, then texture and inspect it in Blender. Compare projected stack boundaries and floor positions with the held-out photo and check the independent length against a tolerance set for the intended use. Repeating tray patterns and wall-facing surfaces limit coverage. Mark unseen surfaces as unknown or assumed. Many different interiors can produce identical exterior photos, even when the exterior mesh looks convincing. [Existing staging experiment](reports/reconstruct-integration-20261007/README.md) · [COLMAP reconstruction guide](https://colmap.github.io/tutorial.html)

**The first deliverable is the img-30 and img-36 per-stack comparison** for runs A–C with the changed measurements identified. That result determines whether to implement the automatic assignment prototype, test a detector candidate, or repair the grid mapping. It needs the existing photos and saved boxes, with no field visit or cloud render.
