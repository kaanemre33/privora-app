import type { CapacitorConfig } from "@capacitor/cli";

/*
 * ── Google Sign-In serverClientId ───────────────────────────────────────────
 * Replace the placeholder below with your actual Web OAuth 2.0 Client ID from
 * Google Cloud Console (APIs & Services → Credentials).
 *
 * Required steps in Google Cloud Console:
 *   1. Create OAuth 2.0 Client ID → Application type: "Web application"
 *      → This gives you the serverClientId used here.
 *   2. Create OAuth 2.0 Client ID → Application type: "Android"
 *      → Package name: com.privora.app
 *      → SHA-1: run  `keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android`
 *        or for release: use your release keystore.
 * ────────────────────────────────────────────────────────────────────────────
 */
const GOOGLE_WEB_CLIENT_ID =
  (process.env.VITE_GOOGLE_CLIENT_ID ?? "") ||
  "YOUR_WEB_CLIENT_ID.apps.googleusercontent.com";

const config: CapacitorConfig = {
  appId: "com.privora.app",
  appName: "Privora",
  webDir: "dist",
  plugins: {
    GoogleAuth: {
      scopes: ["profile", "email"],
      serverClientId: GOOGLE_WEB_CLIENT_ID,
      forceCodeForRefreshToken: true,
    },
  },
};

export default config;
