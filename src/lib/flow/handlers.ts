import type { Action, Session } from "./types";
import type { ExternalContext } from "./engine";
import { ACCOUNT_FIELD, INSURANCE_EMAIL, INSURANCE_RESULT_FIELD, PAYWALL_FIELD } from "./flows";
import { getUserByEmail } from "../auth/accounts";
import { isPremium } from "../billing";
import { escapeHtml, sendMail } from "../mail/send";

/** Gegen Doppelklicks: pro Konto höchstens eine Versicherungsanfrage in 10 Minuten. */
const insuranceSent = new Map<string, number>();
const INSURANCE_PAUSE_MS = 10 * 60 * 1000;

/**
 * Handler fuer { type: "external" }-Actions.
 *
 * Ein Handler bekommt die Session und gibt Actions zurueck, die die Engine
 * anschliessend anwendet — so bleibt die Engine selbst frei von Fachlogik.
 */
type Handler = (args: Record<string, unknown>, session: Session) => Promise<Action[]>;

const handlers: Record<string, Handler> = {
  /**
   * Prueft das Abo des angemeldeten Kontos sofort bei Stripe nach (am Cache
   * vorbei) und schreibt das Ergebnis ins Custom Field ActiveSubscription.
   *
   * Massgeblich ist nur das Konto, nie eine im Chat eingetippte Adresse:
   * sonst koennte jeder mit der E-Mail eines zahlenden Kunden freischalten.
   */
  "stripe:verify_subscription": async (_args, session) => {
    const email = session.fields[ACCOUNT_FIELD];
    const user = typeof email === "string" && email ? getUserByEmail(email) : null;
    const active = user ? await isPremium(user, { force: true }) : false;
    return [{ type: "set_field", field: PAYWALL_FIELD, value: active }];
  },

  /**
   * "Beratung anfragen" unter Versicherung: schickt sofort eine Mail an uns
   * mit Name und Mail des angemeldeten Kontos (Antwort-an = Mitglied).
   * Ergebnis im Feld INSURANCE_RESULT_FIELD: "sent" | "no_account" | "error".
   */
  "mail:insurance_request": async (_args, session) => {
    const email = session.fields[ACCOUNT_FIELD];
    const user = typeof email === "string" && email ? getUserByEmail(email) : null;
    if (!user) return [{ type: "set_field", field: INSURANCE_RESULT_FIELD, value: "no_account" }];

    const last = insuranceSent.get(user.email);
    if (last && Date.now() - last < INSURANCE_PAUSE_MS) {
      return [{ type: "set_field", field: INSURANCE_RESULT_FIELD, value: "sent" }];
    }
    const name = user.name?.trim() || user.email;
    const premium = session.fields[PAYWALL_FIELD] === true ? "ja" : "nein";
    try {
      await sendMail({
        to: [{ email: INSURANCE_EMAIL }],
        replyTo: { email: user.email, name: user.name ?? undefined },
        subject: `Versicherungsanfrage aus der App: ${name}`,
        text:
          `${name} hat in der Lebenplus-App unter „Versicherung“ eine persönliche Beratung angefragt.\n\n` +
          `Name: ${user.name ?? "–"}\nMail: ${user.email}\nPremium: ${premium}\n\n` +
          "Auf diese Mail antworten geht direkt an das Mitglied.",
        html:
          `<p>${escapeHtml(name)} hat in der Lebenplus-App unter „Versicherung“ eine persönliche Beratung angefragt.</p>` +
          `<p>Name: ${escapeHtml(user.name ?? "–")}<br>Mail: <a href="mailto:${escapeHtml(user.email)}">${escapeHtml(user.email)}</a><br>Premium: ${premium}</p>` +
          "<p>Auf diese Mail antworten geht direkt an das Mitglied.</p>",
      });
      insuranceSent.set(user.email, Date.now());
      return [{ type: "set_field", field: INSURANCE_RESULT_FIELD, value: "sent" }];
    } catch (error) {
      console.error("Versicherungsanfrage nicht gesendet:", error);
      return [{ type: "set_field", field: INSURANCE_RESULT_FIELD, value: "error" }];
    }
  },

  /** Der Kauf laeuft ueber die Kontoseite, dort ist das Konto bekannt. */
  "stripe:create_checkout": async () => [{ type: "set_field", field: "checkout_url", value: "/konto" }],
};

export const externalContext: ExternalContext = {
  async run(handler, args, session) {
    const fn = handlers[handler];
    if (!fn) {
      console.warn(`Unbekannter external-Handler: ${handler}`);
      return [];
    }
    try {
      return await fn(args, session);
    } catch (error) {
      console.error(`Handler ${handler} fehlgeschlagen:`, error);
      return [];
    }
  },
};
