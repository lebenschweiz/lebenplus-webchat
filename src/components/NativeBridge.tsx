"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { APP_SCHEME, isNativeApp } from "@/lib/native";

/**
 * Nur in der nativen App aktiv: nimmt Links wie
 * ch.lebenplus.app://login?token=…&next=… entgegen (nach Google-Login im
 * System-Browser oder aus der Login-Mail) und meldet in der App an.
 */
export default function NativeBridge() {
  const router = useRouter();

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
