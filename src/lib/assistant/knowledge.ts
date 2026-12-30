import { TOOLS } from "@/lib/tools";
import { GROUPS } from "@/lib/groups";

export interface Reference {
  title: string;
  url: string;
  type: "official" | "tool" | "community" | "service";
}
type TopicId = "immigration" | "insurance" | "housing" | "finance" | "moving" | "jobs" | "family" | "business" | "property";
type Topic = {
  id: TopicId;
  group?: string;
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
    id: "immigration",
    keywords: "bewilligung aufenthalt auswandern einwander anmeld einreis grenzgänger visum familie reisepass passport eu efta drittstaat permit visa immigrat residence citizenship registration moving residency work permit переезд внж разрешение виза миграция гражданство регистрац",
    facts: "Die Zulassung hängt unter anderem von Staatsangehörigkeit, Aufenthaltszweck und Dauer ab. EU/EFTA und Drittstaaten haben unterschiedliche Regeln. Bei längerem Arbeitsaufenthalt von EU/EFTA-Angehörigen grundsätzlich innert 14 Tagen nach Einreise und vor Arbeitsbeginn bei der Wohngemeinde melden; bei kurzen Einsätzen gelten besondere Meldeverfahren. Die kantonale Behörde ist für die Bewilligung zuständig. Bei Drittstaaten gelten zusätzliche Zulassungsvoraussetzungen; der Arbeitgeber beantragt üblicherweise die Arbeitsbewilligung. Keine Zusage eines Rechtsanspruchs. LebenPlus kann bei der Orientierung und Planung des Neustarts mit Checklisten, Wissen aus der Praxis und Beratungsangeboten unterstützen.",
    sources: [official("SEM – Arbeiten in der Schweiz", "https://www.sem.admin.ch/de/in-der-schweiz-arbeiten"), official("SEM – EU/EFTA", "https://www.sem.admin.ch/de/eu-efta-buerger-leben-und-arbeiten-in-der-schweiz")],
    tools: ["einwanderungscheckliste", "bewilligungsberatung"],
  },
  {
    id: "insurance",
    keywords: "krankenkasse krank versicherung grundversicherung franchise selbstbehalt prämie unfall kvg insurance health premium deductible medical страхов страховк медицин франшиз больнич",
    facts: "Bei Wohnsitznahme grundsätzlich innerhalb von drei Monaten die obligatorische Krankenpflegeversicherung abschliessen; Ausnahmen sind möglich. Grundversicherung und Zusatzversicherung unterscheiden sich. Prämien und Selbstbeteiligung hängen von Versicherungsmodell und persönlichen Umständen ab. Gesundheitsfragen nicht medizinisch diagnostizieren.",
    sources: [official("BAG – Versicherungspflicht", "https://www.bag.admin.ch/de/krankenversicherung-versicherungspflicht-fuer-in-der-schweiz-wohnhafte-versicherte"), official("Prämienvergleich des Bundes", "https://www.priminfo.admin.ch/")],
    tools: ["versicherungsguide", "budget-rechner"],
  },
  {
    id: "housing",
    group: "wohnen",
    keywords: "wohnung wohnort wohnungssuche miete mietvertrag kaution betreibung vermieter nebenkosten haus apartment rent housing landlord deposit lease квартира жилье жильё аренда залог",
    facts: "Mietvertrag auf Nettomiete, Nebenkosten, Kündigungsregeln und Depot prüfen. Bei Wohnraum ist ein vereinbartes Mietzinsdepot auf drei Monatsmieten begrenzt. Vermieter verlangen oft einen Betreibungsregisterauszug. Bei Wohnungssuche Budget, Arbeitsweg und Gemeinde vergleichen; keine tagesaktuellen Marktmieten erfinden. LebenPlus unterstützt bei der Wohnungssuche mit Wohnungsfinder, Mietpreis-Monitor, Erfahrungswissen und dem Community-Netzwerk: Hinweise und Austausch zu Regionen, Bewerbungen und Besichtigungen. Keine Wohnung oder Vermittlung garantieren.",
    sources: [official("ch.ch – Mietvertrag", "https://www.ch.ch/de/wohnen/miete/mietvertrag-und-pachtvertrag/"), official("ch.ch – Betreibungsregisterauszug", "https://www.ch.ch/de/wohnen/miete/betreibungsregisterauszug-bestellen/")],
    tools: ["wohnungsfinder", "mietpreisrechner", "wohnortwahlanalyse"],
  },
  {
    id: "finance",
    keywords: "lohn gehalt brutto netto budget steuer quellensteuer einkommen vorsorge säule abzug ahv bvg rente tax salary wage pension income budget salaries зарплат налог доход пенси бюджет",
    facts: "Steuern unterscheiden sich je nach Kanton, Gemeinde und persönlichen Verhältnissen. Quellensteuer wird bei bestimmten Erwerbstätigen direkt abgezogen; Ausnahmen und ordentliche Veranlagung sind zu beachten. Rechner geben Schätzungen, keine verbindlichen Nettolöhne oder Steuerbeträge. Keine erfundenen aktuellen Sätze oder Grenzbeträge.",
    sources: [official("ch.ch – Quellensteuer", "https://www.ch.ch/de/auslander-in-der-schweiz/in-der-schweiz-leben/quellensteuer/"), official("ch.ch – Steuern", "https://www.ch.ch/de/steuern-und-finanzen/steuern-zahlen/")],
    tools: ["bruttonettorechner", "gehaltsrechner", "budget-rechner", "drei-saeulen-prinzip", "bewilligungsberatung"],
  },
  {
    id: "moving",
    keywords: "umzug zoll auto fahrzeug führerschein import übersiedlung möbel lagerraum customs car vehicle driving import relocation goods переезд таможн автомобил машино водител",
    facts: "Bei Wohnsitzverlegung kann bereits mindestens sechs Monate persönlich genutztes und weiter verwendetes Umzugsgut unter Voraussetzungen abgabenfrei eingeführt werden. Ein Fahrzeug muss bei der ersten Einfahrt nach Wohnsitzverlegung zur Zollabwicklung angemeldet werden; Zuständigkeit für Zulassung und Führerausweis liegt bei kantonalen Stellen. Details auf BAZG prüfen.",
    sources: [official("BAZG – Übersiedlungsgut", "https://www.bazg.admin.ch/de/umzug-uebersiedlungsgut"), official("BAZG – Fahrzeuge beim Umzug", "https://www.bazg.admin.ch/de/umzug-fahrzeuge")],
    tools: ["umzugsratgeber", "autoguideswiss", "lagerraumguide"],
  },
  {
    id: "jobs",
    group: "jobs",
    keywords: "job arbeit beruf karriere netzwerk recruiter bewerb lebenslauf stelle stellen stellensuche diplom anerkenn qualifikation pflege arzt vorstellungsgespr employment job career work recognition cv resume degree qualification работа ваканс диплом признан професси резюме собеседован",
    facts: "Für die Stellensuche sind gezielte Bewerbungen mit passendem Lebenslauf und relevanten Zeugnissen sinnvoll. Ob ausländische Berufsqualifikationen anerkannt werden müssen, hängt vom Beruf und Einsatzort ab; bei reglementierten Berufen zuständige Stelle über anerkennung.swiss ermitteln. LebenPlus unterstützt bei der Jobsuche mit Job-Kompass, Jobs-Community und Community-Netzwerk, Erfahrungswissen, Bewerbungstraining, persönlicher Prüfung eingereichter Bewerbungsunterlagen durch das LebenPlus-Team sowie passenden Recruiter-Angeboten. Bei Absagen oder fehlenden Rückmeldungen können wir gemeinsam mit dem Mitglied die bisherigen Schritte und mögliche Verbesserungen besprechen. Keine konkreten offenen Stellen, Arbeitgeberkontakte, erfolgreichen Vermittlungen oder Jobs garantieren.",
    sources: [official("anerkennung.swiss – Berufsqualifikationen", "https://www.recognition.swiss/"), official("SEM – Arbeiten in der Schweiz", "https://www.sem.admin.ch/de/in-der-schweiz-arbeiten")],
    tools: ["jobportaleswiss", "job-ampel-schweiz", "jobmarktanalyse", "bewerbungstraining", "bewerbungsenden", "recruiteranfrage"],
  },
  {
    id: "family",
    group: "eltern",
    keywords: "kind kita schule kinderbetreuung eltern schul famili kindergarten childcare school children daycare ребёнок ребенок дети школ садик семь",
    facts: "Schule, Kinderbetreuung, Gebühren und mögliche Subventionen richten sich stark nach Kanton/Gemeinde und Haushalt. Bei konkreten Fragen die Gemeinde oder Schule kontaktieren. Keine pauschalen Kita-Preise versprechen.",
    sources: [official("ch.ch – Behördenportal", "https://www.ch.ch/de/")],
    tools: ["kitakostenrechner", "budget-rechner"],
  },
  {
    id: "business",
    group: "selbststaendige",
    keywords: "selbstständig selbständig gründ firma unternehmen freelancer selbstständ business company entrepreneur freelance self-employment самозаня бизнес предприним фирм",
    facts: "Aufenthalts- und Erwerbsrecht, Rechtsform, Sozialversicherung, Mehrwertsteuer und Steuern für den Einzelfall prüfen. Selbständigkeit muss je nach Aufenthaltsstatus belegt bzw. bewilligt werden. Keine verbindliche Rechts- oder Steuerberatung.",
    sources: [official("SEM – EU/EFTA", "https://www.sem.admin.ch/de/eu-efta-buerger-leben-und-arbeiten-in-der-schweiz"), official("KMU-Portal des Bundes", "https://www.kmu.admin.ch/")],
    tools: ["selbststaendigkeitsguide", "bewilligungsberatung"],
  },
  {
    id: "property",
    keywords: "immobilie hypothek kaufen eigenkapital rendite investment property mortgage home purchase real estate недвижим ипотек покупк",
    facts: "Finanzierung, Tragbarkeit, Eigenmittel, Nebenkosten und Standort müssen individuell geprüft werden. Beim Immobilienerwerb durch ausländische Personen können zusätzliche Vorschriften gelten. Keine Kauf- oder Anlageempfehlungen oder unbestätigte Preise.",
    sources: [official("ch.ch – Behördenportal", "https://www.ch.ch/de/")],
    tools: ["immobilieninvestmentguide", "immobilienkaufpreismonitor", "wohnortwahlanalyse"],
  },
];

/** Verified own booking page from in30Tagen_schweiz/gespraech/index.html. */
const PERSPECTIVE: Reference = {
  title: "LebenPlus – Kostenloses Perspektivgespräch",
  url: "https://lebenplus-community.ch/gespraech/",
  type: "service",
};
const MAX_OWN_LINKS = 3;
const normalizedText = (s: string) => s.toLowerCase().normalize("NFKC");
const bookingIntent = /perspektivgespr|beratungsgespr|beratungstermin|persönliche beratung|kostenlose beratung|(?:termin|beratung)\s+(?:buchen|vereinbaren|anfragen)|(?:persönlich|persoenlich)\s+(?:sprechen|beraten)|perspective (?:call|meeting)|book (?:a )?(?:consultation|call|appointment)|консультаци|записаться на (?:встречу|разговор)/iu;
const supportIntent = /(?:brauch\w*|benötig\w*|suche|möchte|wünsche)\s+(?:eure |persönliche |konkrete )?(?:hilfe|unterstützung)|könnt ihr (?:mir |uns )?(?:helfen|unterstützen)|(?:kann|könnt) (?:lebenplus|ihr|euer team) (?:mir |uns )?.{0,50}(?:helfen|unterstützen)|(?:ich|wir)\s+(?:möchte\w*|will|wollen|plan\w*)\b.{0,65}\b(?:auswander\w*|in die schweiz (?:zie\w*|umzie\w*))|(?:ich finde|finde)\s+kein\w*|komm\w* nicht weiter|(?:wo|wie) (?:fang\w*|start\w*|beginn\w*)|fahrplan|auswandern.*(?:plan|anfang|start)|(?:need|want) (?:your |personal )?help|where (?:do i |to )?start|помогите|нужна помощь|с чего начать/iu;
// Active search and setbacks warrant an optional next step, even without a literal "Hilfe".
const careerSupportIntent = /(?:find\w*|such\w*|suchen|bewerb\w*|wechsel\w*|start\w*|einsteig\w*)\b.{0,60}\b(?:job\w*|stell\w*|arbeit\w*|beruf\w*|karriere)|(?:job\w*|stellensuche|arbeitssuche|berufseinstieg|karriere)\b.{0,60}\b(?:find\w*|such\w*|start\w*|wechsel\w*|klapp\w*|hilfe|unterstütz\w*)|bewerb\w*\b.{0,50}\b(?:nicht|erfolglos|keine?\s+erfolg\w*)|(?:keine?\s+(?:rückmeldung\w*|antwort\w*|einladung\w*|job\w*|stell\w*)|nur\s+absagen|immer\s+(?:eine\s+)?absage\w*|ständig\s+absagen|nicht\s+weiterkomm\w*|erfolglos)|(?:find|look for|search for|get)\s+(?:a |my |new )?(?:job|work|employment)|(?:job search|applications?)\b.{0,60}(?:help|rejection|no response)|(?:no replies|no responses|keep getting rejected)|(?:найти|искать|поиск)\w*\s+(?:работ\w*|ваканс\w*)|(?:не отвечают|отказы|не получается найти)/iu;
const practicalIntent = /find\w*|such\w*|bewerb\w*|netzwerk|community|gruppe|austausch|helfen|unterstütz\w*|(?:look|search) for|network|find|apply|community|искать|найти|поиск|сообществ|помощ/iu;
const officialIntent = /amtlich|offiziell|gesetz|rechtlich|pflicht|frist|rechtsgrundlage|behörde|official|legal|deadline|law|regulation|обязатель|официальн|закон|срок/iu;

function rank(text: string) {
  const exact = new Set(["eu", "cv", "car", "kvg", "ahv", "bvg", "stelle", "stellen"]);
  const matches = (word: string) => exact.has(word)
    ? new RegExp("(?:^|[^\\p{L}\\p{N}])" + word + "(?=$|[^\\p{L}\\p{N}])", "u").test(text)
    : text.includes(word);
  return TOPICS.map((topic) => ({
    topic, score: topic.keywords.split(" ").filter(matches).length
      + (topic.id === "immigration" && /in die schweiz (?:zieh|umzieh|auswander|komm)|move to switzerland|переехать в швейцари/iu.test(text) ? 2 : 0),
  })).filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
}

function toolRef(slug: string, premium: boolean): Reference | undefined {
  const tool = TOOLS[slug];
  return tool && (tool.access === "free" || premium)
    ? { title: tool.title, url: "/tools/" + slug + "/index.html", type: "tool" }
    : undefined;
}

function groupRef(topic: Topic, premium: boolean): Reference | undefined {
  const group = GROUPS.find((g) => g.slug === topic.group);
  return group && (!group.premium || premium)
    ? { title: "LebenPlus – " + group.name + "-Community", url: "/gruppen/" + group.slug, type: "community" }
    : undefined;
}

/** Only recommend specialist tools when their actual subject is asked about. */
function orderedTools(topic: Topic, focus: string, premium: boolean): Reference[] {
  let preferred: string[] = [];
  if (topic.id === "jobs") {
    if (/absag|rückmeldung|keine antwort|no repl|no response|reject|отказ|не отвечают/iu.test(focus)) preferred = ["bewerbungsenden", "bewerbungstraining", "jobportaleswiss"];
    else if (/recruiter|vermittlung|personalvermittl|recruitment|рекрутер/iu.test(focus)) preferred = ["recruiteranfrage", "jobportaleswiss"];
    else if (/lebenslauf|unterlagen|\bcv\b|résumé|resume|резюме/iu.test(focus)) {
      preferred = /schreib|erstell|write|create|написать|составить/iu.test(focus)
        ? ["bewerbungstraining", "bewerbungsenden", "jobportaleswiss"]
        : ["bewerbungsenden", "bewerbungstraining", "jobportaleswiss"];
    }
    else if (/bewerb|vorstellungsgespr|interview|application|собеседован/iu.test(focus)) preferred = ["bewerbungstraining", "bewerbungsenden", "jobportaleswiss"];
    else if (/jobmarkt|arbeitsmarkt|job market|рынок труда/iu.test(focus)) preferred = ["jobmarktanalyse", "job-ampel-schweiz"];
  } else if (topic.id === "housing" && /wohnort|gemeinde|region|standort|where to live|район/iu.test(focus)) {
    preferred = ["wohnortwahlanalyse", "wohnungsfinder"];
  } else if (topic.id === "finance" && /budget|startkosten|living costs|бюджет/iu.test(focus)) {
    preferred = ["budget-rechner", "bruttonettorechner"];
  } else if (topic.id === "moving" && /\bauto\b|fahrzeug|führer|vehicle|driving|автомобил|машино/iu.test(focus)) {
    preferred = ["autoguideswiss", "umzugsratgeber"];
  }
  return [...new Set([...preferred, ...topic.tools])].flatMap((slug) => {
    const ref = toolRef(slug, premium);
    return ref ? [ref] : [];
  });
}

/** Return at most ONE useful third-party source; routine practical searches stay with our tools. */
function externalRef(topic: Topic, focus: string): Reference | undefined {
  const officialAsked = officialIntent.test(focus);
  switch (topic.id) {
    case "housing":
      if (/betreibungsregister|debt enforcement|реестр задолж/iu.test(focus)) return topic.sources[1];
      return officialAsked || /mietvertrag|kaution|depot|deposit|lease|landlord|nebenkosten|залог|договор/iu.test(focus) ? topic.sources[0] : undefined;
    case "jobs":
      if (/anerkenn|diplom|qualifikation|reglement|recognition|degree|признан|диплом/iu.test(focus)) return topic.sources[0];
      return officialAsked || /arbeitsbewilligung|work permit|разрешение на работу/iu.test(focus) ? topic.sources[1] : undefined;
    case "finance":
      if (/quellensteuer|withholding|налог у источника/iu.test(focus)) return topic.sources[0];
      return officialAsked || /steuer|tax|налог/iu.test(focus) ? topic.sources[1] : undefined;
    case "moving":
      return /fahrzeug|auto|vehicle|car|автомобил/iu.test(focus) ? topic.sources[1] : topic.sources[0];
    case "immigration":
      return /\beu\b|efta|europa|european/iu.test(focus) ? topic.sources[1] : topic.sources[0];
    case "insurance":
      return /prämie|praemie|premium|vergleich|compare|стоимост/iu.test(focus) ? topic.sources[1] : topic.sources[0];
    case "business":
      return /aufenthalt|bewilligung|permit|внж/iu.test(focus) ? topic.sources[0] : topic.sources[1];
    default:
      return topic.sources[0];
  }
}

export function retrieve(question: string, premium: boolean, previousQuestions: readonly string[] = []) {
  const focus = normalizedText(question);
  // A new subject beats older chat context; use prior questions only for a short follow-up.
  const currentRanked = rank(focus);
  const explicitBooking = bookingIntent.test(focus);
  const contextualFocus = normalizedText(previousQuestions.slice(-2).join(" "));
  const contextualQuestion = /^(und |was |wie |welch\w* |wo |wann |warum |kann |muss |soll |and |what |how |where |when |which |а |как |что |где |когда )|dafür|dabei|dazu|damit|that|those|это|этого/iu.test(focus);
  const ranked = currentRanked.length || explicitBooking ? currentRanked : contextualQuestion || careerSupportIntent.test(focus) ? rank(contextualFocus) : [];
  const effectiveFocus = currentRanked.length ? focus : focus + " " + contextualFocus;
  const primary = ranked[0]?.topic;
  const careerSupport = primary?.id === "jobs" && careerSupportIntent.test(focus);
  const wantsSupport = !!primary && (supportIntent.test(focus) || careerSupport);
  // Don't keep advertising the same call in follow-ups; an explicit fresh request always wins.
  const offeredBefore = previousQuestions.slice(-2).some((q) => bookingIntent.test(q) || (supportIntent.test(q) && rank(normalizedText(q)).length > 0) || (careerSupportIntent.test(q) && rank(normalizedText(q))[0]?.topic.id === "jobs"));
  const wantsBooking = explicitBooking || (wantsSupport && !offeredBefore);
  const followUp = !currentRanked.length && !!primary && !explicitBooking;

  const ownLimit = followUp ? (wantsBooking ? 2 : 1)
    : explicitBooking || wantsSupport || practicalIntent.test(effectiveFocus) || currentRanked.length > 1 ? MAX_OWN_LINKS : 2;
  const own: Reference[] = [];
  const add = (ref?: Reference) => {
    if (ref && own.length < ownLimit && !own.some((r) => r.url === ref.url)) own.push(ref);
  };
  // Explicit booking requests are a direct service request, not a generic promotion.
  if (explicitBooking) add(PERSPECTIVE);
  if (primary) {
    const tools = orderedTools(primary, effectiveFocus, premium);
    add(tools[0]);
    // Reserve one place for an appropriate community or personal support option.
    if (!followUp && (practicalIntent.test(effectiveFocus) || wantsSupport) && (!wantsBooking || own.length < ownLimit - 1)) add(groupRef(primary, premium));
    if (wantsBooking) add(PERSPECTIVE);
    // For multi-topic questions, make room for a relevant second topic.
    if (ranked[1] && currentRanked.length > 1) add(orderedTools(ranked[1].topic, effectiveFocus, premium)[0]);
    for (const ref of tools) add(ref);
  }
  const external = primary && (!followUp || officialIntent.test(focus)) ? externalRef(primary, effectiveFocus) : undefined;
  // No generic external portal or sales call if we cannot determine the subject.
  const facts = ranked.map(({topic}) => topic.facts);
  if (own.some((ref) => ref.type === "service")) facts.push("Das LebenPlus-Perspektivgespräch ist kostenlos und unverbindlich und hilft, Chancen, Startkosten und den persönlichen Fahrplan für die Schweiz einzuordnen. Es ist optional und keine Garantie für Ergebnisse.");
  return { facts: facts.join("\n"), sources: [...own, ...(external ? [external] : [])] };
}

/** Even if a model ignores the prompt, never display its invented URLs as recommendations. */
export function removeModelLinks(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\(https?:\/\/[^\s)]+\)/gi, "$1")
    .replace(/(?:https?:\/\/|www\.)[^\s<>"\]]+/gi, "")
    .trim();
}
