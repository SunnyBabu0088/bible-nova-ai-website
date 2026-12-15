export interface TestimonialItem {
  id: string;
  quote: string;
  author: string;
  role?: string;
}

export interface SocialLinkItem {
  id: 'youtube' | 'instagram' | 'x' | 'github';
  label: string;
  url: string;
}

const env = import.meta.env;

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return value.toLowerCase() === 'true';
}

function cleanString(value: string | undefined): string {
  return (value ?? '').trim();
}

export const siteConfig = {
  brandName: 'Bible Nova AI',
  tagline: 'Your Personal Bible Study Companion.',
  siteUrl: cleanString(env.VITE_SITE_URL) || 'https://biblenovaai.website',

  // Christmas Banner configuration (set VITE_SHOW_CHRISTMAS_BANNER=false to disable after season)
  christmasBanner: {
    enabled: parseBoolean(env.VITE_SHOW_CHRISTMAS_BANNER, true),
    message: 'Merry Christmas! 🎄 Celebrate the birth of Jesus Christ with Bible Nova AI.',
  },

  // Configurable Download URLs (defaults to local public/downloads/biblenova-ai.apk)
  downloads: {
    APP_DISPLAY_NAME: 'BibleNova AI',
    ANDROID_APK_URL: cleanString(env.VITE_ANDROID_APK_URL) || '/downloads/biblenova-ai.apk',
    ANDROID_APK_FILENAME: 'BibleNova-AI.apk',
    ANDROID_APK_VERSION: cleanString(env.VITE_ANDROID_APK_VERSION) || 'v1.0.1',
    ANDROID_APK_SIZE: cleanString(env.VITE_ANDROID_APK_SIZE),
    ANDROID_MIN_OS: cleanString(env.VITE_ANDROID_MIN_OS) || 'Android 8.0+',
    ANDROID_APK_SHA256:
      cleanString(env.VITE_ANDROID_APK_SHA256) ||
      '89F2334C05F017A8940F997134322A275661AE985ADBC990630ED3B62FE2F60B',

    PWA_URL: cleanString(env.VITE_PWA_URL),

    PLAY_STORE_URL: cleanString(env.VITE_PLAY_STORE_URL),
    // Only triggers countdown when set to a valid future ISO timestamp
    PLAY_STORE_LAUNCH_DATE: cleanString(env.VITE_PLAY_STORE_LAUNCH_DATE),
  },

  // Contact & Notification integrations
  contact: {
    formEndpoint: cleanString(env.VITE_CONTACT_FORM_ENDPOINT),
    notifyEndpoint: cleanString(env.VITE_NOTIFY_ENDPOINT),
    officialEmail: cleanString(env.VITE_CONTACT_EMAIL) || 'support@biblenovaai.website',
  },

  // Only populated social links are rendered
  socialLinks: (
    [
      { id: 'youtube', label: 'YouTube', url: cleanString(env.VITE_SOCIAL_YOUTUBE) },
      { id: 'instagram', label: 'Instagram', url: cleanString(env.VITE_SOCIAL_INSTAGRAM) },
      { id: 'x', label: 'X (Twitter)', url: cleanString(env.VITE_SOCIAL_X) },
      { id: 'github', label: 'GitHub', url: cleanString(env.VITE_SOCIAL_GITHUB) },
    ] satisfies SocialLinkItem[]
  ).filter((item) => Boolean(item.url)),

  // Google AdSense configuration (slot IDs stay empty until ad units are created after approval)
  adsense: {
    ADSENSE_PUBLISHER_ID: cleanString(env.VITE_ADSENSE_PUBLISHER_ID) || 'ca-pub-7053398139042366',
    ADSENSE_SLOT_HOME: cleanString(env.VITE_ADSENSE_SLOT_HOME),
    ADSENSE_SLOT_FEATURES: cleanString(env.VITE_ADSENSE_SLOT_FEATURES),
    ADSENSE_SLOT_DOWNLOAD: cleanString(env.VITE_ADSENSE_SLOT_DOWNLOAD),
    ADSENSE_SLOT_ABOUT: cleanString(env.VITE_ADSENSE_SLOT_ABOUT),
  },

  // Google Analytics 4 & Google Tag Manager configuration
  analytics: {
    measurementId: cleanString(env.VITE_GA_MEASUREMENT_ID) || 'G-WW3FS715V7',
    streamId: '16548920876',
    gtmContainerId: cleanString(env.VITE_GTM_CONTAINER_ID) || 'GTM-TVK4NGKB',
  },

  // Genuine testimonials only. Keep empty when none are verified.
  testimonials: [] as TestimonialItem[],
} as const;
