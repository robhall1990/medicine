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

- **Medicines** tab: add each painkiller once, with its dosage and a
  dosing schedule — either **"Every X hours"** (most painkillers, since
  they're usually prescribed "every 4-6 hours as needed") or **"Fixed
  times"** for anything on a strict clock schedule. Tap **Edit** to change
  it, or delete a medicine (history is kept).
- **Today** tab, for "every X hours" medicines: tap the circle to log that
  she just took it — that starts the countdown. The card then shows "Next
  dose in Xh Ym" until the interval has passed, then flips to amber
  "Ready to take". Tapping early (before the countdown ends) asks for
  confirmation first, so it's hard to double-dose by accident. A small
  "Undo" link appears under the card if the last dose was logged today, in
  case of a mis-tap.
- **Today** tab, for "fixed times" medicines: shows every scheduled dose
  for today, soonest first, with a status — Upcoming, Due now, Overdue, or
  Taken. A dose turns amber ("Due now") 15 minutes before its scheduled
  time, and red ("Overdue") 30 minutes after.
- **History** tab: a log of every dose actually taken (both types),
  grouped by day, so you can look back and confirm nothing was missed or
  doubled up.

## Reminders

If notifications are allowed when the app first opens, it will pop a
local notification when a dose becomes due (fixed-time medicines) or when
the countdown reaches zero (interval medicines) — but only while the app
is open in the background on the phone (browsers don't allow silent web
apps to wake themselves up in the background). For surgery recovery, the
simplest reliable reminder is still a phone alarm at each dose time; the
app is there to log and double-check what's actually been taken.

## Notes

- No accounts, no cloud, no internet required after the first load —
  everything is stored locally on the phone.
- To move data to a new phone, there's no export/import built in (kept
  intentionally simple); if that's needed later it's a small addition.
