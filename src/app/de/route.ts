import { switchLanguage } from "@/lib/i18n/switch";

/** Zurück auf Deutsch: https://app.lebenplus-community.ch/de */
export function GET(request: Request) {
  return switchLanguage(request, "de");
}
