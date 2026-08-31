# Cordova_V666_AdMob

This folder is a Cordova-ready project using your uploaded web build.

## Structure
- `www/` — your game's web assets (your original ZIP contents)
- `www/js/admob.js` — initialized with your AdMob units:
  - Banner: ca-app-pub-3630800191137815/9743488375
  - Interstitial: ca-app-pub-3630800191137815/7911531952
- `config.xml` — Cordova configuration

## Install Cordova (if needed)
```bash
npm i -g cordova
```

## Add Android platform
```bash
cordova platform add android
```

## Install AdMob Plus (IMPORTANT: replace with your real AdMob App ID)
```bash
cordova plugin add admob-plus-cordova --save   --variable APP_ID_ANDROID=ca-app-pub-xxxxxxxx~yyyyyyyy
```

> Keep Rewarded as TEST until you create your own unit and replace the ID in `www/js/admob.js`.

## Build
```bash
cordova build android
```
APK will be under:
`platforms/android/app/build/outputs/apk/debug/app-debug.apk`

## Notes
- `cordova.js` is referenced in `index.html` and will be injected by Cordova at runtime.
- If your main HTML wasn't at `www/index.html`, config.xml points to: `index.html`.
- If you prefer landscape, change `<preference name="Orientation" value="landscape" />` in `config.xml`.
