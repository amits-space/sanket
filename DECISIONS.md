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

## 7. Arrow pointer, tip hotspot, and ring offset (Phase 3)
- **Mouse-style arrow (`Pointer.jsx`):** Replaced the centered red dot with a 24×32 white SVG arrow with a 1.5 px black outline, positioned with `transform: none` so its top-left `(0, 0)` tip is the exact `(x, y)` click and dwell hotspot.
- **Dwell ring offset (`DWELL_RING_OFFSET = { x: 12, y: 16 }`):** Centered the 48 px `DwellRing` `12 px` right and `16 px` down from the arrow tip so the ring frames the arrow body without hiding the tip or target underneath.

## 8. Dwell selection rules
- **Radius `40 px` and re-arm distance `60 px`:** `40 px` tolerates normal head jitter while resting on a button; `60 px` requires a deliberate move away from the last click point before another dwell can start so buttons are not double-clicked.
- **Clickable targets only:** Dwell calls `document.elementFromPoint(x, y)` and clicks only the nearest `button`, `[role="button"]`, or `[data-dwell]` element so resting on empty background does nothing.
- **Tracker-only dwell & ~10 Hz React updates:** Dwell runs only on the `"tracker"` screen (resetting on `"home"` and `"calibrate"` so users do not accidentally trigger calibration/navigation before ready). Ring position updates directly via ref every frame, while React `progress` state updates at most ~10 times per second to keep frame rate smooth.
- **Saved toggle default:** `sanket.dwellEnabled` defaults to `"true"` (on).

## 9. Lighting-aware mode
- **Threshold `70`, `0.1` `alpha` reduction, floor `0.08`:** Reuses `DIM_LIGHT_THRESHOLD = 70` from `lighting.js`. When lighting mode is `"on"` and condition is `"dim"`, `adjustSettingsForLighting` returns a copy with `alpha = Math.max(0.08, alpha - 0.1)`, leaving saved calibration untouched (`baseSettings` kept separate).
- **Saved toggle default:** `sanket.lightingMode` defaults to `"off"` so baseline tracking is unchanged unless enabled.

## 10. PWA configuration (`vite-plugin-pwa`)
- **Plugin version `2.0.0`:** Checked `npm view vite-plugin-pwa peerDependencies`; `2.0.0` is the newest release supporting Vite `6.x` (`^3.1.0 || ^4.0.0 || ^5.0.0 || ^6.0.0 ...`).
- **Service worker disabled in development (`devOptions: { enabled: false }`):** Prevents stale cached modules from interfering with Vite HMR while developing.
- **Silent next-visit refresh:** `registerSW` uses `onNeedRefresh` with `updateSW(false)` so updates apply cleanly on the next visit without interrupting an active tracking session with pop-ups.

## 11. Expandable Details menu and responsive layout (Phase 3.5)
- **Details menu default state (`sanket.detailsOpen`):** Closed by default on phones (`false`) to preserve small-screen space for controls, and open by default on laptops (`true`). The user's last toggle choice is persisted in `localStorage`.
- **UI and pointer scales (`src/settings/deviceProfile.js`):** `PHONE_UI_SCALE = 1.15`, `PHONE_POINTER_SCALE = 1.25`, `LAPTOP_UI_SCALE = 1`, `LAPTOP_POINTER_SCALE = 1`, and `NARROW_WIDTH_PX = 700` (controls switch to a 2-column grid below `700 px`). These are design choices to tune on a real device, not measured values.
- **Phone preview and menu spacing:** On phones, `.camera-preview` shrinks to `120 × 90 px` in the bottom-right corner and `.details-menu` reserves `132 px` on the right so they sit side by side without overlap.

## 12. Device-specific default head ranges
- **`DEVICE_DEFAULT_RANGE` (`src/settings/defaults.js`):** Laptop keeps `{ rangeYaw: 0.3, rangePitch: 0.3 }`; phone uses `{ rangeYaw: 0.2, rangePitch: 0.2 }` because phones are held closer with a smaller screen. These are starting guesses to tune on a real device; saved calibration always overrides them.

## 13. Triple-blink gesture to re-centre (`src/tracking/eyeBlink.js`, `src/tracking/centerGesture.js`)
- **Why switched from head turns:** Turning `LEFT → RIGHT → UP → DOWN` moves the head out of neutral right when the user wants to centre the pointer, whereas blinking 3 times lets the user keep their head still at the desired neutral pose.
- **Eye Aspect Ratio (EAR) from existing landmarks:** Computes average vertical/horizontal eyelid ratio using MediaPipe landmarks `(33, 133, 159, 145)` and `(362, 263, 386, 374)`, exposed as `ear` on each tracker sample (`null` when no face is detected).
- **Thresholds and timing:** `closeThreshold = 0.2`, `openThreshold = 0.23` (hysteresis to avoid double-counting), `requiredBlinks = 3` within `windowMs = 3000 ms`, `maxBlinkMs = 800 ms` (ignores long eye closures), and `cooldownMs = 2000 ms`. All of these parameters are design choices to tune on a real device.
- **Paused while dwell is filling:** While the dwell ring is filling (`progress > 0`), the blink counter is reset/paused so natural blinking while dwelling on a button does not re-centre mid-click.
- **Session-only center & toggle default:** Recognising the triple blink (or clicking **Center pointer**) updates only `centerYaw` and `centerPitch` in memory for the current session and never overwrites saved calibration. `sanket.gestureEnabled` defaults to `"true"` (on).

## 14. Tapping targets and ISO 9241-9 metrics (Phase 4)
- **Difficulty fractions (`src/metrics/targets.js`):** `easy` (`D = 0.6, W = 0.12`), `medium` (`D = 0.6, W = 0.06`), and `hard` (`D = 0.6, W = 0.03`) as fractions of `min(width, height)` — marked as a **design choice, to tune on a real device**. Note: on phones, `hard` targets may be small in pixels, so tappability should be checked on a real phone.
- **Target order & trial 0 axis:** 9 circular targets are spaced by `40°` clockwise starting at `-90°` (top) and traversed serially (`0..8`, 2 rounds = 18 trials). Trial `0` uses an axis from the screen centre to target `0`; subsequent trials use the axis from the previous target centre to the current target centre.
- **ISO 9241-9 formulas (`src/metrics/fitts.js`):** Uses `ID = log2(D / W + 1)`, `We = 4.133 * SD(endpointDeviation)` (population SD), `IDe = log2(D / We + 1)`, `TP = mean(IDe) / mean(MT_seconds)`, and `errorRate = misses / n`, returning `null` (`"n/a"` on screen) when `We === 0`. **Note for write-up:** Confirm these exact formulas against Soukoreff & MacKenzie (2004) and the two Fitts' law papers (Pino et al., 2026; Dastgheib & Pourmahdian, 2026) before writing the report.
- **Endpoint deviation definition:** `endpointDeviation` is the signed projection of `(click - targetCentre)` onto the movement axis (not perpendicular distance); `endpointOffset` (perpendicular component) is recorded separately for analysis.
- **Limitation — MT includes dwell time:** For head trials, `MT = endTime - startTime` includes `dwellMs`. `dwellMs` is logged on every trial (`null` for mouse/touch) so the write-up can report `MT` both with and without dwell time.
- **Limitation — dwell radius vs. small target width:** The dwell radius (`40 px`) is larger than the `hard` target width on some screens, so endpoint spread includes dwell-jitter noise.

## 15. Study flow, logging, and resume rules
- **Study design (`src/study/studyPlan.js`):** Two sessions (laptop and phone) per participant code. Odd participant numbers run `laptop` first, `default` condition first, and dim-light `off` before `on`; even numbers reverse each order. Normal-light blocks use `medium` difficulty. Dim-light blocks (`personalized` condition) and the optional `mouse` baseline (`default` condition) run in the laptop session only. Non-`P<n>` participant codes fall back to `0` (`participantNumberFrom`).
- **Lighting warning hidden during tapping:** `LightingWarning` is hidden during tapping blocks so on-screen banners do not distract participants or alter behaviour, while `lightingCondition` continues to be logged on every trial.
- **Partial block discard on resume:** Trials for a block are committed to `localStorage` only once all 18 selections finish; leaving mid-block discards the partial block and restarts that block cleanly when resumed.
- **Participant reset scope:** Clearing a participant on `Results.jsx` removes their trials, study state, consent, and SUS scores, and leaves saved calibration settings intact unless the separate calibration checkbox is ticked.

## Dwell ring fix
- **Root cause:** The tapping effect in `src/screens/Tapping.jsx` previously depended on values recreated every render (`baseSettings` and `recordSelection`), so each 100 ms ring progress re-render tore down the listener and created a new dwell detector at `0`. Storing those values in `latestRef` and narrowing dependencies to `[stage, block.lightingMode, block.pointerMethod]` (plus `[]` on the unmount cleanup effect) keeps the dwell detector alive for the full block.
- **Grace period (`graceMs = 300 ms`):** Brief excursions outside the `40 px` dwell radius shorter than `300 ms` preserve `lastProgress` and the existing anchor instead of resetting immediately — a design choice to tune on a real device.
- **No click outside radius:** While the pointer is outside the dwell radius during the grace period, `createDwellDetector` never fires a click, even if `dwellMs` has elapsed.

## 16. Phone dwell radius, diagnostics, and Phase 5 demo choices
- **Screen-relative dwell radius & phone grace (`src/settings/deviceProfile.js`):** Laptop keeps `40 px` radius and `300 ms` grace; phone uses `max(40, 0.08 * min(viewportWidth, viewportHeight))` and `500 ms` grace (`DWELL_CONFIG`) because handheld phones shake more and have a smaller default range (`0.2`). Marked as a **design choice, to tune on a real device**.
- **Arrow tip hit testing:** Tapping and Demo selection pass the arrow tip `(x, y)` (from `dwellResult.x, dwellResult.y` or click event coordinates) directly to `evaluateSelection`, not the centre of the arrow SVG.
- **Build hash (`__APP_VERSION__`):** `vite.config.js` injects the short git commit hash via `git rev-parse --short HEAD` (falling back to `"unknown"`) and shows it in `DetailsMenu` so real-device testers can verify which build is cached on a phone — **design choice**.
- **Quick demo (`src/screens/Demo.jsx`):** Runs one round of 9 targets at `medium` difficulty without writing to `localStorage` study keys (`sanket.trials.v1`, `sanket.studyState.v1`, `sanket.consent.v1`, `sanket.sus.v1`) so live demos never pollute participant data — **design choice**.
- **Communication board & global dwell (`src/screens/Board.jsx`, `src/App.jsx`):** Uses `App.jsx`'s global dwell detector (shared with `Tracker`, never enabled on `Tapping`, `Demo`, `Calibrate`, or `Study` to prevent double-counting) and `2 × 3` (phone portrait) / `3 × 2` (laptop and landscape) grids — **design choice**.
- **Speech language (`Board.jsx`):** Uses `en-IN` if an `en-IN` voice is returned by `speechSynthesis.getVoices()`, otherwise falls back to the device default voice and displays the selected word in the top banner — **design choice**.
- **Mouse-mode fallback (`src/tracking/mouseSource.js`):** Session-only React state toggled by `"Use mouse instead"` or pressing `M` (ignored inside inputs/tapping blocks), showing an always-visible `"Simulated input (mouse)"` badge and disabling dwell so clicks/taps work immediately — **design choice**.
- **Checks requiring a real device:** All manual checklists in `docs/phone-test-checklist.md` (phone portrait/landscape layout, handheld phone dwell ring filling during tapping, speech voices on Android/iOS, PWA install & offline reload, `M` key & mouse fallback with blocked camera, and verifying the `Build` hash matches the deployed commit) must be executed by the builder on real laptop and phone hardware.

## 17. Optional mouth-open click (`src/tracking/mouthOpen.js`, `src/tracking/mouthClick.js`)
- **Landmarks (`13, 14, 61, 291`):** Uses MediaPipe Face Landmarker inner lip points (`13`, `14`) and mouth corners (`61`, `291`) to compute `vertical / horizontal` (`mouthOpenRatio`). Marked to verify on a real device across different camera angles.
- **Thresholds and timing (`src/tracking/mouthClick.js`):** `openThreshold = 0.35`, `closeThreshold = 0.25`, `minOpenMs = 150 ms`, `maxOpenMs = 800 ms`, `cooldownMs = 1000 ms` — each is a **design choice, to tune on a real device**.
- **Hysteresis (`> 0.35` to open, `< 0.25` to close):** Prevents small ratio flicker near a single cutoff from counting as multiple opens. Requiring `150–800 ms` avoids micro-twitches and long yawns/talking.
- **Shared click path and dwell re-arming:** On Tracker and Board, mouth click calls `triggerDwellClick(x, y)` and `dwellDetector.markClickAt({ x, y })` so dwell must move `rearmDistance` (`60 px`) before firing again.
- **300 ms deduplication in Tapping (`shouldAcceptSelection`):** If a mouth click and a dwell click occur within `300 ms` of each other during a tapping block, only the first selection is recorded (`DESIGN CHOICE, to tune on a real device`).
- **Trial record format preserved:** The study trial record already uses `pointerMethod: "head"` and does not have a separate sub-method field, so no new field was added for mouth-selected trials.
- **Scope restrictions:** Mouth click defaults to off (`sanket.mouthClickEnabled`), is disabled whenever mouse mode (`M`) is active, and does not run on Calibration, Study setup, Consent, or SUS screens.

## 18. Home page Settings card and single source of truth (`src/settings/homeSettings.js`)
- **One place for the three controls:** Camera selector, **Dwell click: on/off**, and **Mouth click: on/off** all live in the **Settings** card on the Home page, backed by a single state source in `App.jsx`. `DetailsMenu` now shows only status, read-only camera name, live numbers, build hash, and dwell diagnostics.
- **Storage keys and defaults:** `DWELL_KEY = "sanket.dwellEnabled"` (default `true`), `MOUTH_KEY = "sanket.mouthClickEnabled"` (default `false`), and `CAMERA_KEY = "sanket.cameraDeviceId"` (default `""`).
- **Camera fallback rule (`pickCameraId`):** On `onCameraReady`, if a saved `deviceId` is still present in the video input list, switch to it once; if the saved camera is missing, fall back to the first available video camera.
- **Dwell and mouth click on Home:** Both global detectors run on `"home"`, `"tracker"`, and `"board"` (and never in mouse mode or on `tapping`, `calibrate`, `study`, `consent`, `sus`, or `results`), and `App.jsx` resets detectors on every `screen` change so a dwell click never carries progress into the next screen.

## 19. Visual design
- **Pre-redesign audit:** `src/index.css` used hard-coded hex colors (`#0e1116`, `#111827`, `#222a38`, `#f5f7fa`, `#0d6efd`, etc.), ad-hoc `px` spacing/radii, and repeated card/button rules. Inline styles were limited to dynamic coordinates (`DwellRing.jsx` `left`/`top`/`display`, `Target.jsx` position/size, `Calibrate.jsx` calibration dot position), SVG presentation (`Pointer.jsx` `display`/`overflow`), and one static spacer (`style={{ marginTop: "16px" }}` on the hold stage in `Calibrate.jsx`, replaced by `.hold-actions` in CSS).
- **Design tokens (`src/index.css` `:root`):**
  - Palette: `--bg: #0b0f14`, `--surface: #151b23`, `--surface-2: #1c2430`, `--border: #263041`, `--text: #e6edf3`, `--text-muted: #9aa7b4`, `--accent: #38bdf8`, `--accent-ink: #04111a`, `--success: #34d399`, `--warning: #fbbf24`, `--danger: #f87171`.
  - Spacing & radii: `--space-1` (`4px`), `--space-2` (`8px`), `--space-3` (`12px`), `--space-4` (`16px`), `--space-5` (`24px`), `--space-6` (`32px`); `--radius-sm` (`8px`), `--radius-md` (`12px`), `--radius-lg` (`16px`).
  - Type scale & font stack: `--text-small` (`14px`, captions only), `--text-body` (`16px`), `--text-large` (`20px`), `--text-heading` (`28px`), `--text-display` (`36px`), using the system font stack `system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif` with zero remote font requests so the PWA stays 100% functional offline. Preserved `--ui-scale` and `--pointer-scale` multipliers.
- **WCAG 2.1 contrast ratios (all >= 4.5:1):**
  - `--text` (`#e6edf3`) on `--bg` (`#0b0f14`): `16.27:1`
  - `--text` (`#e6edf3`) on `--surface` (`#151b23`): `14.65:1`
  - `--text` (`#e6edf3`) on `--surface-2` (`#1c2430`): `13.22:1`
  - `--text-muted` (`#9aa7b4`) on `--bg` (`#0b0f14`): `7.83:1`
  - `--text-muted` (`#9aa7b4`) on `--surface` (`#151b23`): `7.06:1`
  - `--text-muted` (`#9aa7b4`) on `--surface-2` (`#1c2430`): `6.37:1`
  - `--accent-ink` (`#04111a`) on `--accent` (`#38bdf8`): `8.91:1`
  - `--accent` (`#38bdf8`) on `--bg` (`#0b0f14`): `8.97:1`
  - `--accent` (`#38bdf8`) on `--surface` (`#151b23`): `8.08:1`
  - `--success` (`#34d399`) on `--surface` (`#151b23`): `9.01:1`
  - `--warning` (`#fbbf24`) on `--surface` (`#151b23`): `10.37:1`
  - `--danger` (`#f87171`) on `--surface` (`#151b23`): `6.26:1`
- **Accessible components & motion:** All buttons/switches enforce `min-height: 48px` and a `3px solid var(--accent)` `:focus-visible` ring. `StatusChip` always pairs a colored dot with status text. `Pointer` adds a subtle CSS `drop-shadow` without altering SVG size or the `(0, 0)` tip hotspot, and `DwellRing` uses `var(--accent)` over a muted cyan track. Motion uses a `200ms` screen fade-in, `150ms` hover/focus/switch transitions, and `100ms` ring progress animation inside `@media (prefers-reduced-motion: no-preference)`, disabled completely under `@media (prefers-reduced-motion: reduce)`.
- **Study integrity on `Tapping.jsx`:** Target sizes, spacing, and contrast were preserved, and zero hit/miss color, sound, or feedback was added during tapping blocks. Consent placeholder (`[to be filled in by the researcher]`) and all study storage/math rules are unchanged.
- **Browser check caveat:** Playwright is not installed in the workspace, so headless screenshots were not captured; visual checks on real laptop and phone screens remain blank in `docs/phone-test-checklist.md`.

## 20. Monochrome dark & light themes (`src/settings/theme.js`, `index.html`, `src/index.css`)
- **Theme tokens & inverse light theme:** `:root` defines a black-and-white dark theme (`--bg: #000000`, `--surface: #0a0a0a`, `--surface-2: #171717`, `--border: #ffffff`, `--text: #ffffff`, `--text-muted: #b3b3b3`, `--accent: #ffffff`, `--accent-ink: #000000`, `color-scheme: dark`). `:root[data-theme="light"]` defines its inverse (`--bg: #ffffff`, `--surface: #f5f5f5`, `--surface-2: #e5e5e5`, `--border: #000000`, `--text: #000000`, `--text-muted: #4a4a4a`, `--accent: #000000`, `--accent-ink: #ffffff`, `color-scheme: light`).
- **Dwell ring token (`--dwell`):** Added dedicated `--dwell` (`#ffffff` dark / `#000000` light) and `--dwell-track` (`rgba(255, 255, 255, 0.28)` / `rgba(0, 0, 0, 0.24)`) tokens paired with `--dwell-shadow` so the ring remains visible over solid buttons and active targets in both themes.
- **Light-mode status colours:** Semantic tokens were darkened in light mode (`--success: #065f46`, `--warning: #78350f`, `--danger: #991b1b`) so colored text on `--surface` (`#f5f5f5`) and `--surface-2` (`#e5e5e5`) stays `>= 6.10:1` (the previous `#34d399`/`#fbbf24`/`#f87171` dark-mode accents would have fallen below `3:1` on light backgrounds).
- **Theme persistence & no-flash startup:** Saved under `sanket.theme` (`"dark"` | `"light"`) with `try/catch` guards. An inline script in `index.html` sets `data-theme` on `<html>` before first paint using `sanket.theme`, falling back to `prefers-color-scheme`, defaulting to `"dark"`. `App.jsx` also listens for `prefers-color-scheme` changes when nothing is saved in `localStorage`.
- **Neutral tapping block & faster motion:** `.tapping-target.active` uses `var(--accent)` (`21:1` against background) with zero hit/miss feedback; screen fade-in and control transitions are `120 ms` (`< 150 ms`) and disabled under `prefers-reduced-motion: reduce`.
