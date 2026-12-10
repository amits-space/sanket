# Sanket — One-Page Live Demo Script

## 1. Before You Start
- Open the Vercel HTTPS link on your laptop (and optionally on your phone).
- Open **Tracker → Details** and check that **Build** matches the latest deployed commit hash.
- Allow camera permission when prompted and confirm your face is well lit (`Brightness` ≥ 70).
- Turn the device volume up so the Communication Board speech can be heard.

## 2. Demo Order & What to Say

1. **Home screen**
   - *Action:* Point out the four main options (**Quick demo**, **Communication board**, **Calibrate**, **Study mode**).
   - *Say:* "Sanket is a self-personalizing, browser-based head pointer that works on a standard laptop or phone webcam with no extra hardware and runs as an installable PWA."

2. **Head pointer & Calibration**
   - *Action:* Open **Tracker** (or **Calibrate** if you have 30 seconds). Move your head left, right, up, and down, and pause on **Center pointer** (or blink 3 times) to re-centre.
   - *Say:* "Instead of forcing users into fixed head poses, a 30-second passive calibration measures their comfortable range and resting jitter, then sets gain, smoothing, dead zone, and dwell time automatically."

3. **Communication board**
   - *Action:* Return **Home** → tap **Communication board**. Dwell on **"Water"** or **"Thank you"** so the ring fills and speaks the word aloud. Tap **Clear** if needed.
   - *Say:* "Here is a practical assistive use case: holding the arrow still over a large tile fills the dwell ring and speaks the phrase using the device's built-in speech synthesis."

4. **Quick demo**
   - *Action:* Return **Home** → tap **Quick demo** → **Start**. Complete the 9-target round and show the summary card (`Hits`, `Error rate`, `Mean movement time`).
   - *Say:* "To evaluate pointing speed and accuracy without saving test runs into real study records, Quick demo runs one 9-target round and summarizes hits, errors, and movement time."

5. **Study mode (show only — do not run a full study)**
   - *Action:* Return **Home** → tap **Study mode**, show the participant code, consent/session options, and **Back** → **Results** (if sample data is loaded) to show the CSV exports.
   - *Say:* "For our formal evaluation, Study mode runs an ISO 9241-9 tapping test comparing default and personalized settings on both laptop and phone, plus SUS usability scores, all exportable to CSV."

## 3. Fallbacks During the Demo
- **If the camera fails or is denied:** Press **`M`** on the keyboard or tap **Use mouse instead**. Point to the **"Simulated input (mouse)"** badge at the top and say **"simulated input"** out loud so the audience knows it is mouse fallback mode.
- **If the dwell ring stops filling:** Open **Details**, check the **Build** hash, **Dwell distance from anchor**, and **Max drift this dwell** numbers, and press **`M`** (or tap **Use mouse instead**) to finish the demo smoothly with clicks/taps.
