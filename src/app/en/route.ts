import { switchLanguage } from "@/lib/i18n/switch";

/** English version: https://app.lebenplus-community.ch/en */
export function GET(request: Request) {
  return switchLanguage(request, "en");
}
