"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { APP_SCHEME, isNativeApp } from "@/lib/native";

const PUSH_TOKEN_KEY = "lp_push_token";

/**
 * Push-Nachrichten: vorerst nur auf dem iPhone. Unter Android braucht das
 * Plugin ein Firebase-Projekt (google-services.json), sonst stuerzt die App
 * beim Registrieren ab.
 */
function pushSupported(): boolean {
  return isNativeApp() && Capacitor.getPlatform() === "ios";
}

/** Nur relative Pfade aus einer Push-Nachricht oeffnen. */
function safePath(value: unknown): string | null {
  return typeof value === "string" && /^\/(?!\/|\\)/.test(value) ? value : null;
}

/**
 * Nur in der nativen App aktiv: nimmt Links wie
 * ch.lebenplus.app://login?token=…&next=… entgegen (nach Google-Login im
 * System-Browser oder aus der Login-Mail) und meldet in der App an.
 */
export default function NativeBridge({ loggedIn }: { loggedIn: boolean }) {
  const router = useRouter();

  // Push: nach der Anmeldung um Erlaubnis fragen und das Geraet melden,
  // nach dem Abmelden wieder austragen.
  useEffect(() => {
    if (!pushSupported()) return;

    if (!loggedIn) {
      const old = localStorage.getItem(PUSH_TOKEN_KEY);
      if (old) {
        localStorage.removeItem(PUSH_TOKEN_KEY);
        void fetch("/api/push", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: old }) }).catch(() => {});
      }
      return;
    }

    const registration = PushNotifications.addListener("registration", ({ value }) => {
      localStorage.setItem(PUSH_TOKEN_KEY, value);
      void fetch("/api/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: value, platform: Capacitor.getPlatform() }),
      }).catch(() => {});
    });
    const tapped = PushNotifications.addListener("pushNotificationActionPerformed", ({ notification }) => {
      const path = safePath((notification.data as { path?: unknown } | undefined)?.path);
      if (path) router.push(path);
    });

    void (async () => {
      let { receive } = await PushNotifications.checkPermissions();
      if (receive === "prompt" || receive === "prompt-with-rationale") {
        receive = (await PushNotifications.requestPermissions()).receive;
      }
      if (receive === "granted") await PushNotifications.register();
    })().catch(() => {});

    return () => {
      void registration.then((l) => l.remove());
      void tapped.then((l) => l.remove());
    };
  }, [loggedIn, router]);

  useEffect(() => {
    if (!isNativeApp()) return;

    const listener = App.addListener("appUrlOpen", ({ url }) => {
      let parsed: URL;
      try {
        parsed = new URL(url);
      } catch {
        return;
      }
      if (parsed.protocol !== `${APP_SCHEME}:` || parsed.hostname !== "login") return;
      const token = parsed.searchParams.get("token");
      if (!token) return;
      const next = parsed.searchParams.get("next") ?? "/";
      void Browser.close().catch(() => {});
      const target = new URLSearchParams({ token, next, auto: "1" });
      router.push(`/login/bestaetigen?${target}`);
    });

    // Android-Zuruecktaste: im Verlauf zurueck statt die App zu schliessen.
    const back = App.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack) window.history.back();
      else void App.minimizeApp();
    });

    return () => {
      void listener.then((l) => l.remove());
      void back.then((l) => l.remove());
    };
  }, [router]);

  return null;
}
