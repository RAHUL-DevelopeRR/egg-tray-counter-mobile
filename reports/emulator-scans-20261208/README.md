# Five gallery scans of the test photo sets from an Android emulator, app 0.7.1+32 on staging (8 Dec 2026)

The user could not reach a block, so the plan's phone step was run as far as photos allow. The user's words:

> just install the android emulator ... install the latest build app, from redmi to emulator and from the given
> photos, scan and watch out for the logs

## What ran

**Emulator.**
- Android Emulator 37.3.10, image `system-images;android-34;google_apis;x86_64`, from Google's SDK repository.
- AVD `eggtest34` (Pixel 6 profile, 2 GB RAM requested, raised by the emulator to 2.5 GB), WHPX acceleration.
- To free memory, Chrome, Brave and Edge were closed at the user's request ("Close them for me").

**App.** 0.7.1+32, the APK pulled from the Redmi (`D:\dev\recovered-phone-20261208\base.apk`, SHA-256
`DACCABEE…564B`).
- Its Settings already point at **staging** (`egg-tray-counter-api-staging…`); production was never called.
- "Gallery scans (testing only)" was switched on.

**Device approval.**
- The app refuses to scan until its device is approved. The emulator registered as device `3F93-ECC9`
  (`3f93ecc9-d808-4b8c-bc55-5ba8f140276d`).
- With the user's OK ("New admin token, approve emulator"):
  - A new staging `ADMIN_TOKEN` was set with `wrangler secret put --env staging`. The previous one was lost with the
    old laptop.
  - That created staging version **`2eeb4307`** ("Secret Change"; the code is that of `43f1b17a`).
  - The device was then approved with `scripts/devices.py approve`.
- The token is stored only in `work/secrets/staging-admin-token`, which is git-ignored and readable by the user only.
  It was never printed.
- Staging still reports `auth_mode: observe`.

**Photos.**
- The five sets of `D:\dev\test-photos-20261204` were copied into the emulator. Exactly one photo at a time was
  placed in the emulator's own gallery for each pick, and the picker was checked to show exactly one photo.
- No personal gallery was involved: the emulator is a fresh device.

**Declared sizes.**
- Set 1: 4 × 3, from the 13 Oct field report [V].
- Set 2: 5 × 1; set 3: 4 × 1. Those sets are one row of stacks.
- Sets 4 and 5: skipped (size unknown), which the app allows with "no total for a block deeper than one row".

**Paid detector calls: 15** (5 scans × 3 photos), as approved ("5 scans = 15 calls"). No retry was seen in the app
log.

## Results [M] (staging 2eeb4307, Worker 0.7.3)

| Scan | Set | Declared | Result | Main reasons on the result screen |
|---|---|---|---|---|
| 1 | field 4×3 block, 9b4c783e | 4 × 3 | RETAKE NEEDED, no total | side faces not confirmed (gallery: no phone heading), so a 3-deep block's hidden stacks cannot be computed; no stacking-rule height (`no_rule_height`); front-left corner STRAIGHT 15 vs LEFT 16 ("faces differ by one layer") |
| 2 | L-100 (front-only trio) | 5 × 1 | RETAKE NEEDED, no total | LEFT and RIGHT "show the same 5 stacks with the same heights as STRAIGHT": the repeat-front refusal, as intended |
| 3 | L-80 (img-30's block) | 4 × 1 | RETAKE NEEDED, no total | side photos read as other faces (LEFT 4 deep, RIGHT 2 deep); several span/walk disagreements; STRAIGHT stack 4 = **19**, corner differs from RIGHT (3) |
| 4 | MUTAA 16 Sep near | skipped | RETAKE NEEDED, no total | depth differs (LEFT 2, RIGHT 6); "boxes found on only some layers" on several stacks; a stray group not counted |
| 5 | MUTAA 16 Sep far | skipped | RETAKE NEEDED, no total | depth differs (LEFT 4, RIGHT 3); missing boxes and span/walk disagreements; "top of this stack shows" on RIGHT |

Texts: `scanN.txt`. Screenshots: `scanN.png`. App log lines: `app-log.txt`, 23 lines, connection timings only. The
app logs no scan details. IPv6 connections were refused and IPv4 used.

**What this shows.**
- **The path works.** App 0.7.1 on staging runs the declaration screen, upload, server answer and result screen end
  to end from a fresh install.
- **Every refusal names a face or a reason.** Gallery photos never release a deep-block total, as designed.
- **Scan 3 confirms an offline reading.** STRAIGHT stack 4 = 19 on img-30's re-encode matches the offline run A for
  that stack (the frame-cut bottom box merged).

**What this does not show.**
- **No accuracy.** No total was released, and none of these sets has a physical count.
- **The live checks were not exercised.** Headings, the guided capture and the CORNER prompt need the camera path at
  a real block.
- **Not the local app source.** It is app 0.7.1, not the repository's app source (0.7.0+31 plus the 7–8 Dec edits).

## State left behind

**On staging.**
- Version `2eeb4307` is live: secret change only.
- One more approved device: `3F93-ECC9`, the emulator.
- Five scan jobs and their photos are stored under the usual staging prefixes.

**On this laptop.**
- The emulator AVD is in `D:\dev\android-avd`, and the SDK packages are in `D:\dev\android-sdk`.
- The photos stay inside the emulator.
