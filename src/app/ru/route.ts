import { switchLanguage } from "@/lib/i18n/switch";

/** Link für russischsprachige Mitglieder: https://app.lebenplus-community.ch/ru */
export function GET(request: Request) {
  return switchLanguage(request, "ru");
}
