(function registerGrLinkWebMcp() {
  'use strict';

  if (typeof navigator === 'undefined' || !('modelContext' in navigator)) return;
  const mc = navigator.modelContext;
  if (!mc || typeof mc.registerTool !== 'function') return;

  const OVERVIEW = {
    name: 'GR Link',
    version: '1.20.12',
    price: 'Free',
    platforms: ['iOS 17.2+', 'watchOS (Apple Watch companion)', 'HarmonyOS NEXT'],
    supportedCameras: [
      'Ricoh GR II',
      'Ricoh GR III',
      'Ricoh GR III HDF',
      'Ricoh GR IIIx',
      'Ricoh GR IIIx HDF',
      'Ricoh GR IV',
      'Ricoh GR IV HDF',
      'Ricoh GR IV Monochrome',
    ],
    coreFeatures: [
      'Bluetooth LE wake/pairing and local camera Wi-Fi handoff (GR II direct Wi-Fi)',
      'Remote shutter and Live View with Touch AF and exposure dials',
      'Apple Watch wrist companion (BLE shutter, countdown, Bulb & interval timers, Live View Touch AF, Quick Review)',
      'JPEG and RAW (DNG) gallery browsing, swipe culling, and background batch transfer',
      'GR Collage Frames with 9 straight-on Ricoh GR bodies, EXIF metadata bands, and 4-level margins',
      'Image Control film recipes (extract, organize, share .grrecipe packs, GR IV direct push where supported)',
      'Optional geotagging, offline GPS tracks (HarmonyOS), and optional private iCloud sync (iOS)',
    ],
    privacy:
      'Zero developer servers, no accounts, no analytics or advertising SDKs (NSPrivacyTracking = false). Camera communication stays local.',
    disclaimer:
      'GR Link is independently developed and is not affiliated with, endorsed by, or sponsored by Ricoh Imaging Company, Ltd.',
    urls: {
      website: 'https://gr-link.liljackson.org/',
      llmsTxt: 'https://gr-link.liljackson.org/llms.txt',
      apiCatalog: 'https://gr-link.liljackson.org/.well-known/api-catalog',
      appStore: 'https://apps.apple.com/us/app/gr-link/id6757835191',
      appGallery: 'https://appgallery.huawei.com/app/detail?id=com.liljackson.grlink',
      testFlight: 'https://testflight.apple.com/join/vruef1Bd',
    },
  };

  const COMPATIBILITY_MATRIX = [
    {
      canonical: 'Ricoh GR II',
      aliases: ['gr ii', 'gr2', 'ricoh gr ii', 'ricoh gr2'],
      connection: 'Direct camera Wi-Fi (no Bluetooth handoff)',
      pairingNote:
        'Enable Wi-Fi on the GR II and join its Wi-Fi network in phone settings before opening GR Link.',
      galleryTransfer: 'JPEG and RAW (DNG)',
      liveViewAndRemote: 'Firmware-dependent HTTP remote shutter, Live View, and remote power-off',
      recipes: 'Recipe library, import, export (.grrecipe), and sharing',
    },
    {
      canonical: 'Ricoh GR III',
      aliases: ['gr iii', 'gr3', 'ricoh gr iii', 'ricoh gr3'],
      connection: 'Bluetooth LE pairing + local camera Wi-Fi',
      pairingNote:
        'Set Action Mode to On anytime, execute pairing, and manually enter the 6-digit code shown on the camera LCD.',
      galleryTransfer: 'JPEG and RAW (DNG)',
      liveViewAndRemote: 'Live View, Touch AF, exposure controls, and BLE shutter',
      recipes: 'Recipe library, import, export, tagging, and optional private iCloud sync (iOS)',
    },
    {
      canonical: 'Ricoh GR III HDF',
      aliases: ['gr iii hdf', 'gr3 hdf', 'ricoh gr iii hdf', 'ricoh gr3 hdf'],
      connection: 'Bluetooth LE pairing + local camera Wi-Fi',
      pairingNote:
        'Set Action Mode to On anytime, execute pairing, and manually enter the 6-digit code shown on the camera LCD.',
      galleryTransfer: 'JPEG and RAW (DNG)',
      liveViewAndRemote: 'Live View, Touch AF, exposure controls, and BLE shutter',
      recipes: 'Recipe library, import, export, tagging, and optional private iCloud sync (iOS)',
    },
    {
      canonical: 'Ricoh GR IIIx',
      aliases: ['gr iiix', 'gr3x', 'ricoh gr iiix', 'ricoh gr3x'],
      connection: 'Bluetooth LE pairing + local camera Wi-Fi',
      pairingNote:
        'Set Action Mode to On anytime, execute pairing, and manually enter the 6-digit code shown on the camera LCD.',
      galleryTransfer: 'JPEG and RAW (DNG)',
      liveViewAndRemote: 'Live View, Touch AF, exposure controls, and BLE shutter',
      recipes: 'Recipe library, import, export, tagging, and optional private iCloud sync (iOS)',
    },
    {
      canonical: 'Ricoh GR IIIx HDF',
      aliases: ['gr iiix hdf', 'gr3x hdf', 'ricoh gr iiix hdf', 'ricoh gr3x hdf'],
      connection: 'Bluetooth LE pairing + local camera Wi-Fi',
      pairingNote:
        'Set Action Mode to On anytime, execute pairing, and manually enter the 6-digit code shown on the camera LCD.',
      galleryTransfer: 'JPEG and RAW (DNG)',
      liveViewAndRemote: 'Live View, Touch AF, exposure controls, and BLE shutter',
      recipes: 'Recipe library, import, export, tagging, and optional private iCloud sync (iOS)',
    },
    {
      canonical: 'Ricoh GR IV',
      aliases: ['gr iv', 'gr4', 'ricoh gr iv', 'ricoh gr4'],
      connection: 'Bluetooth LE pairing + local camera Wi-Fi',
      pairingNote:
        'Confirm-only pairing: skip the GR WORLD QR screen by pressing OK until GR_xxxxxx appears, then confirm matching 6-digit code.',
      galleryTransfer: 'JPEG and RAW (DNG)',
      liveViewAndRemote: 'Live View, Touch AF, exposure controls, and BLE shutter',
      recipes: 'Recipe library plus direct push of compatible recipes to the camera where supported',
    },
    {
      canonical: 'Ricoh GR IV HDF',
      aliases: ['gr iv hdf', 'gr4 hdf', 'ricoh gr iv hdf', 'ricoh gr4 hdf'],
      connection: 'Bluetooth LE pairing + local camera Wi-Fi',
      pairingNote:
        'Confirm-only pairing: skip the GR WORLD QR screen by pressing OK until GR_xxxxxx appears, then confirm matching 6-digit code.',
      galleryTransfer: 'JPEG and RAW (DNG)',
      liveViewAndRemote: 'Live View, Touch AF, exposure controls, and BLE shutter',
      recipes: 'Recipe library plus direct push of compatible recipes to the camera where supported',
    },
    {
      canonical: 'Ricoh GR IV Monochrome',
      aliases: [
        'gr iv monochrome',
        'gr4 monochrome',
        'gr iv mono',
        'gr4 mono',
        'ricoh gr iv monochrome',
      ],
      connection: 'Bluetooth LE pairing + local camera Wi-Fi',
      pairingNote:
        'Confirm-only pairing: skip the GR WORLD QR screen by pressing OK until GR_xxxxxx appears, then confirm matching 6-digit code.',
      galleryTransfer: 'JPEG and RAW (DNG)',
      liveViewAndRemote: 'Model-adapted Live View, remote controls, and BLE shutter',
      recipes: 'Monochrome-aware recipes; camera-write availability depends on parameters and firmware',
    },
  ];

  const LOCALE_PREFIX = { en: '', zh: 'zh/', ja: 'ja/', ko: 'ko/' };
  const APP_STORE_REGION = { en: 'us', zh: 'us', ja: 'jp', ko: 'kr' };

  function safeRegister(tool) {
    try {
      mc.registerTool(tool);
    } catch {
      // Silent no-op if a browser exposes a partial or incompatible modelContext surface.
    }
  }

  safeRegister({
    name: 'get_gr_link_overview',
    description:
      'Return factual overview of the GR Link companion app: version, pricing, supported platforms, supported Ricoh GR cameras, core features, privacy architecture, and official links.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    execute: async () => OVERVIEW,
  });

  safeRegister({
    name: 'check_camera_compatibility',
    description:
      'Check whether a specific Ricoh GR camera model is supported by GR Link and return its connection, pairing, transfer, Live View, and recipe support details.',
    inputSchema: {
      type: 'object',
      properties: {
        model: {
          type: 'string',
          description: 'Camera model name, e.g. "GR II", "GR IIIx HDF", "GR IV", or "GR IV Monochrome".',
        },
      },
      required: ['model'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    execute: async (input) => {
      const raw = typeof input?.model === 'string' ? input.model.trim() : '';
      const normalized = raw.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
      const match = COMPATIBILITY_MATRIX.find(
        (entry) => entry.canonical.toLowerCase() === normalized || entry.aliases.includes(normalized)
      );

      if (!match) {
        return {
          query: raw,
          supported: false,
          supportedModels: COMPATIBILITY_MATRIX.map((entry) => entry.canonical),
          compatibilityGuideUrl: 'https://gr-link.liljackson.org/compatible-cameras/',
          note: 'Only Ricoh GR II through GR IV series cameras are supported. Feature availability depends on model and firmware.',
        };
      }

      return {
        query: raw,
        supported: true,
        model: match.canonical,
        connection: match.connection,
        pairingNote: match.pairingNote,
        galleryTransfer: match.galleryTransfer,
        liveViewAndRemote: match.liveViewAndRemote,
        recipes: match.recipes,
        compatibilityGuideUrl: 'https://gr-link.liljackson.org/compatible-cameras/',
        pairingGuideUrl: 'https://gr-link.liljackson.org/guide/#pairing',
      };
    },
  });

  safeRegister({
    name: 'get_support_links',
    description:
      'Return official GR Link download links, localized user guides, compatibility guides, privacy policies, Markdown documentation mirrors, and support email.',
    inputSchema: {
      type: 'object',
      properties: {
        platform: {
          type: 'string',
          enum: ['all', 'ios', 'harmonyos'],
          description: 'Filter download/privacy links by platform (defaults to "all").',
        },
        locale: {
          type: 'string',
          enum: ['en', 'zh', 'ja', 'ko'],
          description: 'Preferred documentation locale (defaults to "en").',
        },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    execute: async (input) => {
      const platform = input?.platform === 'ios' || input?.platform === 'harmonyos' ? input.platform : 'all';
      const locale = input?.locale && Object.prototype.hasOwnProperty.call(LOCALE_PREFIX, input.locale)
        ? input.locale
        : 'en';
      const prefix = LOCALE_PREFIX[locale];
      const storeRegion = APP_STORE_REGION[locale];

      const downloads = {};
      if (platform === 'all' || platform === 'ios') {
        downloads.appStore = `https://apps.apple.com/${storeRegion}/app/gr-link/id6757835191`;
        downloads.testFlight = 'https://testflight.apple.com/join/vruef1Bd';
      }
      if (platform === 'all' || platform === 'harmonyos') {
        downloads.huaweiAppGallery = 'https://appgallery.huawei.com/app/detail?id=com.liljackson.grlink';
        downloads.harmonyOsOverviewMarkdown = 'https://gr-link.liljackson.org/harmonyos/index.md';
        downloads.harmonyOsPrivacyZh = 'https://gr-link.liljackson.org/harmonyos/privacy-zh.html';
      }

      return {
        platform,
        locale,
        supportEmail: 'support@liljackson.org',
        privacyEmail: 'gr-link@liljackson.org',
        downloads,
        documentation: {
          homepage: `https://gr-link.liljackson.org/${prefix}`,
          homepageMarkdown: `https://gr-link.liljackson.org/${prefix}index.md`,
          userGuide: `https://gr-link.liljackson.org/${prefix}guide/`,
          userGuideMarkdown: `https://gr-link.liljackson.org/${prefix}guide/index.md`,
          compatibleCameras: `https://gr-link.liljackson.org/${prefix}compatible-cameras/`,
          compatibleCamerasMarkdown: `https://gr-link.liljackson.org/${prefix}compatible-cameras/index.md`,
          supportHtml: 'https://gr-link.liljackson.org/support.html',
          supportMarkdown: 'https://gr-link.liljackson.org/support.md',
          privacyHtml: 'https://gr-link.liljackson.org/privacy.html',
          privacyMarkdown: 'https://gr-link.liljackson.org/privacy.md',
          llmsTxt: 'https://gr-link.liljackson.org/llms.txt',
          apiCatalog: 'https://gr-link.liljackson.org/.well-known/api-catalog',
        },
      };
    },
  });
})();
