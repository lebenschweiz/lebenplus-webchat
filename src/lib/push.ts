import { connect } from "node:http2";
import { createPrivateKey, sign } from "node:crypto";
import { db } from "./db";

/**
 * Push-Nachrichten an die native App.
 *
 * Die App meldet nach der Anmeldung ihr Geraete-Token (POST /api/push). Senden
 * laeuft auf dem iPhone direkt ueber Apples Push-Dienst (APNs, HTTP/2, ohne
 * Dependency). Android-Tokens werden schon gespeichert; fuers Senden an Android
 * braucht es noch ein Firebase-Projekt (FCM), das ist noch nicht eingerichtet.
 *
 * Env fuer iPhone-Push (aus dem Apple-Entwicklerkonto, Keys):
 * - APNS_KEY_ID, APNS_TEAM_ID, APNS_PRIVATE_KEY (Inhalt der .p8-Datei mit
 *   "Apple Push Notifications service"; derselbe Schluessel wie fuer
 *   Sign in with Apple geht, wenn beide Dienste darauf aktiviert sind)
 * - APNS_TOPIC: Bundle-ID der App (Standard ch.lebenplus.app)
 * - APNS_SANDBOX=1 fuer Builds direkt aus Xcode (Entwicklung); TestFlight
 *   und App Store nutzen den normalen Dienst.
 */

db.exec(`
  CREATE TABLE IF NOT EXISTS push_devices (
    token      TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL,
    platform   TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_push_devices_user ON push_devices(user_id);
`);

export type PushPlatform = "ios" | "android";

export function isPushPlatform(value: unknown): value is PushPlatform {
  return value === "ios" || value === "android";
}

export function isPushToken(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9:_\-.]{20,4096}$/.test(value);
}

/** Geraet dem angemeldeten Konto zuordnen (ein Geraet gehoert immer nur einem Konto). */
export function registerDevice(userId: string, token: string, platform: PushPlatform): void {
  db.prepare(
    `INSERT INTO push_devices (token, user_id, platform, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(token) DO UPDATE SET user_id = excluded.user_id, platform = excluded.platform, updated_at = excluded.updated_at`,
  ).run(token, userId, platform, new Date().toISOString());
}

export function unregisterDevice(token: string): void {
  db.prepare("DELETE FROM push_devices WHERE token = ?").run(token);
}

export function deleteDevicesOfUser(userId: string): void {
  db.prepare("DELETE FROM push_devices WHERE user_id = ?").run(userId);
}

export function deviceCounts(): { ios: number; android: number } {
  const rows = db.prepare("SELECT platform, COUNT(*) AS n FROM push_devices GROUP BY platform").all() as {
    platform: string;
    n: number;
  }[];
  return {
    ios: rows.find((r) => r.platform === "ios")?.n ?? 0,
    android: rows.find((r) => r.platform === "android")?.n ?? 0,
  };
}

export function apnsEnabled(): boolean {
  return Boolean(process.env.APNS_KEY_ID && process.env.APNS_TEAM_ID && process.env.APNS_PRIVATE_KEY);
}

// APNs erlaubt ein Token pro Stunde neu zu signieren, nicht oefter als alle 20 Minuten.
let cachedJwt: { token: string; at: number } | null = null;

function apnsJwt(): string {
  const now = Math.floor(Date.now() / 1000);
  if (cachedJwt && now - cachedJwt.at < 45 * 60) return cachedJwt.token;
  const header = Buffer.from(JSON.stringify({ alg: "ES256", kid: process.env.APNS_KEY_ID })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ iss: process.env.APNS_TEAM_ID, iat: now })).toString("base64url");
  const key = createPrivateKey(process.env.APNS_PRIVATE_KEY!.replace(/\\n/g, "\n"));
  const signature = sign("sha256", Buffer.from(`${header}.${payload}`), { key, dsaEncoding: "ieee-p1363" });
  cachedJwt = { token: `${header}.${payload}.${signature.toString("base64url")}`, at: now };
  return cachedJwt.token;
}

export interface PushMessage {
  title: string;
  body: string;
  /** Pfad in der App, der beim Antippen geoeffnet wird, z. B. /gruppen/jobs. */
  path?: string;
}

export interface PushResult {
  sent: number;
  failed: number;
  /** Android-Geraete, die mangels Firebase nicht erreicht wurden. */
  skipped: number;
}

/** Schickt eine Nachricht an alle Geraete (oder nur an die eines Kontos). */
export async function sendPush(message: PushMessage, onlyUserId?: string): Promise<PushResult> {
  const devices = (
    onlyUserId
      ? db.prepare("SELECT token, platform FROM push_devices WHERE user_id = ?").all(onlyUserId)
      : db.prepare("SELECT token, platform FROM push_devices").all()
  ) as { token: string; platform: string }[];

  const ios = devices.filter((d) => d.platform === "ios").map((d) => d.token);
  const result: PushResult = { sent: 0, failed: 0, skipped: devices.length - ios.length };
  if (!ios.length) return result;
  if (!apnsEnabled()) {
    result.skipped += ios.length;
    return result;
  }

  const host = process.env.APNS_SANDBOX === "1" ? "https://api.sandbox.push.apple.com" : "https://api.push.apple.com";
  const topic = process.env.APNS_TOPIC || "ch.lebenplus.app";
  const body = JSON.stringify({
    aps: { alert: { title: message.title, body: message.body }, sound: "default" },
    path: message.path ?? "/",
  });

  const session = connect(host);
  session.on("error", (error) => console.error("APNs-Verbindung:", error));
  try {
    for (const token of ios) {
      const status = await new Promise<{ code: number; reason: string }>((resolve) => {
        const request = session.request({
          ":method": "POST",
          ":path": `/3/device/${token}`,
          authorization: `bearer ${apnsJwt()}`,
          "apns-topic": topic,
          "apns-push-type": "alert",
          "apns-priority": "10",
          "content-type": "application/json",
        });
        let code = 0;
        let data = "";
        request.setEncoding("utf8");
        request.on("response", (headers) => (code = Number(headers[":status"])));
        request.on("data", (chunk) => (data += chunk));
        request.on("end", () => resolve({ code, reason: data }));
        request.on("error", (error) => resolve({ code: 0, reason: String(error) }));
        request.end(body);
      });
      if (status.code === 200) {
        result.sent++;
      } else {
        result.failed++;
        // App geloescht oder Token ungueltig: nicht mehr anschreiben.
        if (status.code === 410 || /BadDeviceToken|Unregistered/.test(status.reason)) unregisterDevice(token);
        else console.error(`APNs ${status.code}: ${status.reason}`);
      }
    }
  } finally {
    session.close();
  }
  return result;
}
