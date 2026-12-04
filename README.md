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
- **Details menu**: Status, camera picker, live head/pointer numbers, and gesture progress live inside an expandable **Details** menu. It starts collapsed on phones (tap **Details** to open and close it) and open on laptops, and remembers your choice.
- **Re-centring the pointer**: Make a deliberate **left → right → up → down** head gesture within about 3 seconds to re-centre the arrow hands-free (`"Pointer re-centred"` appears for 2 seconds). Use **Gesture re-centre: on/off** to enable or disable it, or tap the **Center pointer** button as a backup.
- **Dwell clicks**: On the Tracker screen, use **Dwell click: on/off** to enable or disable hands-free clicking (on by default). Hold the arrow tip still over a button for your configured dwell time (`700–1500 ms` from calibration, or `1000 ms` default). A circular progress ring fills around the arrow body and clicks the button when full. Moving away resets the ring, and moving at least `60 px` away re-arms the next click.
- **Lighting-aware mode**: Brightness is sampled about once per second. If mean luma drops below `70`, a low-light warning appears. Turning **Lighting mode: on** lowers `alpha` by `0.1` (floored at `0.08`) in dim light for steadier pointing without changing your saved calibration.
- **Installing on Android and iOS**:
  - **Android Chrome**: Tap **Install Sanket** on the Home screen when prompted.
  - **iOS Safari**: Follow the Home screen note: tap **Share**, then **Add to Home Screen**. (iOS does not fire `beforeinstallprompt` and may display standalone apps slightly differently.)
- **Offline use**: After one online visit, the app shell loads offline via the service worker. MediaPipe WASM and face model files are also cached on first load (`mediapipe-assets`), though starting the camera offline can still fail if those remote model files were not cached during an earlier online visit.

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Keep the default Vite settings:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Deploy and open the generated `https://...vercel.app` link on your laptop and phone.

> **Note:** Camera access (`getUserMedia`) fails on plain `http://` and on any link that is not HTTPS (except `localhost` during local development). Always test phones using the Vercel HTTPS link.
