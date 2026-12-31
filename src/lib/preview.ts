/** A deliberately small public preview. No private flow nodes or tool links. */
export const PREVIEW_TOPICS = [
  { id: "way", label: "Dein Weg", localized: ["Dein Weg", "Your path", "Твой путь"], description: "Plane deinen Start in der Schweiz.", icon: "→" },
  { id: "jobs", label: "Jobs", localized: ["Jobs", "Работа"], description: "Finde passende Stellen und Bewerbungstipps.", icon: "◎" },
  { id: "housing", label: "Wohnungen", localized: ["Wohnungen", "Apartments", "Жильё"], description: "Orientiere dich bei der Wohnungssuche.", icon: "⌂" },
  { id: "tools", label: "Tools", localized: ["Tools", "Инструменты"], description: "Entdecke Rechner und praktische Ratgeber.", icon: "◇" },
] as const;

export const PREVIEW_LOGIN_COPY = "Melde dich kostenlos per E-Mail an, um loszulegen. Einige Funktionen sind Premium-Mitgliedern vorbehalten.";
export function previewLogin(id?: string) {
  const topic = PREVIEW_TOPICS.find((item) => item.id === id);
  return topic ? "/login?next=" + encodeURIComponent("/?start=" + topic.id) : "/login";
}
