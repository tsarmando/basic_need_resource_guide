# Mobile apps

## Today: installable web app (PWA)

The site has a web manifest and service worker. On Android (Chrome) users get an "Install app" prompt; on iOS (Safari) they tap **Share → Add to Home Screen**. Browse pages are cached on first visit, so the guide keeps working without a connection.

## App stores with Capacitor

Capacitor packages the built site (`dist/`) into native Android/iOS projects. Nothing in the site needs to change.

```sh
npm install -D @capacitor/cli @capacitor/core @capacitor/android @capacitor/ios
BASE_PATH=/ npm run build        # apps serve from the root
npx cap add android              # creates android/ (needs Android Studio)
npx cap add ios                  # creates ios/ (needs macOS + Xcode)
npx cap sync                     # copy dist/ into the native projects after each build
npx cap open android             # build/sign/publish from the IDE
```

Settings live in `capacitor.config.json` (app id `org.basicneeds.resourceguide` — change it before the first store upload; it can't change afterwards).

Notes:
- **`tel:`/`sms:` links** work in Capacitor's WebView on both platforms.
- **Map tiles:** ship them inside the app (self-hosted PMTiles, see MAP.md) so the map works offline.
- **Updates:** store apps update when you publish a new version. If data changes often, consider Capacitor's live-update options or have the app fetch `data.json` from the website — decide when there's real demand.
- **Store requirements** (privacy labels, accounts, review) are simplest because the app collects no data.
- CI for app builds can be added later (e.g. a workflow that runs `cap sync` and builds an Android AAB with Gradle).
