# Can existing Roboflow boxes separate front and rear trays?

Offline comparison begun 7 December and completed 8 December 2026. The October separator improves the foreground height on the November 3×3 field scan. Using its output to release inventory totals also introduces wrong answers on known synthetic blocks. Keep the separator experimental and retain V2 for the next comparison.

## The same corner from two sides

![Saved detections around the same foreground stack in the two views](shared-corner.jpg)

**Front-photo caption correction, 8 December.** The user identifies three visible rear layers in the yellow region. Four yellow outlines show the raw V2 predictions. The bottom two box centres are 15.5 pixels apart, versus 41 pixels between the first two. On the four upper boxes alone, the Worker's layer-spacing counter returns three with zero gap fills. On the twelve foreground boxes alone it returns twelve. Counting the combined column gives sixteen because the counter also infers one layer across the depth boundary. Removing just the 41%-confidence box at y=839 still gives sixteen on the mixed column. The supplied three-layer reference applies to this visible region.

On scan e11ea3e8 the existing algorithm automatically identified the four upper front-view boxes. With those boxes excluded the Worker read the rightmost front stack as 12, previously 16. On the right-side photo the algorithm kept all 14 boxes on the leftmost stack. The Worker filled one gap and read 15.

The yellow and blue box assignments on the right were reviewed from the original photo. In a separate diagnostic replay, excluding just those three yellow boxes gives 11 detected foreground layers plus one inferred across a gap. The two corner readings then agree at 12. The images were matched by SHA-256 to the archived job. This agreement has no linked physical recount.

With the same operator-size assumption of 3×3 and the empty elevated reading omitted, the total is still withheld. The RIGHT stacks cover 34.3% of frame width, which fails the current framing check. After the visual correction, the two faces have identical height sequences in reverse order. The side-identity check says RIGHT could repeat the front, while the saved CORNER shows the left side. No eligible full-height reference is established. The [earlier field report](../nov20-field-replay-20261207/README.md) describes the separate missing-size issue.

## Automatic comparison

Both arms use the same local Worker 0.7.3 plus the uncommitted guard, dist SHA-256 prefix D65FB432. The candidate applies the existing October Python separator to each primary face and excludes only boxes in upper segments classified as `set_back_partial` before running the Worker. It neither uses labels nor removes a whole narrow stack merely because it appears far away. The same Worker computes all heights and applies all release checks. The diagnostic above with three visually selected right-view boxes is excluded from these comparisons.

| Set | Measured result |
|---|---|
| Five recovered November jobs | Same status and total on all five. One single-stack job released 10. On the 3×3, the front changed from 15/15/16 to 15/15/12. |
| 72 registry face records | 16 face readings or verdicts changed. A previously withheld img-36 (and its L-109 re-encode) became an accepted 108 against the handwritten front-face label of 109. These are two encodings of one scene. |
| 22 saved three-view replays | Both arms released 4/22, each the same substituted 99-row example. No status or released total changed. |
| 106 synthetic rule cases, noise-free | 21 releases before, 47 after. The 26 new releases comprise 24 correct and two wrong. On the front and side scale-0.65 fixtures, both wrong releases give 278 for 279. Inspecting the front fixture shows a removed segment with 13 background boxes and one real foreground box. This comparison measures these constructed cases only. |

Rerunning the existing October localization experiment reproduced 48/74 correctly grouped target polygons for the original grouping and 58/74 for the full separator on 20 photos from 13 block groups. Those polygons were used to develop the separator. Three polygons had no detector boxes. The independent field replay above tests transfer to subsequent captures.

## Next work between farm visits

Use the saved originals for a visible-layer review split by physical block. Start with missed ends and duplicate boxes on img-30, the accepted 108 on img-36 and its re-encode, and the known mixed-column examples. Keep the November captures as transfer checks. Record a layer's owning stack, its top and bottom boundary, covers where visible, and ambiguity. Use the front/right case pictured above as a reference for review. Carry ambiguous assignments forward as unresolved and measure both wrong releases and coverage. The next prototype should test whether both face boundaries can support a proposed ownership change, including cases where two real sides have the same stack heights.

In the registry, 24 labelled face photos have usable counts and span 19 block IDs. Eighteen match images in the historical detector pool. Only img-47 and img-49 are tagged untouched by both detector training and counter development. They give little evidence for promotion on deep blocks. A detector trial needs a block-separated comparison with fixed counting code and separate scoring of visible-layer errors. A future farm visit or load-out record can then validate hidden-stack assumptions and egg occupancy.

The app change offers the existing declaration form again before upload if the operator skipped it. The operator keeps the primary and optional photos. Saving an empty elevated reading, or choosing to skip the reading, keeps the photo and omits the tap annotation. Existing queued uploads retain their original request bodies. The Worker and its release thresholds were unchanged by this experiment.

## Reproduction

Build the Worker with `npm.cmd run build` in `cloudflare-worker`. With Python and NumPy available, run `node reports/ownership-check-20261207/compare.mjs` from the repository root. The output lists every changed face, trio and synthetic case, the five field results, and the separately marked single-case visual review. It uses saved detections and requires no external service. The field CORNER uses a fixture that reproduces the archived corner interpretation because its raw detections were not stored.
