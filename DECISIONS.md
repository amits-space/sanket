# Design Decisions & Assumptions

## 1. One shared camera stream across screens
`App.jsx` owns the single `<video>` element and `createPointerStream` instance, and switches between `"home"`, `"tracker"`, and `"calibrate"` using state while keeping `<video>` mounted. Screens receive frames via `registerSampleListener`.
- **Why:** Stopping and restarting `getUserMedia` and reloading the MediaPipe `FaceLandmarker` on every screen switch causes multi-second delays and extra permission prompts on mobile browsers.
- **Visually hidden video (instead of `display: none`):** When not on `"tracker"`, `<video>` uses `position: fixed; top: 0; left: 0; width: 1px; height: 1px; opacity: 0; pointer-events: none` rather than `display: none`, because mobile browsers can pause video playback and stop frame decoding on elements with `display: none`.

## 2. Default `centerPitch = -0.35`
`DEFAULT_SETTINGS.centerPitch` is `-0.35` instead of `0`.
- **Why:** `headPose.js` measures `pitch` from the nose tip (`1`) relative to the midpoint of the outer eye corners (`33`, `263`). Anatomically, the nose tip sits below the eye line even when looking straight ahead, giving a neutral `pitch` around `-0.35`. Setting `centerPitch` to `0` caused the uncalibrated pointer to sit at the bottom edge of the screen.

## 3. Calibration formulas (`src/settings/calibrate.js`)
- **`centerYaw`, `centerPitch` = median of Step A**: Median is resistant to brief head-turn outliers during the 9-dot task.
- **`rangeYaw`, `rangePitch` = max(0.05, (P95 - P5) / 2)**: Using the 5th-to-95th percentile spread ignores extreme spikes while capturing comfortable reach, and clamping to at least `0.05` prevents division-by-zero or overly twitchy gain when a user barely moves.
- **`jitter` = average of population SD of Step B yaw and pitch**: Measures resting tremor/instability during the 3-second hold.
- **`alpha = clamp(0.4 - 2 * jitter, 0.08, 0.4)`**: Higher jitter lowers `alpha` (more smoothing) so shaky heads get a calmer pointer.
- **`deadZone = clamp(jitter * 20, 1, 8)`**: Higher jitter increases the pixel dead zone to suppress small involuntary movements.
- **`dwellMs = clamp(1000 + 1500 * jitter, 700, 1500)`**: Higher jitter gives a slightly longer dwell window so accidental selections are less likely.

## 4. Minimum sample counts (30 for Step A, 10 for Step B)
`computeCalibration` requires at least 30 usable samples in Step A and 10 in Step B.
- **Why:** This is a practical design choice (not from a paper) to ensure enough data at ~15–30 FPS while failing fast with a clear message if the face was not visible.

## 5. 9-dot timing (2.5 s per dot, capture 1.0 s to 2.5 s)
Each dot is shown for `2500 ms`, and only samples between `1000 ms` and `2500 ms` are kept for Step A.
- **Why:** The first `1000 ms` gives the user time to move their head to the new dot before recording begins, so transition lag does not distort the range estimate.

## 6. Device detection rule
`detectDevice` returns `"phone"` when `window.matchMedia("(pointer: coarse)").matches` is true, and `"laptop"` otherwise.
- **Why:** Coarse pointer detection is simple, synchronous, and works without user-agent sniffing.

## Assumptions
- **Navigating after calibration:** Clicking **Save and use** applies the settings and switches to the `tracker` screen so the user can immediately test the calibrated pointer.
- **Center pointer button:** Clicking **Center pointer** updates only `centerYaw` and `centerPitch` in active memory for the current session and does not overwrite saved `localStorage` calibration.
- **Participant code fallback:** Empty or whitespace participant codes normalize to `"P00"`.
- **Brightness sampling interval:** Brightness is sampled once every `1000 ms` on a 64×48 canvas to avoid per-frame canvas readback overhead.
