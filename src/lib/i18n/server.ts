import { cookies } from "next/headers";
import { LANG_COOKIE, parseLang, type Lang } from "./lang";
import { translate } from "./ui";

/** Sprache des aktuellen Aufrufs (Server Components, Route Handler). */
export async function getLang(): Promise<Lang> {
  return parseLang((await cookies()).get(LANG_COOKIE)?.value);
}

/** Übersetzer für Server Components: t("Deutscher Text"). */
export async function getT(): Promise<{ lang: Lang; t: (de: string) => string }> {
  const lang = await getLang();
  return { lang, t: (de: string) => translate(lang, de) };
}
