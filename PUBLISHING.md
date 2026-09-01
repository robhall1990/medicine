# Publishing to Google Play

This app already meets the technical bar for a Play Store listing — it's
an installable PWA with a manifest, a service worker, and now a privacy
policy and store-ready screenshots. What's left is mostly account and
packaging work that only you can do (payment, identity, and one decision
about where a verification file lives), plus a build step that needs to
happen somewhere with access to Google's Android SDK servers, which this
sandboxed session doesn't have.

## 1. The one decision: where `assetlinks.json` lives

To make the Android app open full-screen with no browser address bar
("trusted" mode), Google requires a small verification file — Digital
Asset Links — proving you control both the app and the website. That
file **must** be served at the root of the domain:

```
https://robhall1990.github.io/.well-known/assetlinks.json
```

Not `https://robhall1990.github.io/medicine/.well-known/...` — the
`/medicine/` path doesn't work; this is a hard requirement of the
verification spec, not something we can configure around. Right now
`robhall1990.github.io` (the root) doesn't serve anything — only the
`/medicine/` project site exists. Two ways to fix that:

- **Option A — create a `robhall1990.github.io` repo (recommended).**
  A repo with that exact name automatically becomes your GitHub user
  site at the domain root. It can contain just the one verification
  file (plus maybe a simple redirect to `/medicine/`) — the existing
  app and its URL stay completely untouched, so your wife's installed
  copy isn't affected at all. I can set this up once you say go.
- **Option B — buy a custom domain** and point GitHub Pages at it for
  the `medicine` repo. Then that domain's root serves the file
  naturally. More cost and setup than Option A, so worth it mainly if
  you want a nicer URL anyway.

I'd default to Option A unless you'd rather have a real domain name for
other reasons.

## 2. Building the Android package

This needs either Android Studio / the Bubblewrap CLI on a machine with
normal internet access (this sandbox's network is locked to a small
allowlist that excludes Google's SDK servers, so it can't run this step),
or — easier, no local tooling at all —
**[PWABuilder.com](https://www.pwabuilder.com)**, a free Microsoft-hosted
tool built for exactly this: paste in the live URL, it reads the
manifest, and it generates a signed `.aab` ready to upload, including
generating a signing key for you if you don't have one.

Either way, the app being packaged is your live site
(`https://robhall1990.github.io/medicine/`) — once the wrapper is built
and published, **day-to-day content updates still work exactly like they
do now** (edit, push, done). Only things like the app's name or icon
would need a new package version submitted to Play.

If you go the Bubblewrap CLI route yourself:
```
npm install -g @bubblewrap/cli
bubblewrap init --manifest https://robhall1990.github.io/medicine/manifest.json
bubblewrap build
```
It'll prompt for a package ID (e.g. `io.github.robhall1990.medicine`),
generate/ask for a signing key, and produce the `.aab`. **Back up the
signing key it creates somewhere safe and permanent** — if you ever lose
it, you lose the ability to publish updates under the same app listing.

## 3. Google Play Console

- Create a developer account at [play.google.com/console](https://play.google.com/console) —
  **$25 one-time fee**, and Google currently requires identity
  verification for new accounts.
- New personal accounts must run a **closed test with 20+ testers for
  14 continuous days** before the app can go public — factor this into
  timing if you want it live by a certain date.
- Store listing needs: title, short and long description, the feature
  graphic and screenshots already in this repo's `screenshots/` folder,
  a content rating questionnaire, and the privacy policy URL:
  `https://robhall1990.github.io/medicine/privacy.html`
- Fill in the **Data safety** section honestly — since nothing leaves
  the device (no accounts, no analytics, no network calls), this should
  be the easiest part: no data collected, nothing shared.
- Because the app tracks medication, Play's health-app policies apply —
  this is a disclosure requirement, not a blocker, since the app makes
  no medical claims and gives no dosing advice; it only logs what the
  user enters themselves.

## What's already done in this repo

- `privacy.html` — the privacy policy page
- `screenshots/today.png`, `medicines.png`, `history.png`,
  `add-medicine.png` — store-ready phone screenshots (1179×2556)
- `screenshots/feature-graphic.png` — the 1024×500 Play Store banner
- `manifest.json` — expanded with a fuller description, categories, and
  a `screenshots` field for richer install prompts

Let me know once you've decided on Option A or B for step 1, and whether
you want to try PWABuilder yourself or want me to walk through it with
you.
