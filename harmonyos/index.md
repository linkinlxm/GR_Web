# GR Link for HarmonyOS NEXT

> Native HarmonyOS NEXT companion app for Ricoh GR II, GR III, GR IIIx, and GR IV cameras — available free on Huawei AppGallery.

- **Package name:** `com.liljackson.grlink`
- **Download:** [Huawei AppGallery](https://appgallery.huawei.com/app/detail?id=com.liljackson.grlink)
- **Price:** Free
- **HarmonyOS Privacy Policy (Chinese):** [https://gr-link.liljackson.org/harmonyos/privacy-zh.html](https://gr-link.liljackson.org/harmonyos/privacy-zh.html)
- **Product overview:** [https://gr-link.liljackson.org/](https://gr-link.liljackson.org/)

## Supported Ricoh GR cameras

- Ricoh GR II (direct camera Wi-Fi)
- Ricoh GR III and GR III HDF (Bluetooth + camera Wi-Fi)
- Ricoh GR IIIx and GR IIIx HDF (Bluetooth + camera Wi-Fi)
- Ricoh GR IV, GR IV HDF, and GR IV Monochrome (Bluetooth + camera Wi-Fi)

See the [camera compatibility guide](https://gr-link.liljackson.org/compatible-cameras/index.md) and [pairing guide](https://gr-link.liljackson.org/guide/index.md) for model-specific pairing flows.

## Core capabilities on HarmonyOS NEXT

- **Bluetooth wake and auto-reconnect:** Discover, wake, and reconnect to supported Ricoh GR bodies over BLE (`ACCESS_BLUETOOTH`).
- **Camera Wi-Fi gallery & transfer:** Browse and download JPEG and RAW (DNG) photos directly over the camera's local Wi-Fi network, with background transfer support (`KEEP_BACKGROUND_RUNNING`).
- **Remote shooting & Live View:** Live viewfinder, remote shutter release, and model-supported camera controls.
- **Image Control recipes:** Create, manage, import, export, and share Ricoh GR film recipes.
- **GPS sync & offline tracks:** Optional live location sync to the camera, offline GPS track recording, and location backfill on imported photos (location history kept locally for up to 7 days / 50,000 entries).
- **GR collage frames:** Straight-on Ricoh GR camera body collage frames with EXIF metadata bands and configurable margins.
- **Local gallery management:** Optional sync with the local system album (`GR_Link`) for culling and organization on-device.

## Platform differences vs iOS

- Built natively for HarmonyOS NEXT phones and foldables.
- Does not use Apple iCloud sync, Apple Watch companion, or iOS Live Activities/Siri/Shortcuts; all photos, recipes, GPS tracks, and camera credentials stay strictly on-device.

## Privacy & independence

GR Link for HarmonyOS NEXT requires no account and contains no advertising, analytics, or third-party tracking SDKs. All camera communication stays on the local Bluetooth / camera Wi-Fi link; nothing is uploaded to developer servers. Read the full Chinese HarmonyOS privacy policy at [https://gr-link.liljackson.org/harmonyos/privacy-zh.html](https://gr-link.liljackson.org/harmonyos/privacy-zh.html).

GR Link is independently developed and is not affiliated with, endorsed by, or sponsored by Ricoh Imaging Company, Ltd.
