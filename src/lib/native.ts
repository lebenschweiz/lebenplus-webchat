"use client";

import { Capacitor } from "@capacitor/core";

/**
 * Hilfen fuer die native App-Huelle (Capacitor). Im normalen Browser sind
 * alle Funktionen wirkungslos, die Webapp verhaelt sich dort wie bisher.
 */

/** URL-Schema, ueber das Browser und Login-Mail zurueck in die App springen. */
export const APP_SCHEME = "ch.lebenplus.app";

const SECRET_KEY = "lp_app_login_secret";

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

function base64url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Geheimnis fuer einen Login aus der App, als SHA-256-Wert fuer den Server.
 * Das Geheimnis selbst bleibt in der App (siehe lib/auth/accounts.ts). Ein
 * vorhandenes wird weiterverwendet, damit ein bereits verschickter
 * Login-Link gueltig bleibt, wenn die Loginseite neu laedt.
 */
export async function appLoginChallenge(): Promise<string> {
  let secret = localStorage.getItem(SECRET_KEY);
  if (!secret) {
    secret = base64url(crypto.getRandomValues(new Uint8Array(32)));
    localStorage.setItem(SECRET_KEY, secret);
  }
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return base64url(new Uint8Array(digest));
}

export function appLoginSecret(): string | null {
  return localStorage.getItem(SECRET_KEY);
}

