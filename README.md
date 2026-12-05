# Bible Nova AI — Official Website

**Tagline:** *Your Personal Bible Study Companion.*

Official production web platform for **Bible Nova AI**, built with React, TypeScript, Vite, Tailwind CSS, and full Progressive Web App (PWA) & Vercel deployment support.

---

## Features & Pages

- **7 Dedicated Pages:** Home (`/`), About Us (`/about`), Features (`/features`), Download (`/download`), Contact (`/contact`), Privacy Policy (`/privacy`), and Terms & Conditions (`/terms`)
- **Configurable Christmas Special Banner:** Seasonal banner with gentle snowfall, golden lights, and persistent dismiss state (`VITE_SHOW_CHRISTMAS_BANNER`)
- **Interactive Product UI Previews & Lightbox:** Honest, high-craft interface previews for Telugu & English parallel reading, AI Bible Assistant, Voice Reading, Voice Search, Bookmarks & Notes, and Language Selection
- **Google Play Store Announcement Modal:** Configurable Play Store URL, optional launch countdown (shown only when a valid future ISO date is set), and persistent dismissal with re-open option
- **Genuine PWA Support:** Valid `manifest.webmanifest`, generated PNG icons, `sw.js` service worker, `offline.html` fallback, and live `beforeinstallprompt` detection
- **Vercel Ready:** Includes `vercel.json` with SPA route rewrites, `.apk` MIME/download headers, and security headers

---

## Getting Started

### Prerequisites

- Node.js 20+ (tested on Node v24)
- npm 10+

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

### Type-Check & Production Build

```bash
npm run lint
npm run build
```

### Preview Production Build Locally

```bash
npm run preview
```

---

## Environment Variables

Copy `.env.example` to `.env.local` (for local development) or configure these variables in your Vercel Project Settings:

| Variable | Description | Default |
| --- | --- | --- |
| `VITE_SITE_URL` | Canonical production URL | `https://biblenova.ai` |
| `VITE_SHOW_CHRISTMAS_BANNER` | Set `"false"` after Christmas to hide the top banner | `true` |
| `VITE_ANDROID_APK_URL` | Direct URL to signed APK (displays *Coming Soon* when blank) | `""` |
| `VITE_ANDROID_APK_VERSION` | Verified release version (shown only when APK URL is set) | `""` |
| `VITE_ANDROID_APK_SIZE` | Verified APK file size (e.g. `24.5 MB`) | `""` |
| `VITE_ANDROID_MIN_OS` | Minimum Android OS compatibility (e.g. `Android 8.0+`) | `""` |
| `VITE_ANDROID_APK_SHA256` | Verified SHA-256 checksum for APK integrity | `""` |
| `VITE_PWA_URL` | External PWA URL (leave blank to install this site as PWA) | `""` |
| `VITE_PLAY_STORE_URL` | Google Play Store listing URL (leave blank while Coming Soon) | `""` |
| `VITE_PLAY_STORE_LAUNCH_DATE` | Optional ISO-8601 future launch date for countdown timer | `""` |
| `VITE_CONTACT_FORM_ENDPOINT` | Backend or form endpoint for `/contact` submissions | `""` |
| `VITE_NOTIFY_ENDPOINT` | Optional dedicated endpoint for Play Store launch signups | `""` |
| `VITE_CONTACT_EMAIL` | Official public support email address | `""` |
| `VITE_SOCIAL_YOUTUBE` | Official YouTube channel URL | `""` |
| `VITE_SOCIAL_INSTAGRAM` | Official Instagram profile URL | `""` |
| `VITE_SOCIAL_X` | Official X (Twitter) profile URL | `""` |
| `VITE_SOCIAL_GITHUB` | Official GitHub URL | `""` |

---

## Android APK Configuration

1. Place your signed release APK inside `public/downloads/` (for example, `public/downloads/biblenova-v1.0.0.apk`) or host it on GitHub Releases / CDN.
2. Set `VITE_ANDROID_APK_URL=/downloads/biblenova-v1.0.0.apk` (or the full HTTPS URL).
3. Populate `VITE_ANDROID_APK_VERSION`, `VITE_ANDROID_APK_SIZE`, `VITE_ANDROID_MIN_OS`, and `VITE_ANDROID_APK_SHA256` with verified build values.
4. `vercel.json` automatically serves `.apk` files with `Content-Type: application/vnd.android.package-archive` and `Content-Disposition: attachment` so Android devices download the package reliably.

---

## PWA Installation Details

- **Manifest:** `public/manifest.webmanifest`
- **Service Worker:** `public/sw.js` (precaches app shell & `public/offline.html` fallback; excludes `.apk` binaries from interception)
- **Icons:** `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/icon-maskable-512.png`, `public/icons/apple-touch-icon.png`
- **Install Detection:** `src/hooks/usePwaInstall.ts` listens for `beforeinstallprompt` and `appinstalled`, checks standalone mode, and provides browser-specific instructions when native prompt is unavailable (such as iOS Safari).

---

## Deploying to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket (or run `npx vercel`).
2. Import the project into Vercel:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add your desired `VITE_*` environment variables in Vercel Project Settings.
4. Deploy. All routes (`/about`, `/features`, `/download`, `/contact`, `/privacy`, `/terms`) resolve cleanly on direct navigation and browser refresh via `vercel.json`.
