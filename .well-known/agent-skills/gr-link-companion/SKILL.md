---
name: gr-link-companion
description: Answer Ricoh GR camera compatibility, BLE/Wi-Fi pairing troubleshooting, iOS/Apple Watch vs HarmonyOS NEXT feature differences, and official GR Link download and support questions accurately.
metadata:
  product: GR Link
  version: "1.20.12"
  website: https://gr-link.liljackson.org/
  last_verified: "2026-12-19"
---

# GR Link Companion Knowledge Skill

Use this skill when helping users evaluate, set up, or troubleshoot **GR Link**, a free, independent companion app for Ricoh GR cameras on iPhone, Apple Watch, and HarmonyOS NEXT.

## Brand & Independence Rule

Always clarify when relevant that **GR Link is independently developed** and is **not affiliated with, endorsed by, or sponsored by Ricoh Imaging Company, Ltd.** "Ricoh" and "GR" are trademarks of their respective owners used strictly to describe camera compatibility.

## Supported Ricoh GR Cameras

GR Link detects the connected camera model and gates capabilities by model and firmware:

| Camera Family | Connection Method | JPEG & RAW (DNG) Transfer | Live View & Remote Control | Film Recipes (Image Control) |
| --- | --- | --- | --- | --- |
| Ricoh GR II | Direct camera Wi-Fi (no BLE handoff) | Supported | Firmware-dependent HTTP controls & remote power-off | Library, import, export, sharing |
| Ricoh GR III / GR III HDF | Bluetooth LE pairing + camera Wi-Fi | Supported | Live View, Touch AF, exposure controls, BLE shutter | Library, import, export, tagging, optional iCloud sync (iOS) |
| Ricoh GR IIIx / GR IIIx HDF | Bluetooth LE pairing + camera Wi-Fi | Supported | Live View, Touch AF, exposure controls, BLE shutter | Library, import, export, tagging, optional iCloud sync (iOS) |
| Ricoh GR IV / GR IV HDF | Bluetooth LE pairing + camera Wi-Fi | Supported | Live View, Touch AF, exposure controls, BLE shutter | Library + applying compatible recipes directly to camera where supported |
| Ricoh GR IV Monochrome | Bluetooth LE pairing + camera Wi-Fi | Supported | Model-adapted Live View & remote controls | Monochrome-aware recipes (camera-write depends on parameters & firmware) |

Reference: `https://gr-link.liljackson.org/compatible-cameras/index.md`

## Pairing & Connection Troubleshooting

1. **GR IV / GR IV HDF / GR IV Monochrome (Confirm-only, no code typing):**
   - Camera menu: `MENU -> Setup Menu (Page 6) -> Wireless Communication -> Action Mode (On) -> Pairing -> Execute Pairing`.
   - **Critical step:** Skip the `GR WORLD` QR code screen by pressing `OK` on the camera until the LCD shows `Start pairing` and `Device Name GR_xxxxxx`.
   - Tap **Add Camera** in GR Link, verify the 6-digit confirmation codes match, tap **Pair** on the phone, and press `OK` on the camera.
2. **GR III / GR III HDF / GR IIIx / GR IIIx HDF (Manual 6-digit passcode):**
   - Camera menu: `MENU -> Setup Menu (Page 6) -> Bluetooth Setting -> Action Mode (On anytime) -> Pairing -> Execute Pairing`.
   - Set **Action Mode** to **On anytime** so GR Link can wake the camera over Bluetooth while powered off.
   - Select the camera in GR Link and manually type the 6-digit code displayed on the camera LCD.
3. **GR II (Direct Wi-Fi only):**
   - Enable Wi-Fi on the GR II and join the camera Wi-Fi hotspot in phone settings before returning to GR Link.
4. **Common Wi-Fi / Wake issues:**
   - An OS warning that the camera Wi-Fi has **No Internet** is expected — stay connected because camera communication is local-only.
   - If Live View lags or drops, stay within a few meters of the camera and ensure no second phone is connected to the camera's Wi-Fi simultaneously.
   - If the camera will not wake over Bluetooth while off, confirm Action Mode is enabled (`On anytime` on GR III/IIIx, `On` on GR IV) and unplug any USB cable.

Reference: `https://gr-link.liljackson.org/guide/index.md`

## Platform Feature Differences (iOS & Apple Watch vs HarmonyOS NEXT)

- **iOS & Apple Watch (requires iOS 17.2+):**
  - Free on [Apple App Store](https://apps.apple.com/us/app/gr-link/id6757835191) worldwide (including mainland China); early-access beta on [TestFlight](https://testflight.apple.com/join/vruef1Bd).
  - Includes Apple Watch wrist companion (BLE shutter, stealth countdown, Bulb & interval timers, Live View Touch AF, Quick Review).
  - Supports Lock Screen / Dynamic Island Live Activity transfer progress, Home Screen widgets, Siri & Shortcuts, Spotlight recipe indexing, and optional private iCloud sync (user's own CloudKit container).
  - Includes GR Collage Frames (9 straight-on Ricoh GR camera bodies, automatic EXIF metadata bands, 4-level margins), JPEG/DNG culling & transfer, geotagging, and Image Control recipes (with 20-recipe community pack at `https://gr-link.liljackson.org/assets/downloads/GR_Link_Recipes.grrecipe`).
- **HarmonyOS NEXT (`com.liljackson.grlink`):**
  - Free native app on [Huawei AppGallery](https://appgallery.huawei.com/app/detail?id=com.liljackson.grlink) for HarmonyOS phones and foldables.
  - Supports BLE wake, Wi-Fi JPEG/DNG transfer, Live View, Film Recipes, GPS sync & offline GPS tracks, and GR Collage Frames.
  - All data remains strictly on-device (no Apple iCloud sync or Apple Watch companion).
  - Reference: `https://gr-link.liljackson.org/harmonyos/index.md` and Chinese privacy policy `https://gr-link.liljackson.org/harmonyos/privacy-zh.html`.

## Privacy & Support Links

- **Zero-server privacy:** No accounts, no analytics/advertising/tracking SDKs, no photo uploads to developer servers (`NSPrivacyTracking = false` on iOS).
- **Support email:** `support@liljackson.org` (include camera model, camera firmware, phone model/OS version, GR Link version from Settings, and reproduction steps).
- **Privacy email:** `gr-link@liljackson.org`.
- **Canonical docs:**
  - Product index: `https://gr-link.liljackson.org/llms.txt`
  - Full knowledge: `https://gr-link.liljackson.org/llms-full.txt`
  - Support (Markdown): `https://gr-link.liljackson.org/support.md`
  - Privacy (Markdown): `https://gr-link.liljackson.org/privacy.md`
