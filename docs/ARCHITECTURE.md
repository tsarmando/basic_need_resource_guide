# Architecture

## Goals that drove the design

1. **People in crisis, on phones, maybe offline, maybe on limited data.** Pages must be small, fast, readable, tap-to-call, and work offline.
2. **Privacy.** Some users are worried about immigration enforcement. No accounts, cookies, analytics, or third-party scripts. Search and "near me" run on the device. The map contacts nothing unless self-hosted tiles exist or the user opts in.
3. **Easy contribution, including by non-technical people.** Data is plain files; any format can be submitted and a maintainer handles conversion.
4. **Cheap and boring to host.** Static files: GitHub Pages today, any bucket/CDN later, and the same files inside mobile apps.

## Stack

| Piece | Choice | Why |
|---|---|---|
| Data | YAML files in git, validated by JSON Schema | Reviewable PRs, full history, no server, editors autocomplete from the schema |
| Build | `scripts/build-data.mjs` → `src/generated/data.json` | Single seam between data and site (see "database" below) |
| Site | [Astro](https://astro.build), static output | Plain HTML pages, very little JavaScript, easy i18n routing |
| Search | [Pagefind](https://pagefind.app) | Search index is static files; queries never leave the device; per-language indexes |
| Map | MapLibre GL + optional self-hosted Protomaps tiles | No API keys, no tracking; falls back to opt-in OSM tiles |
| Offline / install | Web app manifest + small service worker (`scripts/postbuild.mjs`) | Installable PWA; browse pages cached up front, details cached as visited |
| Flyer | `/print/<county>/` page → PDF via headless Chromium in CI | The printable guide is regenerated from the same data, so it never drifts |

URLs: `/<lang>/<county>/<category>/`, `/<lang>/<county>/r/<id>/`, `/<lang>/<county>/map/`, `/print/<county>/`.

## Should the data move to a database? (v2 question)

**Not yet, and possibly never — but the design keeps the door open.**

Git-as-database fits this project well right now: a county has hundreds of listings, not millions; every change gets reviewed in a PR with a diff and history; hosting stays free and static; and nothing about users is stored anywhere. A database would add a server to run and secure, backups, an admin UI with logins, and a place where sensitive data could accumulate.

Signals that it's time to revisit:
- Data needs to change in **real time** (shelter bed counts, daily-changing hours)
- **Many non-technical editors** want to edit directly and the PR flow becomes the bottleneck
- Features need **user-submitted data** (flagging a dead number, reviews)
- Dozens of counties with frequent edits make file-level review painful

Recommended path when that happens:
1. **First step: a git-backed CMS** (e.g. Decap CMS or TinaCMS) that gives editors forms but still commits YAML — no server, same review flow.
2. **Then, only if needed: a real database** (Postgres/Supabase/Firestore) as the source of truth. Only `scripts/build-data.mjs` changes: it reads from the database API instead of `data/`, and emits the same `data.json`. The site, search, flyers, and apps don't change. Keep publishing the static site — it's the fastest, most private, most offline-friendly way to *serve* the data — and add a small API only for features that truly need live data.

## Mobile apps: PWA first, Capacitor for the stores — not WebAssembly

WebAssembly speeds up heavy computation in the browser; it doesn't turn a website into an app, and this site has no heavy computation. Recommended path:

1. **PWA (done).** Users can "Add to Home Screen" on Android and iOS today. It works offline and opens full-screen.
2. **App stores: [Capacitor](https://capacitorjs.com).** It wraps the exact same `dist/` folder in a native shell for Google Play and the App Store. `capacitor.config.json` is already in the repo — see [MOBILE.md](MOBILE.md). Native plugins (share sheet, native maps, notifications) can be added later without a rewrite.
3. Alternatives considered: Trusted Web Activity (Android only), React Native/Flutter (a rewrite of the UI — not worth it for a content app).
