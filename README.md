# Medicine Tracker

A simple, private medicine intake tracker for a phone. Built as a web app
(PWA) so there's nothing to install from an app store — it lives on the
home screen and works fully offline. All data stays on the phone
(browser local storage); nothing is sent anywhere.

## Installing on Android (one-time setup)

1. Host the files somewhere reachable from the phone. The easiest options:
   - **GitHub Pages**: enable Pages for this repo (Settings → Pages → Deploy
     from branch), then open the published URL on the phone.
   - Or run a local server and open it over the same Wi-Fi network.
2. Open the URL in **Chrome** on the Android phone.
3. Tap the **⋮** menu → **Add to Home screen** → **Install**.
4. Open it from the home screen icon like any other app.

## Using it

- **Today** tab: shows every scheduled dose for today, soonest first, with a
  status — Upcoming, Due now, Overdue, or Taken (with the time it was
  logged). Tap the circle to mark a dose taken; tap again to undo a mistake.
- **Medicines** tab: add each painkiller once, with its dosage and the
  times of day it's scheduled (e.g. 8:00 AM, 2:00 PM, 8:00 PM). Tap
  **Edit** to change times or dosage, or delete a medicine (history is kept).
- **History** tab: a log of every dose actually taken, grouped by day, so
  you can look back and confirm nothing was missed or doubled up.

A dose turns amber ("Due now") 15 minutes before its scheduled time, and
red ("Overdue") 30 minutes after, so it's easy to see at a glance what
needs attention.

## Reminders

If notifications are allowed when the app first opens, it will pop a
local notification when a dose becomes due — but only while the app is
open in the background on the phone (browsers don't allow silent web apps
to wake themselves up in the background). For surgery recovery, the
simplest reliable reminder is still a phone alarm at each dose time; the
app is there to log and double-check what's actually been taken.

## Notes

- No accounts, no cloud, no internet required after the first load —
  everything is stored locally on the phone.
- To move data to a new phone, there's no export/import built in (kept
  intentionally simple); if that's needed later it's a small addition.
