import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Native App-Huelle (iOS/Android) um die Lebenplus-Webapp.
 *
 * Die App laedt die online gestellte Webapp (Chat, Gruppen, Login, Premium
 * laufen weiter auf dem Server). Deshalb muss beim Synchronisieren die
 * oeffentliche Adresse stimmen. Standard ist https://app.lebenplus-community.ch,
 * fuer Tests laesst sie sich ueberschreiben:
 *
 *   LEBENPLUS_URL=http://192.168.178.35:3000 npm run app:sync
 */
const serverUrl = (process.env.LEBENPLUS_URL || "https://app.lebenplus-community.ch").replace(/\/+$/, "");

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
  ios: { contentInset: "automatic" },
};

export default config;
