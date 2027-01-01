import type { Lang } from "../i18n/lang";

type Copy = readonly [title: string, subtitle: string];
type Topic = {
  icon: "tools" | "jobs" | "ai" | "home" | "guide" | "move" | "people" | "shield" | "mic" | "chat" | "phone" | "map";
  photo: string;
  copy: Record<Lang, Copy>;
};

const photos = "/bilder/themen/";
const suisse = "/bilder/schweiz/";
function topic(icon: Topic["icon"], photo: string, de: Copy, en: Copy, ru: Copy): Topic {
  return { icon, photo: photo.startsWith("/") ? photo : photos + photo + ".webp", copy: { de, en, ru } };
}

export const TOPIC_BANNERS = {
  menu: topic("map", suisse+"brienzersee.webp", ["Dein Neustart", "Entdecke LebenPlus"], ["Your fresh start", "Explore LebenPlus"], ["Твой новый старт", "Открой для себя LebenPlus"]),
  guide: topic("guide", "bewerbung", ["Anleitung", "So funktioniert LebenPlus"], ["Getting started", "How LebenPlus works"], ["Инструкция", "Как работает LebenPlus"]),
  pathJob: topic("jobs", "jobs", ["Dein Weg: Job", "Arbeit in der Schweiz"], ["Your path: work", "Work in Switzerland"], ["Твой путь: работа", "Работа в Швейцарии"]),
  jobs: topic("jobs", "jobs", ["Aktuelle Jobs", "Dein nächster Karriereschritt"], ["Current jobs", "Your next career step"], ["Вакансии", "Следующий шаг в карьере"]),
  pathHome: topic("home", "wohnen", ["Dein Weg: Wohnen", "Dein Zuhause in der Schweiz"], ["Your path: housing", "Your home in Switzerland"], ["Твой путь: жильё", "Твой дом в Швейцарии"]),
  move: topic("move", "umzug", ["Dein Weg: Umzug", "Deinen Neustart planen"], ["Your path: moving", "Plan your fresh start"], ["Твой путь: переезд", "Планируй новый старт"]),
  moveTips: topic("move", "umzug", ["Umzugstipps", "Gut vorbereitet ankommen"], ["Moving tips", "Arrive well prepared"], ["Советы по переезду", "Подготовься к переезду"]),
  arrival: topic("map", "ankunft", ["Ankunft", "Die ersten Schritte"], ["Arrival", "Your first steps"], ["Прибытие", "Первые шаги"]),
  insurance: topic("shield", "dokumente", ["Versicherungsguide", "Versicherungen verstehen"], ["Insurance guide", "Understand insurance"], ["Страхование", "Гид по страховкам"]),
  settled: topic("home", "community", ["Eingelebt", "Ankommen und vernetzen"], ["Settling in", "Settle in and connect"], ["Адаптация", "Освойся и найди знакомых"]),
  motivation: topic("map", suisse+"stanserhorn.webp", ["Motivation", "Mut für deinen Neustart"], ["Motivation", "Confidence for your fresh start"], ["Мотивация", "Уверенность для нового старта"]),
  workLP: topic("jobs", "jobs", ["Arbeiten bei LebenPlus", "Gestalte unsere Mission mit"], ["Work with LebenPlus", "Help shape our mission"], ["Работа в LebenPlus", "Стань частью нашей миссии"]),
  moreMenu: topic("tools", "tools", ["Weitere Möglichkeiten", "Entdecke mehr von LebenPlus"], ["More possibilities", "Discover more from LebenPlus"], ["Другие возможности", "Узнай больше о LebenPlus"]),
  podcast: topic("mic", "podcast", ["Podcast mit uns", "Erzähle deine Geschichte"], ["Podcast with us", "Tell your story"], ["Подкаст с нами", "Расскажи свою историю"]),
  consult: topic("people", "beratung", ["Persönliche Beratung", "Deine nächsten Schritte"], ["Personal consultation", "Your next steps"], ["Личная консультация", "Твои следующие шаги"]),
  events: topic("people", "events", ["Events & Netzwerk", "Menschen kennenlernen"], ["Events & networking", "Meet new people"], ["События и связи", "Знакомься с людьми"]),
  contact: topic("phone", "kontakt", ["Kontakt zu uns", "Wir sind für dich da"], ["Contact us", "We are here for you"], ["Свяжись с нами", "Мы готовы помочь"]),
  permits: topic("guide", "dokumente", ["Bewilligungsberatung", "Aufenthalt und Arbeit"], ["Permit guidance", "Residence and work"], ["Разрешения", "Проживание и работа"]),
  applications: topic("guide", "bewerbung", ["Bewerbungen", "Schweiz-ready werden"], ["Applications", "Get Switzerland-ready"], ["Заявки на работу", "Подготовься к Швейцарии"]),
  housing: topic("home", "wohnen", ["Wohnung finden", "Dein Zuhause in der Schweiz"], ["Find housing", "Your home in Switzerland"], ["Поиск жилья", "Твой дом в Швейцарии"]),
  tools: topic("tools", "tools", ["Tools & Rechner", "Gehalt, Budget, Versicherungen"], ["Tools & calculators", "Salary, budget, insurance"], ["Инструменты", "Зарплата, бюджет, страховки"]),
  guides: topic("guide", "dokumente", ["Weitere Guides", "Wissen für deine Auswanderung"], ["More guides", "Knowledge for your move"], ["Другие гиды", "Знания для переезда"]),
  groups: topic("chat", "chat", ["Chatgruppen", "Austausch mit der Community"], ["Chat groups", "Connect with the community"], ["Чат-группы", "Общайся с сообществом"]),
  ai: topic("ai", "ai", ["KI-Assistent", "Antworten auf deine Fragen"], ["AI assistant", "Answers to your questions"], ["ИИ-помощник", "Ответы на твои вопросы"]),
} satisfies Record<string, Topic>;

export type TopicBannerId = keyof typeof TOPIC_BANNERS;

// Exact old ManyChat image keys, not heuristics on message language. Persisted
// transcripts and administrator-authored custom photos remain compatible.
const LEGACY: Readonly<Record<string, TopicBannerId>> = {
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_036e670e47c0cfcb8048b9b0ffde0de3.png": "menu",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_07a78a30a2909253efaf0245294b884c.png": "guide",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_308bd630a83736b3574bd2189a1ba043.png": "pathJob",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_07234399be1bcbc1cb2e94f469910985.png": "jobs",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_3b049274f33faeb82855366530f322bd.png": "pathHome",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_a5267e8959a33a4e57dd48d5a6c422d8.png": "move",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_0a4d6eec691c7ebb2e822aa69e89d201.png": "moveTips",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_5bbfe48faba09b0997fa222b6ff004c6.png": "arrival",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_5da9ed6cb81dfa6c7cb1a40842e12e51.png": "insurance",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_0415795f21e14c3ff0ec2d291f4b0f8b.png": "settled",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_b0a8469c5cf2bbd6d603420ffd50b89a.png": "motivation",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_cab814646746c3c8ae63461d892cc4d4.png": "workLP",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_660e6ec78644bfc3ac13d52dec2a5edf.png": "moreMenu",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_db19315fcc34de9053e461f0db6dcdc9.png": "podcast",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_a366be672ec520cf91031d63ed8b7301.png": "consult",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_ac506690486f9d33f00db68ef4b3afa9.png": "events",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_f4b8bdd2a6074a88a2b61905b3945429.png": "contact",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_ab9d00019cddd28be754d6b2deb4f44a.png": "permits",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_8d066877d82bd7e6e3ec50393e0eed10.png": "applications",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_64b4cbde4a77ebcd554f5f5254d52cb8.png": "jobs",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_0f665352e2116977997cbbd39288375f.png": "housing",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_cef0cfe4560a87cb0a9711163bf5eaba.png": "tools",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_a7109f4158ab5771c7e738dfb8d4afbd.png": "guides",
  "https://manybot-thumbnails.s3.eu-central-1.amazonaws.com/fb3616447/ca/big_008172905425f7a884b11e04f3c5919a.png": "groups",
};

export function topicBannerForImage(image: string | undefined): TopicBannerId | undefined {
  if (!image || !Object.hasOwn(LEGACY, image)) return undefined;
  return LEGACY[image];
}
