# Sanket

Sanket is a self-personalizing, browser-based head pointer delivered as a Progressive Web App (PWA).

## Local Development

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm test
npm run build
```

## How to Calibrate

1. On the Home screen, enter a participant code (for example, `P01`).
2. Tap **Calibrate**, then tap **Start**.
3. Follow the red dot across the 9 positions with your head, moving only as far as is comfortable.
4. Hold your head still for the 3-second countdown.
5. Review the numbers and tap **Save and use** to apply them to the pointer.

### What the numbers mean

- **Center**: Your neutral head position (yaw and pitch) that maps to the middle of the screen.
- **Range**: How far your head moves comfortably to reach the edges of the screen.
- **Jitter**: How steady your head is while holding still (lower means steadier).
- **Smoothing (alpha)** and **Dead zone**: Make the pointer calmer and ignore tiny tremors when the head is shaky.
- **Dwell time**: How long you hold the pointer still on a button before a click fires.

## Pointer, Tracker Controls, Dwell, Lighting & PWA

- **Mouse-style arrow pointer**: The pointer is a white arrow with a black outline so it stays visible on both dark and light backgrounds. Its top-left tip is the exact click point.
- **Details menu**: Status, read-only camera name, live head/pointer numbers, build hash, dwell diagnostics, and gesture progress live inside an expandable **Details** menu. It starts collapsed on phones (tap **Details** to open and close it) and open on laptops, and remembers your choice.
- **Home Settings card**: The **Camera** picker, **Dwell click: on/off**, and **Mouth click: on/off** all live in one **Settings** card on the **Home** page. **Dwell click** is **on by default**, **Mouth click** is **off by default**, and your chosen **Camera** is remembered across reloads.
- **Re-centring the pointer**: **Blink 3 times** deliberately within about 3 seconds to re-centre the arrow hands-free (`"Pointer re-centred"` appears for 2 seconds). Use **Gesture re-centre: on/off** to enable or disable it, or tap the **Center pointer** button as a backup.
- **Dwell clicks**: Use **Dwell click: on/off** in the Home page **Settings** card (on by default). Dwell selection works on the **Home** page, **Tracker** screen, and **Communication board** (plus head tapping blocks). Hold the arrow tip still over a button for your configured dwell time (`700–1500 ms` from calibration, or `1000 ms` default). A circular progress ring fills around the arrow body and clicks the button when full. Moving away resets the ring, and moving at least `60 px` away re-arms the next click.
- **Lighting-aware mode**: Brightness is sampled about once per second. If mean luma drops below `70`, a low-light warning appears. Turning **Lighting mode: on** lowers `alpha` by `0.1` (floored at `0.08`) in dim light for steadier pointing without changing your saved calibration.
- **Installing on Android and iOS**:
  - **Android Chrome**: Tap **Install Sanket** on the Home screen when prompted.
  - **iOS Safari**: Follow the Home screen note: tap **Share**, then **Add to Home Screen**. (iOS does not fire `beforeinstallprompt` and may display standalone apps slightly differently.)
- **Offline use**: After one online visit, the app shell loads offline via the service worker. MediaPipe WASM and face model files are also cached on first load (`mediapipe-assets`), though starting the camera offline can still fail if those remote model files were not cached during an earlier online visit.

## Study (Phase 4)

- **Study design**: Each participant completes two sessions under the same code (for example `P01`): one on laptop and one on phone. Odd participant codes run `laptop` then `phone`, and `default` before `personalized`; even codes run the opposite order. Normal-light blocks use `medium` difficulty (`18` selections = 2 rounds of 9 targets). On laptop, the researcher can optionally switch on dim-light blocks (`lighting mode off` vs `on`) and a `mouse` baseline block.
- **Running a participant**:
  1. Tap **Study** on the Home screen and enter a participant code (re-entering an existing code resumes their saved progress).
  2. Complete the **Consent** sheet (asked once per participant code) and confirm the **Device Check** orientation.
  3. Complete each tapping block in order. Personalized blocks prompt for **Calibrate first** if no calibration is saved for that participant and device. Leaving mid-block discards that incomplete block so it restarts cleanly on resume.
  4. Complete the 10-item **SUS** questionnaire at the end of the session.
- **Exporting data**: Tap **Results** on the Home screen, choose a participant code or **All participants**, inspect the block metrics and SUS scores, and use **Download trials CSV**, **Download blocks CSV**, or **Download SUS CSV**. Use **Clear this participant's data** (with confirmation) to remove one participant's study records.

## Quick demo

1. Tap **Quick demo** on the Home screen and tap **Start**.
2. Move the arrow tip to each of the 9 highlighted targets (one round at medium difficulty) and hold still to select with dwell, or click/tap if using mouse mode.
3. At the end, view the plain-language summary:
   - **Hits**: How many of the 9 targets your selections landed inside.
   - **Error rate**: Percentage of selections that missed the target.
   - **Mean movement time**: Average time (in ms) from the start or previous selection to each target selection.
   - Demo results stay in memory only and are never written to study storage.

## Communication board

- Tap **Communication board** on the Home screen to open a 6-tile grid (**Yes**, **No**, **Water**, **Help**, **Thank you**, **Stop**).
- Select any tile by holding the head pointer steady for the dwell time (or by clicking/tapping in mouse or touch mode).
- Selected words appear in a large banner at the top (tap **Clear** to reset it) and are spoken aloud via the browser's `window.speechSynthesis` API. Speech quality and accent depend on the voices installed on the device.

## Mouse mode

- If no camera is available, camera permission is denied, or you want a deterministic demo backup, tap **Use mouse instead** (on the Home screen, Quick demo, Communication board, or camera error banner) or press the **`M`** key on any screen outside text inputs and active tapping blocks.
- When mouse mode is active, a **"Simulated input (mouse)"** badge stays visible at the top of the screen, dwell is turned off, and selections happen on click or tap.

## Mouth click

- **Mouth click** is an optional click method that is **off by default**. To turn it on, tap **Mouth click: off** in the **Settings** card on the **Home** page so it reads **Mouth click: on** (stored in `localStorage` under `sanket.mouthClickEnabled`). Mouth click works on the **Home** page, **Tracker** screen, **Communication board**, and head tapping blocks.
- **How to click**: Briefly open your mouth and close it (`150–800 ms`) while pointing the arrow tip over a button or target. Holding your mouth open longer than `800 ms` cancels the open without clicking.
- **Limitations**: Mouth click is disabled in mouse mode and on setup/calibration/consent/SUS screens. Talking or yawning can still trigger accidental clicks if your mouth opens and closes within the `150–800 ms` window.

## Known limits

- No participants with motor impairments were tested; the results do not validate clinical or accessibility efficacy.
- Head tracking quality depends on the device's camera, hardware performance, and room lighting.
- The communication board uses the device's built-in speech voices, which vary by device and browser.
- Study data stays in the browser's `localStorage`; export your CSV files before clearing browser data.
- The Quick demo and Communication board do not save data.

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Keep the default Vite settings:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Deploy and open the generated `https://...vercel.app` link on your laptop and phone.

> **Note:** Camera access (`getUserMedia`) fails on plain `http://` and on any link that is not HTTPS (except `localhost` during local development). Always test phones using the Vercel HTTPS link.
