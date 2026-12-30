import { TOOLS } from "@/lib/tools";

export interface Reference {
  title: string;
  url: string;
  type: "official" | "tool";
}
type Topic = {
  keywords: string;
  facts: string;
  sources: Reference[];
  tools: string[];
};

const official = (title: string, url: string): Reference => ({ title, url, type: "official" });
// Redaktionelle Kurznotizen zu amtlichen Quellen, zuletzt geprüft 2026-12-30.
// Keine dynamisch ausgelesenen Mitgliederdaten und kein Abruf der geschützten Tool-Inhalte.
const TOPICS: Topic[] = [
  {
    keywords: "bewilligung aufenthalt auswandern einwander anmeld einreis grenzgänger visum familie pass eu efta drittstaat permit visa immigrat residence citizenship registration moving residency work permit переезд внж разрешение виза миграция гражданство регистрац",
    facts: "Die Zulassung hängt unter anderem von Staatsangehörigkeit, Aufenthaltszweck und Dauer ab. EU/EFTA und Drittstaaten haben unterschiedliche Regeln. Bei längerem Arbeitsaufenthalt von EU/EFTA-Angehörigen grundsätzlich innert 14 Tagen nach Einreise und vor Arbeitsbeginn bei der Wohngemeinde melden; bei kurzen Einsätzen gelten besondere Meldeverfahren. Die kantonale Behörde ist für die Bewilligung zuständig. Bei Drittstaaten gelten zusätzliche Zulassungsvoraussetzungen; der Arbeitgeber beantragt üblicherweise die Arbeitsbewilligung. Keine Zusage eines Rechtsanspruchs.",
    sources: [official("SEM – Arbeiten in der Schweiz", "https://www.sem.admin.ch/de/in-der-schweiz-arbeiten"), official("SEM – EU/EFTA", "https://www.sem.admin.ch/de/eu-efta-buerger-leben-und-arbeiten-in-der-schweiz")],
    tools: ["einwanderungscheckliste", "bewilligungsberatung"],
  },
  {
    keywords: "krankenkasse krank versicherung grundversicherung franchise selbstbehalt prämie unfall kvg insurance health premium deductible medical страхов страховк медицин франшиз больнич",
    facts: "Bei Wohnsitznahme grundsätzlich innerhalb von drei Monaten die obligatorische Krankenpflegeversicherung abschliessen; Ausnahmen sind möglich. Grundversicherung und Zusatzversicherung unterscheiden sich. Prämien und Selbstbeteiligung hängen von Versicherungsmodell und persönlichen Umständen ab. Gesundheitsfragen nicht medizinisch diagnostizieren.",
    sources: [official("BAG – Versicherungspflicht", "https://www.bag.admin.ch/de/krankenversicherung-versicherungspflicht-fuer-in-der-schweiz-wohnhafte-versicherte"), official("Prämienvergleich des Bundes", "https://www.priminfo.admin.ch/")],
    tools: ["versicherungsguide", "budget-rechner"],
  },
  {
    keywords: "wohnung wohnort miete mietvertrag kaution betreibung vermieter nebenkosten haus apartment rent housing landlord deposit lease квартира жилье жильё аренда залог",
    facts: "Mietvertrag auf Nettomiete, Nebenkosten, Kündigungsregeln und Depot prüfen. Bei Wohnraum ist ein vereinbartes Mietzinsdepot auf drei Monatsmieten begrenzt. Vermieter verlangen oft einen Betreibungsregisterauszug. Bei Wohnungssuche Budget, Arbeitsweg und Gemeinde vergleichen; keine tagesaktuellen Marktmieten erfinden.",
    sources: [official("ch.ch – Mietvertrag", "https://www.ch.ch/de/wohnen/miete/mietvertrag-und-pachtvertrag/"), official("ch.ch – Betreibungsregisterauszug", "https://www.ch.ch/de/wohnen/miete/betreibungsregisterauszug-bestellen/")],
    tools: ["wohnungsfinder", "mietpreisrechner", "wohnortwahlanalyse"],
  },
  {
    keywords: "lohn gehalt brutto netto budget steuer quellensteuer einkommen vorsorge säule abzug ahv bvg rente tax salary wage pension income budget salaries зарплат налог доход пенси бюджет",
    facts: "Steuern unterscheiden sich je nach Kanton, Gemeinde und persönlichen Verhältnissen. Quellensteuer wird bei bestimmten Erwerbstätigen direkt abgezogen; Ausnahmen und ordentliche Veranlagung sind zu beachten. Rechner geben Schätzungen, keine verbindlichen Nettolöhne oder Steuerbeträge. Keine erfundenen aktuellen Sätze oder Grenzbeträge.",
    sources: [official("ch.ch – Quellensteuer", "https://www.ch.ch/de/auslander-in-der-schweiz/in-der-schweiz-leben/quellensteuer/"), official("ch.ch – Steuern", "https://www.ch.ch/de/steuern-und-finanzen/steuern-zahlen/")],
    tools: ["bruttonettorechner", "gehaltsrechner", "budget-rechner", "drei-saeulen-prinzip", "bewilligungsberatung"],
  },
  {
    keywords: "umzug zoll auto fahrzeug führerschein import übersiedlung möbel lagerraum customs car vehicle driving import relocation goods переезд таможн автомобил машино водител",
    facts: "Bei Wohnsitzverlegung kann bereits mindestens sechs Monate persönlich genutztes und weiter verwendetes Umzugsgut unter Voraussetzungen abgabenfrei eingeführt werden. Ein Fahrzeug muss bei der ersten Einfahrt nach Wohnsitzverlegung zur Zollabwicklung angemeldet werden; Zuständigkeit für Zulassung und Führerausweis liegt bei kantonalen Stellen. Details auf BAZG prüfen.",
    sources: [official("BAZG – Übersiedlungsgut", "https://www.bazg.admin.ch/de/umzug-uebersiedlungsgut"), official("BAZG – Fahrzeuge beim Umzug", "https://www.bazg.admin.ch/de/umzug-fahrzeuge")],
    tools: ["umzugsratgeber", "autoguideswiss", "lagerraumguide"],
  },
  {
    keywords: "job arbeit beruf bewerb lebenslauf stellen recruiter diplom anerkenn qualifikation pflege arzt employment job work recognition cv resume degree qualification работа ваканс диплом признан професси резюме",
    facts: "Für die Stellensuche sind gezielte Bewerbungen mit passendem Lebenslauf und relevanten Zeugnissen sinnvoll. Ob ausländische Berufsqualifikationen anerkannt werden müssen, hängt vom Beruf und Einsatzort ab; bei reglementierten Berufen zuständige Stelle über anerkennung.swiss ermitteln. Keine Stellen oder Arbeitgeberkontakte erfinden.",
    sources: [official("anerkennung.swiss – Berufsqualifikationen", "https://www.recognition.swiss/"), official("SEM – Arbeiten in der Schweiz", "https://www.sem.admin.ch/de/in-der-schweiz-arbeiten")],
    tools: ["jobportaleswiss", "job-ampel-schweiz", "jobmarktanalyse", "bewerbungstraining", "bewerbungsenden", "recruiteranfrage"],
  },
  {
    keywords: "kind kita schule kinderbetreuung eltern schul famili kindergarten childcare school children daycare ребёнок ребенок дети школ садик семь",
    facts: "Schule, Kinderbetreuung, Gebühren und mögliche Subventionen richten sich stark nach Kanton/Gemeinde und Haushalt. Bei konkreten Fragen die Gemeinde oder Schule kontaktieren. Keine pauschalen Kita-Preise versprechen.",
    sources: [official("ch.ch – Behördenportal", "https://www.ch.ch/de/")],
    tools: ["kitakostenrechner", "budget-rechner"],
  },
  {
    keywords: "selbstständig selbständig gründ firma unternehmen freelancer selbstständ business company entrepreneur freelance self-employment самозаня бизнес предприним фирм",
    facts: "Aufenthalts- und Erwerbsrecht, Rechtsform, Sozialversicherung, Mehrwertsteuer und Steuern für den Einzelfall prüfen. Selbständigkeit muss je nach Aufenthaltsstatus belegt bzw. bewilligt werden. Keine verbindliche Rechts- oder Steuerberatung.",
    sources: [official("SEM – EU/EFTA", "https://www.sem.admin.ch/de/eu-efta-buerger-leben-und-arbeiten-in-der-schweiz"), official("KMU-Portal des Bundes", "https://www.kmu.admin.ch/")],
    tools: ["selbststaendigkeitsguide", "bewilligungsberatung"],
  },
  {
    keywords: "immobilie hypothek kaufen eigenkapital rendite investment property mortgage home purchase real estate недвижим ипотек покупк",
    facts: "Finanzierung, Tragbarkeit, Eigenmittel, Nebenkosten und Standort müssen individuell geprüft werden. Beim Immobilienerwerb durch ausländische Personen können zusätzliche Vorschriften gelten. Keine Kauf- oder Anlageempfehlungen oder unbestätigte Preise.",
    sources: [official("ch.ch – Behördenportal", "https://www.ch.ch/de/")],
    tools: ["immobilieninvestmentguide", "immobilienkaufpreismonitor", "wohnortwahlanalyse"],
  },
];

export function retrieve(question: string, premium: boolean) {
  const normalized = question.toLowerCase().normalize("NFKC");
  const ranked = TOPICS.map((topic) => ({
    topic,
    score: topic.keywords.split(" ").filter((word) => normalized.includes(word)).length,
  })).filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
  const facts = ranked.map(({topic}) => topic.facts).join("\n");
  const refs: Reference[] = ranked.flatMap(({topic}) => topic.sources);
  for (const slug of ranked.flatMap(({topic}) => topic.tools)) {
    const tool = TOOLS[slug];
    if (tool && (tool.access === "free" || premium)) {
      refs.push({ title: tool.title, url: "/tools/" + slug + "/index.html", type: "tool" });
    }
  }
  if (!refs.length) refs.push(official("ch.ch – Behördenportal", "https://www.ch.ch/de/"));
  const sources = [...new Map(refs.map((ref) => [ref.url, ref])).values()].slice(0, 11);
  return { facts, sources };
}
