import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Native App-Huelle (iOS/Android) um die Lebenplus-Webapp.
 *
 * Die App laedt die online gestellte Webapp (Chat, Gruppen, Login, Premium
 * laufen weiter auf dem Server). Deshalb muss beim Synchronisieren die
 * oeffentliche Adresse gesetzt sein:
 *
 *   LEBENPLUS_URL=https://lebenplus.example.ch npm run app:sync
 *
 * Ohne Adresse zeigt die App nur die Offline-Seite aus mobile/www.
 */
const serverUrl = process.env.LEBENPLUS_URL?.replace(/\/+$/, "");

const config: CapacitorConfig = {
  appId: "ch.lebenplus.app",
  appName: "Lebenplus",
  webDir: "mobile/www",
  server: serverUrl
    ? {
        url: serverUrl,
        // Nur fuer lokale Tests ueber http (z. B. http://192.168.178.35:3000).
        cleartext: serverUrl.startsWith("http://"),
        errorPath: "index.html",
      }
    : undefined,
  backgroundColor: "#0c0b09",
  // Daran erkennt der Server die App (src/lib/native-request.ts): dort wird
  // kein Kaufweg fuer Premium gezeigt.
  appendUserAgent: "LebenplusApp/1",
  ios: { contentInset: "automatic" },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: "#0c0b09",
      showSpinner: false,
    },
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
  },
};

export default config;
