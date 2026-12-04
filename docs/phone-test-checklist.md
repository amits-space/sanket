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
- [ ] Gesture on a laptop: LEFT, RIGHT, UP, DOWN within about 3 seconds re-centres the arrow, and "Pointer re-centred" appears — Result: _______________
- [ ] Gesture on a phone: LEFT, RIGHT, UP, DOWN within about 3 seconds re-centres the arrow, and "Pointer re-centred" appears — Result: _______________
- [ ] Gesture toggle off: the gesture does nothing — Result: _______________
- [ ] Dwell click still works after the layout change — Result: _______________
