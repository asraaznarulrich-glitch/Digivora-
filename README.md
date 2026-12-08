# DIGIVORA TYCOON — 3D Real Estate Development & Property Selling Simulator

DIGIVORA TYCOON is a 3D real estate development and property selling simulator built with **React 19**, **TypeScript**, **Three.js**, **Tailwind CSS v4**, and **Vite PWA**. Players purchase land parcels directly in a 3D city, design and customize buildings (dimensions, colors, facades, finishes, orientation), fund 2-stage construction, list completed properties on the market, negotiate virtual buyer offers, and reinvest profits into larger developments.

---

## 1. Architecture Overview

- **UI & Simulation Shell (`src/App.tsx`, `src/components/`)**:
  - React HUD overlays (`TopHud`, `BuildDock`, `BuildingInspector`, `ManagementModals`, `TutorialOverlay`, `PWAInstallButton`, `OfflineIndicator`) cleanly decoupled from the WebGL mount container.
  - 250ms simulation loop handling 2-stage construction progress, rotating market demand trends, timed virtual buyer offers, XP/leveling, daily & career contracts, sales ledger tracking, and automatic local persistence.
- **3D Rendering Engine (`src/components/CityViewport.tsx`, `src/three/`)**:
  - Stylized 3D city with 16 interactive purchasable parcels (`FOR SALE` posts), 7 customizable architectural property classes (`Modern House` through `Grand Hotel`), real-time 3D customization preview, rising construction + scaffolding, Central Plaza fountain, animated traffic, clouds, night starfield, dynamic day/night lighting cycle, and 3D coin burst feedback.
  - Adaptive performance pipeline for low-end Android devices and software WebGL environments.
- **Real Estate Economy & Catalog (`src/data/catalog.ts`, `src/services/economy.ts`)**:
  - Real capital & ROI economy (`STARTING_CAPITAL = 25,000`), parcel land prices & district prestige multipliers, width/height/color/facade/finish customization multipliers, listing strategies (`quick`, `market`, `premium`), daily contracts, 10 career deals, and 10 milestones.
- **Hardened Local Storage (`src/services/storage.ts`)**:
  - Checksum-verified `SaveEnvelope` (`schemaVersion: 3`) with strict schema sanitization, prototype-pollution protection, backward-compatible migration from legacy `v1` saves (`digivora_tycoon_save_v1`), and signed JSON backup Export/Import.
- **Future Commercial Service Boundaries (`src/services/commercial/`)**:
  - Typed adapter interfaces (`CloudSyncAdapter`, `RewardedAdAdapter`, `IapAdapter`) defaulting to honest `local-only` / disabled implementations in `registry.ts`.

---

## 2. Build, Type-Check & Local Testing

### Prerequisites
- **Node.js 20+** (or **Bun 1.3+**)
- Modern Chromium/Firefox/Safari browser with WebGL2 support

### Commands
```bash
# Install dependencies
npm install

# Run TypeScript type check
npm run lint

# Start local development server (port 3000, PWA dev service worker enabled)
npm run dev

# Build production bundle + Workbox service worker + manifest
npm run build

# Preview production build locally
npm run preview
```

### Browser & Device Testing Checklist
- **Desktop (Chrome, Edge, Firefox, Safari)**:
  - Verify 60fps orbit/pan/zoom (`Drag`, `Right-Drag`, `Scroll`), keyboard shortcuts (`Esc`, `H`, `C`), and WebGL context restore.
  - Verify PWA install prompt appears in Chromium address bar / Title Screen / Settings when served over `localhost` or HTTPS.
- **Android Mobile (Chrome / Samsung Internet / TWA)**:
  - Connect an Android device via USB (`adb devices`) and open `chrome://inspect` to profile FPS, GPU memory, and touch responsiveness.
  - Confirm canvas panning/pinch-zoom work smoothly while modal/dock scroll containers (`.digivora-scroll`) scroll independently.
  - Switch away from the browser tab and return to verify `AudioContext` suspends/resumes cleanly, 3D rendering pauses when hidden, and save state flushes immediately on `visibilitychange` / `pagehide`.
- **iOS Safari**:
  - Verify `Install on iOS` modal displays Share -> Add to Home Screen instructions, and `apple-touch-icon.png` loads properly.

---

## 3. Performance & Compatibility Optimizations

- **Device-Adaptive WebGL Scaling (`src/components/CityViewport.tsx`)**:
  - Detects low-core/low-memory mobile devices (`hardwareConcurrency <= 4`, `deviceMemory <= 4`, or small touch viewports) and limits pixel ratio to `1.25` (max `2` on high-DPI desktop), reduces shadow map size from `2048` to `1024`, switches to `PCFShadowMap`, disables expensive `MeshPhysicalMaterial.transmission` on glass, and lowers particle counts.
  - Detects software WebGL renderers (`SwiftShader`, `llvmpipe`) and disables shadows/antialiasing while pacing frames via `gl.fenceSync` so UI remains responsive.
- **Visibility-Aware Resource Pacing**:
  - Both Three.js rendering and Web Audio suspend automatically when `document.hidden === true`, saving battery and CPU on mobile devices.
- **Dirty-Flagged Scene Sync & Chunk Splitting**:
  - Building mesh reconciliation runs only when building/selection state changes rather than every animation frame.
  - `vite.config.ts` splits `three` (`vendor-three`) and React/UI (`vendor-ui`) into dedicated cacheable chunks.

---

## 4. Secure Save-Data Architecture

- **Checksummed Envelope (`src/services/storage.ts`)**:
  - Saves are stored under `digivora_tycoon_save_v1` wrapped in `{ schemaVersion: 2, checksum, updatedAt, data }`, verified via a deterministic 64-bit FNV-1a checksum (`computeSaveChecksum`).
  - Legacy `v1` un-enveloped saves are automatically recognized, sanitized, and upgraded seamlessly without data loss.
- **Strict Input & Schema Sanitization**:
  - `sanitizeSaveState()` validates every field against explicit type, finite-number, range, and catalog allowlists (`BUILDING_BY_TYPE`, `PLOT_BY_ID`, `MISSIONS`, `DAILY_MISSIONS`, `ACHIEVEMENTS`), preventing `NaN` propagation, duplicate plot occupancy, out-of-range levels, or prototype pollution.
- **Portable Backups**:
  - Players can export and import checksum-verified JSON city backups from **Settings -> Save Integrity & App Services**.
- **Commercial Launch Recommendation (Server Authority)**:
  - Client-side `localStorage` and FNV-1a checksums protect against accidental corruption and casual edits, not determined client-side memory/storage modification. Once real-money IAPs or competitive leaderboards are enabled, move currency balances, purchase entitlements, and ad reward grants to a **server-authoritative backend**.

---

## 5. Deployment Guide

1. **Build**: Run `npm run build` to output static production assets into `dist/` (including `manifest.webmanifest`, `sw.js`, Workbox runtime, and split vendor chunks).
2. **Hosting Requirements**:
   - Serve over **HTTPS** (mandatory for Service Workers, PWA installation, and Digital Goods / Payment APIs).
   - Configure SPA fallback routing (`/* -> /index.html` with `200`).
3. **Recommended HTTP Caching & Security Headers**:
   - `sw.js` and `manifest.webmanifest`: `Cache-Control: no-cache, must-revalidate` so updates propagate immediately.
   - `/assets/*` (content-hashed JS/CSS): `Cache-Control: public, max-age=31536000, immutable`.
   - Set `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and a Content Security Policy allowing `'self'` + `https://fonts.googleapis.com` / `https://fonts.gstatic.com`.
4. **Android Google Play Distribution (Optional)**:
   - Wrap the deployed HTTPS PWA URL using **Bubblewrap** (`@bubblewrap/cli`) as a **Trusted Web Activity (TWA)** with verified Digital Asset Links (`/.well-known/assetlinks.json`).

---

## 6. Future Commercial Features: Required External Services & Configuration

The current MVP uses **virtual currency only** and deliberately avoids fake ads or fake payments. The interfaces in `src/services/commercial/types.ts` and `src/services/commercial/registry.ts` define where external services plug in:

| Commercial Feature | Current Status | External Services & Configuration Required |
|---|---|---|
| **Cloud Synchronization** | `Local-Only` (`LocalOnlyCloudSyncAdapter`) | 1. Authentication provider (e.g., Firebase Auth / OAuth / Sign in with Apple & Google).<br>2. Cloud database (e.g., Firestore, Cloud SQL, or Supabase) storing `SaveEnvelope` per user UID.<br>3. Server-side conflict resolution policy (`updatedAt` / monotonic revision check) and `VITE_CLOUD_SYNC_PROVIDER` config. |
| **Rewarded Advertising** | `Disabled` (`DisabledRewardedAdAdapter`) | 1. Approved ad network account & placement IDs (e.g., **Google AdSense H5 Games Ads** for web, or **Google AdMob** via Android TWA/Capacitor).<br>2. **Server-Side Verification (SSV)** callback endpoint verifying the ad network's cryptographic signature before granting coins or boosts.<br>3. Consent Management Platform (CMP / GDPR / CCPA) and `VITE_AD_NETWORK_APP_ID`. |
| **Optional In-App Purchases** | `Disabled` (`DisabledIapAdapter`) | 1. Merchant/store account (**Google Play Billing** via TWA **Digital Goods API** + Payment Request API for Android Play Store, or **Stripe Checkout** for web).<br>2. Backend **receipt/webhook verification endpoint** + durable entitlement ledger (never trust client-side purchase success callbacks alone).<br>3. `VITE_IAP_PROVIDER` and server-side private billing keys kept strictly in server `process.env`. |
