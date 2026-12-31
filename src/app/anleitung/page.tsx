import Link from "next/link";
import { BrandMark } from "@/components/Brand";
import ThemeToggle from "@/components/ThemeToggle";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: `${t("So funktioniert Lebenplus")} — ${t("Anleitung")}` };
}

/**
 * Bild-Anleitung zur App. Ersetzt das frühere Telegram-Anleitungsvideo
 * (Hauptmenü → "Anleitung"). Öffentlich, damit sie auch vor dem Login geht.
 * Die Bilder in public/anleitung/ sind Handy-Screenshots der App; rot
 * umrandet ist jeweils, worauf man tippt.
 */
const STEPS: { title: string; text: string; image?: string; alt?: string; wide?: boolean }[] = [
  {
    title: "Anmelden",
    text: "Mit Google oder per Code an deine E-Mail. Ein Passwort brauchst du nicht.",
    image: "login",
    alt: "Anmeldeseite mit den Knöpfen „Mit Google anmelden“ und „Login-Code schicken“",
  },
  {
    title: "Thema wählen",
    text: "Im Hauptmenü tippst du auf dein Thema, zum Beispiel Jobs, Wohnungen oder Tools.",
    image: "menu",
    alt: "Hauptmenü mit Themen-Knöpfen wie Jobs, Wohnungen, Tools",
  },
  {
    title: "Einmal zustimmen",
    text: "Beim ersten gewählten Thema oder bei der Anmeldung kannst du unsere AGB und Datenschutzbestimmungen einmalig bestätigen. Das Hauptmenü kannst du vorher ansehen.",
  },
  {
    title: "Schritt für Schritt weiter",
    text: "Der Chat führt dich mit Knöpfen weiter. „Zurück“ geht einen Schritt zurück, „Zurück ins Menü“ zum Anfang.",
    image: "thema",
    alt: "Ein Thema im Chat mit den Knöpfen „Zurück“ und „Zurück ins Menü“",
  },
  {
    title: "Tools öffnen",
    text: "Unter „Tools“ findest du Rechner und Ratgeber. Ein Tipp öffnet das Tool.",
    image: "tools",
    alt: "Liste der Tools im Chat, „Gehaltsrechner“ ist markiert",
  },
  {
    title: "Zurück zum Chat",
    text: "Unten links im Tool bringt dich „Zurück zum Chat“ genau dorthin, wo du warst.",
    image: "tool",
    alt: "Geöffnetes Tool mit dem Knopf „Zurück zum Chat“ unten links",
  },
  {
    title: "Chatgruppen",
    text: "Tausch dich mit anderen aus: Jobs, Wohnen, Selbständige, Eltern.",
    image: "gruppen",
    alt: "Übersicht der Chatgruppen",
  },
  {
    title: "Oben rechts",
    text: "Pfeilkreis: Gespräch neu starten. Personen: Chatgruppen. Figur: dein Konto.",
    image: "kopf",
    alt: "Kopfzeile des Chats mit den drei Symbolen neu starten, Chatgruppen und Konto",
    wide: true,
  },
  {
    title: "Dein Konto",
    text: "Hier siehst du, ob Premium aktiv ist, und kannst dich abmelden.",
    image: "konto",
    alt: "Kontoseite mit Hinweis „Premium aktiv“",
  },
];

export default async function GuidePage() {
  const { t } = await getT();
  return (
    <div className="lp-photo lp-photo-see flex min-h-dvh flex-col bg-bg">
      <header className="border-b border-line bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="shrink-0" aria-label={t("Zurück zum Chat")}>
            <BrandMark size={36} />
          </Link>
          <h1 className="flex-1 truncate text-[15px] font-semibold tracking-tight text-ink">{t("Anleitung")}</h1>
          <ThemeToggle />
          <Link href="/" className="text-sm font-medium text-accent hover:text-accent-hover">
            {t("Zum Chat")}
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{t("So funktioniert Lebenplus")}</h2>
        <p className="mt-2 text-[15px] text-muted">{t("In wenigen Schritten. Rot markiert ist, worauf du tippst.")}</p>

        <ol className="mt-8 space-y-5">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className={`flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-sm)] ${
                step.wide ? "" : "sm:flex-row sm:items-center"
              }`}
            >
              <div className="flex flex-1 gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-[15px] font-semibold text-accent-fg">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-[17px] font-semibold tracking-tight text-ink">{t(step.title)}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-muted">{t(step.text)}</p>
                </div>
              </div>
              {step.image && (
              // eslint-disable-next-line @next/next/no-img-element -- fertige WebP-Screenshots, kein Resizing nötig
              <img
                src={`/anleitung/${step.image}.webp`}
                alt={t(step.alt ?? "")}
                loading={index < 2 ? "eager" : "lazy"}
                width={780}
                height={step.wide ? 150 : 1560}
                className={`h-auto rounded-xl border border-line-strong ${
                  step.wide ? "w-full" : "mx-auto w-full max-w-[240px] sm:mx-0 sm:w-[220px]"
                }`}
              />
              )}
            </li>
          ))}
        </ol>

        <div className="mt-8 rounded-2xl bg-accent-soft p-5 text-[15px] text-ink">
          <p>
            <strong>{t("Tipp:")}</strong>{" "}
            {t("Schreib „Menü“ in den Chat, dann bist du sofort im Hauptmenü. Mit „Hilfe“ bekommst du Unterstützung.")}
          </p>
          <p className="mt-2 text-muted">
            {t("Fragen?")} <a href="mailto:lebenschweizconsulting@gmail.com" className="font-medium text-accent">lebenschweizconsulting@gmail.com</a>
          </p>
        </div>

        <Link
          href="/"
          className="mt-8 inline-flex w-full items-center justify-center rounded-full bg-accent px-4 py-3 text-[15px] font-semibold text-accent-fg transition hover:bg-accent-hover"
        >
          {t("Los geht's, zum Chat")}
        </Link>
      </main>
    </div>
  );
}
