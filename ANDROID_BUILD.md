# Super Capibara — Android App

This repository now includes a ready-to-build **Capacitor 8** Android project in `android/` (`pl.supercapibara.game`), configured for:

- **Landscape fullscreen** (`sensorLandscape`, sticky immersive system bars, screen stays awake during play, API 28+ display cutout support)
- **Custom launcher icons & splash screens** across `mdpi` through `xxxhdpi` (adaptive icons with `#5C94FC` sky background)
- **Bundled offline assets** (no server required to run the game)
- **Clean native shell** (web PWA install banner automatically hidden inside the Android app)
- **Bluetooth co-op** for two Android phones (one host runs the game; the guest gets a live preview and controls player 2)

## Bluetooth co-op

Install the same APK on both Android phones and turn Bluetooth on. On the host phone, choose **Co-op Bluetooth → Utwórz pokój** and allow nearby-device access and temporary visibility. On the second phone, choose **Co-op Bluetooth → Znajdź grę**, select the host phone, and accept Android's pairing prompt if it appears. Start the level on the host; the guest's touch controls move player 2.

The host phone runs the game simulation. The guest phone receives a compressed live preview over Bluetooth and sends player 2's controls back to the host.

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
