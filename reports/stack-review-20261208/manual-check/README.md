# Independent check of the 8 Dec stack review (built 8 Dec 2026)

> **Never give this folder to a counter.** It names the handwritten totals and every earlier count. Send the counter
> the single file `index.html` and nothing else.

The [8 Dec review](../README.md) rests on per-stack counts read from two photos by AI agents [V]. This folder checks
those counts in two ways.

## 1. Earlier counts of the same photos (run on 8 Dec)

`compare_manual.mjs` sets the review beside every earlier count of the same stacks. All were made before 8 Dec, by
other runs and methods. The 8 Dec reviewers did not open them (checked in their logs). They are AI visual counts [V]
too: none is a human or physical count. Result (`prior-comparison.txt`):

| Earlier count | Equal to the review | Where it differs |
|---|---|---|
| 31 Oct consensus, three AI counters per stack (rim, pitch, grid) | 11 of 11 | none |
| 1 Nov counter 2, pitch + parity (Opus 5.5) | 7 of 7 | none; its S11 "about 13", an estimate, against 14 |
| 1 Nov counter 1, rims + parity (Fable 5.1) | 4 of 12 | one lower on img-30 S6 and on img-36 S3, S4, S5, S6, S7, S8, S9 |

**The disputed stacks are the ones the conclusions rest on.**
- img-30 S6, the frame-cut bottom: is the counter's 19 wrong?
- img-36 S7: is A's 18 a detector miss?
- img-36 S4 to S9: is the separator's accepted 108 wrong?

Counter 1's img-36 total equals the handwritten label 109 [U]. The review also reaches 109 on the front row if S9's
green tray is left out. **The label cannot decide between them.** Two AI families disagree by one tray on exactly these
stacks; a person's count is needed.

## 2. A blind human tally (built and tested; needs one or two people)

`index.html` is one self-contained file (about 880 KB). Open it in a browser on a laptop or a phone.
- It shows the two photos with the handwritten numbers painted grey, one stack at a time, zoomable.
- The counter types their name and clicks once on every tray of the named stack, any colour.
- They also give the egg count across the top and bottom trays of the main colour (5 or 6). The trays are
  cross-stacked, so this fixes whether the count is odd or even: a check on the clicks.
- The page holds no count of any kind: no AI reading, no label, no box count.
- Each name keeps its own saved work. A second person in the same browser starts empty under their own name.

Steps:
1. Send `index.html` to one person, or better two, counting separately. Each counts all 13 stacks (about 10 to 15
   minutes) and presses **Export**.
2. Put each exported `manual-<name>-<date>.json` in `manual-check/results/`.
3. From the repository root, run `node reports/stack-review-20261208/manual-check/compare_manual.mjs`.

What the script does:
- **Which exports count.**
  - It keeps one export per counter, the latest.
  - It rejects two names with the same session or identical clicks.
  - It leaves out counts marked "not sure" and counts whose clicks and row parity disagree, and lists each one it
    leaves out.
- **The reference per stack.** The main-kind count where all usable counters agree. A tray of another kind on top
  (S9's green tray) is a separate question and cannot split an agreement on the main trays.
- **The verdict.** It scores the review and runs A, A+sep, B and C against that reference, then labels each claim of
  the report:

  | Label | Meaning |
  |---|---|
  | HOLDS / FAILS | two or more counters agree |
  | SUPPORTED / CONTRADICTED (one counter) | only one counter |
  | UNDECIDED | no reference for a stack the claim needs |

A human count of a photo is still a visual count [V-human], not a physical count of the block. It is independent of
every AI reading here and is the strongest check the saved photos allow. Physical truth needs the load-out count of
Plan 5 §8.1.

## Tests run on 8 Dec

- **An independent agent ran the page in headless Chrome** at two screen sizes.
  - Correct: click-to-pixel mapping at every zoom and scroll, reload restore, overview box, and 6× canvases.
  - It found twelve defects, all fixed in this version:
    - saved state shared between counters;
    - the green-tray parity rule;
    - re-exports counted as second counters;
    - empty counts accepted;
    - an off-screen form on laptops;
    - undo and hit-test errors;
    - a one-pixel sliver of the label;
    - wording that hinted at answers;
    - plus the claim and figure fixes above.
  - The fixed page has not been opened in a browser again.
- **`selftest/` holds made-up tallies only** (`SELFTEST-X`, its later re-export, and `SELFTEST-Y`, one lower on four
  stacks and without the green tray). Run with
  `--results reports/stack-review-20261208/manual-check/selftest`. Checked:
  - agreement and disputes;
  - replacing a re-export;
  - S9 agreeing on the main kind;
  - rejecting one session under two names.

## Files

| File | What it is |
|---|---|
| `build.py` | builds `index.html` and `photos/` from `template.html`, the masked review photos and hand-written neutral descriptions |
| `index.html` | the tally page (generated) |
| `photos/` | the exact photos inside the page (label mask padded by 8 px); exports are checked against them |
| `compare_manual.mjs` | the comparison (`--results <dir>` to read another folder) |
| `prior-comparison.txt` | part 1's output |
| `selftest/` | **made-up** tallies for testing the script; never results |
| `results/` | real exports go here |
