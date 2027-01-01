"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Browser } from "@capacitor/browser";
import { appLoginChallenge, appLoginSecret, APP_SCHEME, isNativeApp } from "@/lib/native";
import { useT } from "./LangProvider";

/**
 * "Mit Google anmelden" bzw. "Mit Apple anmelden". Google verbietet den
 * Login in eingebetteten WebViews, deshalb oeffnet die App beide im
 * System-Browser.
 */
export function GoogleLoginLink(props: { next: string; className: string; children: React.ReactNode }) {
  return <ProviderLoginLink provider="google" {...props} />;
}

export function AppleLoginLink(props: { next: string; className: string; children: React.ReactNode }) {
  return <ProviderLoginLink provider="apple" {...props} />;
}

function ProviderLoginLink({
  provider,
  next,
  className,
  children,
}: {
  provider: "google" | "apple";
  next: string;
  className: string;
  children: React.ReactNode;
}) {
  const href = `/api/auth/${provider}?next=${encodeURIComponent(next)}`;

  async function onClick(event: React.MouseEvent) {
    if (!isNativeApp()) return;
    event.preventDefault();
    const challenge = await appLoginChallenge();
    const url = new URL(href, window.location.origin);
    url.searchParams.set("app", challenge);
    await Browser.open({ url: url.toString(), presentationStyle: "popover" });
  }

  return (
    <a href={href} onClick={onClick} className={className}>
      {children}
    </a>
  );
}

/**
 * Verstecktes Formularfeld fuer "Login-Link schicken": In der App bindet es
 * den Link an diese App, damit er aus der Mail zurueck in die App fuehrt.
 */
export function AppChallengeInput() {
  const [challenge, setChallenge] = useState("");
  useEffect(() => {
    if (isNativeApp()) void appLoginChallenge().then(setChallenge);
  }, []);
  return challenge ? <input type="hidden" name="app" value={challenge} /> : null;
}

/**
 * Knoepfe auf der Bestaetigungsseite.
 * - In der App: Geheimnis mitschicken (und bei auto=1 gleich absenden).
 * - Im Browser, Link aber aus der App angefordert: zurueck in die App springen.
 */
export function ConfirmLogin({
  token,
  next,
  fromApp,
  auto,
  buttonClass,
  secondaryClass,
}: {
  token: string;
  next: string;
  fromApp: boolean;
  auto: boolean;
  buttonClass: string;
  secondaryClass: string;
}) {
  const form = useRef<HTMLFormElement>(null);
  const t = useT();
  // null waehrend des Server-Renderings, danach true/false.
  const native = useSyncExternalStore(subscribeNever, isNativeApp, () => null);
  // Nur der Rueckweg aus Browser/Mail (auto=1) traegt einen an die App gebundenen Token.
  const secret = useSyncExternalStore(
    subscribeNever,
    () => (native && auto ? (appLoginSecret() ?? "") : ""),
    () => "",
  );

  useEffect(() => {
    if (native && auto && secret) form.current?.requestSubmit();
  }, [native, auto, secret]);

  const appLink = `${APP_SCHEME}://login?${new URLSearchParams({ token, next })}`;

  if (native === false && fromApp) {
    return (
      <>
        <a href={appLink} className={buttonClass}>
          {t("In der Lebenplus-App öffnen")}
        </a>
        <p className="mt-4 text-xs text-faint">
          {t("Du hast den Link in der App angefordert, deshalb funktioniert er nur dort. Öffne ihn auf dem Handy, auf dem Lebenplus installiert ist.")}
        </p>
      </>
    );
  }

  return (
    <form ref={form} action="/api/auth/verify" method="post">
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="next" value={next} />
      {secret && <input type="hidden" name="appSecret" value={secret} />}
      <button type="submit" className={native && auto ? secondaryClass : buttonClass} autoFocus>
        {native && auto ? t("Anmeldung läuft …") : t("Jetzt anmelden")}
      </button>
    </form>
  );
}

/** Nach Google- oder Apple-Login im System-Browser: zurueck in die App springen. */
export function ReturnToApp({ token, next, className }: { token: string; next: string; className: string }) {
  const t = useT();
  const appLink = `${APP_SCHEME}://login?${new URLSearchParams({ token, next })}`;
  useEffect(() => {
    // Externes App-Schema, keine interne Seite.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = appLink;
  }, [appLink]);
  return (
    <a href={appLink} className={className}>
      {t("Zurück zur App")}
    </a>
  );
}

function subscribeNever(): () => void {
  return () => {};
}
