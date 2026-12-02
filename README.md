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
- **Dwell time**: How long you will rest the pointer on a target before a click fires (used in Phase 3).

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Keep the default Vite settings:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Deploy and open the generated `https://...vercel.app` link on your laptop and phone.

> **Note:** Camera access (`getUserMedia`) fails on plain `http://` and on any link that is not HTTPS (except `localhost` during local development). Always test phones using the Vercel HTTPS link.
