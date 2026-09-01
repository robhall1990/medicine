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
  doubled up. A **"+ Log a Past Dose"** button here backfills anything
  that wasn't logged at the time — pick the medicine, the date, and the
  actual time (or scheduled slot, for fixed-time medicines).
- **Backup**, at the bottom of the History tab: **Export Backup** saves
  every medicine and dose as a single file; **Import Backup** restores
  from one (this replaces current data, with a confirmation first). Worth
  doing occasionally, and definitely before troubleshooting the app on her
  phone — see "Updating an installed copy" below.

## Reminders

If notifications are allowed when the app first opens, it will pop a
local notification when a dose becomes due (fixed-time medicines) or when
the countdown reaches zero (interval medicines) — but only while the app
is open in the background on the phone (browsers don't allow silent web
apps to wake themselves up in the background). For surgery recovery, the
simplest reliable reminder is still a phone alarm at each dose time; the
app is there to log and double-check what's actually been taken.

## Updating an installed copy

The app auto-checks for new versions and refreshes itself in the
background when one is open, so most updates should just show up next
time it's reopened. If one doesn't:

- **Do not uninstall the home-screen icon to "fix" it.** On Android,
  installing a PWA via "Add to Home screen" creates a WebAPK with its
  own isolated storage, separate from the regular browser — uninstalling
  it works like uninstalling any Android app and can wipe that storage,
  including all logged doses.
- Instead, fully close the app (swipe it away from recent apps, not just
  switch away) and reopen it.
- Still stale? In Android **Settings → Apps →** the installed app →
  **Storage** → **Clear cache** (not "Clear storage" or "Clear data" —
  those wipe everything). Clearing cache only forces it to re-download
  the app files; her logged doses live in a different storage bucket
  that this doesn't touch.
- Whatever the case, exporting a backup first (History tab) costs
  nothing and means there's a copy no matter what.

## Notes

- No accounts, no cloud, no internet required after the first load —
  everything is stored locally on the phone.
- To move data to a new phone: export a backup on the old one, install
  the app on the new one, then import the backup there.

## Publishing to Google Play

See [PUBLISHING.md](PUBLISHING.md) for what's needed to list this on the
Play Store — most of what can be prepared ahead of time (privacy policy,
store screenshots, manifest) is already done.
