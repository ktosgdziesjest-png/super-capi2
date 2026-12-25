# Super Capibara — Android App

This repository now includes a ready-to-build **Capacitor 8** Android project in `android/` (`pl.supercapibara.game`), configured for:

- **Landscape fullscreen** (`sensorLandscape`, sticky immersive system bars, screen stays awake during play, API 28+ display cutout support)
- **Custom launcher icons & splash screens** across `mdpi` through `xxxhdpi` (adaptive icons with `#5C94FC` sky background)
- **Bundled offline assets** (no server required to run the game)
- **Clean native shell** (web PWA install banner automatically hidden inside the Android app)

## Option 1: Build APK automatically on GitHub

1. Push this project to GitHub.
2. Open the **Actions** tab and select **Build Android APK** (runs automatically on push, or click **Run workflow**).
3. Download **`SuperCapibara-debug-apk`** from the workflow run's **Artifacts** section.
4. Transfer `app-debug.apk` to your Android phone and install it (allow "Install unknown apps" if prompted).

## Option 2: Build locally with Android Studio

Requires **Node.js 22+**, **JDK 21**, and **Android Studio** (with Android SDK 36).

```bash
npm install
npm run android:sync
npm run android:open
```

In Android Studio:
- **Debug APK:** `Build → Build Bundle(s) / APK(s) → Build APK(s)`
- **Signed Release APK / Play Store AAB:** `Build → Generate Signed Bundle / APK...`
