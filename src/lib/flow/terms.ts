import type { OutMessage, Session } from "./types";
import { AGB_FIELD, AGB_ACCEPT_TAG } from "./flows";
import { TERMS_URL, PRIVACY_URL } from "../legal";
import { flowText } from "../i18n/flows";

export function termsAccepted(session: Session | null | undefined): boolean {
  return Boolean(session?.tags.includes(AGB_ACCEPT_TAG) || session?.fields[AGB_FIELD] === true);
}

/** Same explicit acceptance tag and field as the imported AGB action. */
export function acceptTerms(session: Session): Session {
  return {
    ...session,
    tags: [...new Set([...session.tags, AGB_ACCEPT_TAG])],
    fields: { ...session.fields, [AGB_FIELD]: true },
    updatedAt: new Date().toISOString(),
  };
}

/** Older sessions keep the original legal message/acceptance record in SQLite;
 * omit only that onboarding exchange from the visible conversation.
 */
export function visibleChatHistory(messages: OutMessage[]): OutMessage[] {
  const labels = ["de", "en", "ru"].map((lang) => flowText(lang as "de" | "en" | "ru", "✅ Ich akzeptiere"));
  let afterTerms = false;
  return messages.filter((message) => {
    if (message.kind === "choices" &&
      message.buttons.some((button) => button.url === TERMS_URL || button.url === "https://lebenplus-community.ch/allgemeine-geschaftsbedingungen") &&
      message.buttons.some((button) => button.url === PRIVACY_URL || button.url === "https://lebenplus-community.ch/datenschutzerklarung")) {
      afterTerms = true;
      return false;
    }
    if (afterTerms && message.role === "user" && labels.includes(message.text)) {
      afterTerms = false;
      return false;
    }
    afterTerms = false;
    return true;
  });
}
