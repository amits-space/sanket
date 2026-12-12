# Phone & Device Test Checklist (Phase 1)

Fill in each box by hand after deploying the HTTPS preview to Vercel.

- **Tester:** _______________
- **Date:** _______________
- **HTTPS URL:** _______________

## Android Chrome
- [ ] Camera permission prompt appears — Result: _______________
- [ ] Preview shows and is mirrored — Result: _______________
- [ ] Dot moves left and right when turning the head — Result: _______________
- [ ] Dot moves up and down when tilting — Result: _______________
- [ ] No face freezes the dot and shows "No face detected" — Result: _______________
- [ ] Denied camera shows the error message — Result: _______________
- [ ] App loads from the HTTPS link — Result: _______________

## iOS Safari
- [ ] Camera permission prompt appears — Result: _______________
- [ ] Preview shows and is mirrored — Result: _______________
- [ ] Dot moves left and right when turning the head — Result: _______________
- [ ] Dot moves up and down when tilting — Result: _______________
- [ ] No face freezes the dot and shows "No face detected" — Result: _______________
- [ ] Denied camera shows the error message — Result: _______________
- [ ] App loads from the HTTPS link — Result: _______________

## Laptop Chrome
- [ ] Camera permission prompt appears — Result: _______________
- [ ] Preview shows and is mirrored — Result: _______________
- [ ] Dot moves left and right when turning the head — Result: _______________
- [ ] Dot moves up and down when tilting — Result: _______________
- [ ] No face freezes the dot and shows "No face detected" — Result: _______________
- [ ] Denied camera shows the error message — Result: _______________
- [ ] Frame rate shown in the debug panel is at least 15 — Result: _______________
- [ ] App loads from the HTTPS link — Result: _______________

## Phase 3 Checks (Pointer, Dwell, Lighting & PWA)
- [ ] Pointer: the arrow shows, its tip is where the head points, and it is visible on dark and light backgrounds — Result: _______________
- [ ] Dwell: hold still on a button; the ring fills, the button clicks after the dwell time, and moving away resets the ring — Result: _______________
- [ ] Dwell toggle off: no clicks fire — Result: _______________
- [ ] Lighting: covering the camera or dimming the room shows the low-light warning — Result: _______________
- [ ] Lighting mode on in dim light: the pointer is calmer than with the mode off — Result: _______________
- [ ] Android Chrome: the install button appears, install works, and the app opens standalone — Result: _______________
- [ ] iOS Safari: the Add to Home Screen note appears, and the installed app opens standalone — Result: _______________
- [ ] Offline: after one visit, the app loads with Wi-Fi off — Result: _______________
- [ ] Switching screens does not stop the pointer (verifies Part A on a phone) — Result: _______________

## Phase 3.5 fixes
- [ ] Phone portrait (390 x 844): the Details header does not overlap the title, label, buttons or preview; the menu opens and closes; inside it, the status line, camera dropdown and numbers are all readable — Result: _______________
- [ ] Phone landscape (844 x 390): the same checks; controls are reachable without zooming — Result: _______________
- [ ] Laptop (wide): the Details menu starts open; camera dropdown still switches cameras — Result: _______________
- [ ] Gesture on a laptop: blinking 3 times within about 3 seconds re-centres the arrow, and "Pointer re-centred" appears — Result: _______________
- [ ] Gesture on a phone: blinking 3 times within about 3 seconds re-centres the arrow, and "Pointer re-centred" appears — Result: _______________
- [ ] Gesture toggle off: the gesture does nothing — Result: _______________
- [ ] Dwell click still works after the layout change — Result: _______________

## Phase 4 study checks
- [ ] A test participant (for example P99) runs one full laptop session with the default condition, then the personalized condition after calibration — Result: _______________
- [ ] The same participant runs the phone session — Result: _______________
- [ ] Trials CSV opens in Excel with one row per selection (18 per block) — Result: _______________
- [ ] Blocks CSV has the expected number of rows — Result: _______________
- [ ] SUS score is between 0 and 100 — Result: _______________
- [ ] Resume: closing the app mid-session and reopening with the same code continues from the saved state — Result: _______________
- [ ] Consent is required before the first block — Result: _______________
- [ ] Clear participant data removes that participant only — Result: _______________

## Phase 5 checks
- [ ] Home buttons appear in order ("Quick demo", "Communication board", "Calibrate", "Study mode") plus Tracker and Results, all at least 48 px tall on phones — Result: _______________
- [ ] Quick demo runs one 9-target round on laptop and phone and shows Hits, Error rate, and Mean movement time — Result: _______________
- [ ] Communication board tiles speak aloud on laptop and phone, highlight for 2 seconds, and Clear empties the top line — Result: _______________
- [ ] M key toggles the "Simulated input (mouse)" badge on and off outside text inputs and tapping blocks — Result: _______________
- [ ] Mouse fallback works when camera access is blocked or denied ("Use mouse instead") — Result: _______________
- [ ] Layout at 390 px portrait and 844 px landscape has no horizontal scrolling and the board fits without scrolling — Result: _______________
- [ ] Running Quick demo and Communication board does not change any study data in Results — Result: _______________
- [ ] Build hash shown in Details matches the latest commit hash — Result: _______________

## Mouth click checks
- [ ] Toggle on, open and close the mouth on the tracker: one click at the arrow tip; toggle off: no clicks — Result: _______________
- [ ] Talking and yawning do not fire clicks (or record how often they do) — Result: _______________
- [ ] In a head tapping block with the toggle on, one mouth click records one selection, and dwell does not record a second one for the same target — Result: _______________
- [ ] The mouth click does not run in mouse mode — Result: _______________
- [ ] The mouth click works on phone and laptop — Result: _______________

## Home settings checks
- [ ] Dwell is on by default on a fresh browser (clear site data first) — Result: _______________
- [ ] A home button, for example "Quick demo", can be selected by dwell — Result: _______________
- [ ] Turning dwell off stops dwell on every screen, and the ring stays hidden — Result: _______________
- [ ] A mouth click on the home page clicks the home button under the tip; mouth click is off by default — Result: _______________
- [ ] Choosing a different camera on the home page switches the camera, and reloading keeps that camera — Result: _______________
- [ ] The Settings card fits at 390 px portrait and 844 px landscape without overlap — Result: _______________
- [ ] The Details menu no longer has the three controls, and still opens and closes — Result: _______________

## Visual checks
- [ ] All text and controls are easy to read (no muted text too faint, no status shown by colour alone) — Result: _______________
- [ ] Tabbing across Home, Tracker, and Study buttons shows a clear 3 px accent focus ring — Result: _______________
- [ ] Home grid, Settings switches, and Tracker top controls fit at 390 px wide without overlapping the arrow or camera preview — Result: _______________
- [ ] Tapping block shows the thin accent progress bar above the count and gives zero hit/miss feedback during a block — Result: _______________
- [ ] With system Reduce Motion enabled, screen fade-in and button/ring transitions turn off — Result: _______________
- [ ] Theme toggle ("Dark" / "Light") switches theme cleanly, persists across reload under `sanket.theme`, and follows device `prefers-color-scheme` when site data is cleared — Result: _______________
- [ ] All screens (Home, Tracker, Calibrate, Demo, Board, Study/Tapping, Results), cursor, and dwell ring remain legible in both Dark and Light themes — Result: _______________
