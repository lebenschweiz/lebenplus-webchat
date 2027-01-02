import { redirect } from "next/navigation";
import AccountShell, { Notice, primaryButton, secondaryButton } from "@/components/AccountShell";
import { AppChallengeInput, AppleLoginLink, GoogleLoginLink } from "@/components/NativeLogin";
import { appleEnabled } from "@/lib/auth/apple";
import { googleEnabled } from "@/lib/auth/google";
import { currentUser, safeNext } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/server";
import { PREVIEW_LOGIN_COPY } from "@/lib/preview";
import { isNativeRequest } from "@/lib/native-request";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: `${t("Anmelden")} — Lebenplus` };
}

const ERRORS: Record<string, string> = {
  email: "Bitte gib eine gültige E-Mail-Adresse ein.",
  zuoft: "Wir haben dir gerade schon Links geschickt. Schau in dein Postfach oder versuch es in ein paar Minuten nochmal.",
  versand: "Die Mail konnte nicht verschickt werden. Bitte versuch es später nochmal.",
  code: "Der Code stimmt nicht oder ist abgelaufen. Prüf die Ziffern oder fordere einen neuen Code an.",
  link: "Dieser Login-Link ist abgelaufen oder wurde schon benutzt. Fordere einfach einen neuen an.",
  google: "Die Anmeldung mit Google hat nicht geklappt. Bitte versuch es nochmal oder nutze deine E-Mail-Adresse.",
  apple: "Die Anmeldung mit Apple hat nicht geklappt. Bitte versuch es nochmal oder nutze deine E-Mail-Adresse.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNext(params.next);
  if (await currentUser()) redirect(next);
  const { t } = await getT();
  const native = await isNativeRequest();
  const google = googleEnabled();
  const apple = appleEnabled();

  const sent = typeof params.gesendet === "string" ? params.gesendet : null;
  const error = typeof params.fehler === "string" && ERRORS[params.fehler] ? t(ERRORS[params.fehler]) : null;

  return (
    <AccountShell title={t("Anmelden")}>
      <h2 className="text-xl font-semibold tracking-tight text-ink">{t("Bei Lebenplus anmelden")}</h2>
      <p className="mt-1.5 mb-6 text-sm text-muted">
        {t(PREVIEW_LOGIN_COPY)} {t("Ein Passwort brauchst du nicht.")}
      </p>

      {error && <Notice tone="error">{error}</Notice>}
      {sent && (
        <Notice tone="success">
          {t("Wir haben dir eine Mail geschickt an")} <strong>{sent}</strong>.{" "}
          {t("Gib den 6-stelligen Code hier ein, dann bleibst du genau hier angemeldet. Schau notfalls auch im Spam-Ordner nach.")}
        </Notice>
      )}

      {sent && (
        <form action="/api/auth/code" method="post" className="mb-6 space-y-3">
          <input type="hidden" name="next" value={next} />
          <input type="hidden" name="email" value={sent} />
          <label htmlFor="code" className="block text-sm font-medium text-ink">
            {t("Code aus der Mail")}
          </label>
          <input
            id="code"
            name="code"
            type="text"
            inputMode="numeric"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            required
            autoFocus
            autoComplete="one-time-code"
            placeholder="123456"
            className="w-full rounded-xl border border-line-strong bg-surface-2 px-3.5 py-2.5 text-center text-xl tracking-[0.4em] text-ink outline-none placeholder:text-faint focus:border-accent"
          />
          <button type="submit" className={primaryButton}>
            {t("Anmelden")}
          </button>
        </form>
      )}

      {!sent && (google || apple) && (
        <>
          {/* Apple-Login steht mindestens gleichwertig neben Google (App-Store-Regel 4.8). */}
          {apple && (
            <AppleLoginLink next={next} className={`${secondaryButton} ${google ? "mb-3" : ""}`}>
              <AppleIcon />
              {t("Mit Apple anmelden")}
            </AppleLoginLink>
          )}
          {google && (
            <GoogleLoginLink next={next} className={secondaryButton}>
              <GoogleIcon />
              {t("Mit Google anmelden")}
            </GoogleLoginLink>
          )}
          <div className="my-5 flex items-center gap-3 text-xs text-faint">
            <span className="h-px flex-1 bg-line" />
            {t("oder")}
            <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}

      <form action="/api/auth/email" method="post" className="space-y-3">
        <input type="hidden" name="next" value={next} />
        <AppChallengeInput />
        <label htmlFor="email" className="block text-sm font-medium text-ink">
          {t("E-Mail-Adresse")}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder={t("du@beispiel.de")}
          defaultValue={sent ?? ""}
          className="w-full rounded-xl border border-line-strong bg-surface-2 px-3.5 py-2.5 text-[15px] text-ink outline-none placeholder:text-faint focus:border-accent"
        />
        <button type="submit" className={sent ? secondaryButton : primaryButton}>
          {sent ? t("Neuen Code schicken") : t("Login-Code schicken")}
        </button>
      </form>

      {!native && (
        <p className="mt-6 text-xs text-faint">
          {t("Nutze dieselbe E-Mail-Adresse, mit der du dein Abo bezahlt hast — darüber ordnen wir es deinem Konto zu.")}
        </p>
      )}
    </AccountShell>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden fill="currentColor">
      <path d="M16.37 12.78c-.02-2.36 1.93-3.5 2.02-3.55-1.1-1.61-2.81-1.83-3.42-1.85-1.45-.15-2.84.86-3.58.86-.74 0-1.88-.84-3.09-.82-1.59.02-3.06.93-3.88 2.35-1.66 2.87-.42 7.12 1.19 9.45.79 1.14 1.73 2.42 2.96 2.37 1.19-.05 1.64-.77 3.08-.77 1.43 0 1.84.77 3.1.74 1.28-.02 2.09-1.16 2.87-2.31.9-1.32 1.28-2.6 1.3-2.67-.03-.01-2.49-.96-2.55-3.8zM14.01 5.84c.66-.8 1.1-1.9.98-3-.95.04-2.1.63-2.78 1.43-.61.7-1.15 1.83-1 2.91 1.06.08 2.14-.54 2.8-1.34z" />
    </svg>
  );
}
