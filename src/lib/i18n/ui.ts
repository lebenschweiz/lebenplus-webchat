import type { Lang } from "./lang";

/**
 * Russische Texte der Oberfläche (Chat-Rahmen, Login, Konto, Gruppen,
 * Anleitung). Schlüssel ist der deutsche Text, so bleibt der Code lesbar und
 * ein fehlender Eintrag fällt einfach auf Deutsch zurück.
 * Die Chat-Inhalte selbst stehen in flows-ru.ts.
 */
const RU: Record<string, string> = {
  // Chat
  "schreibt …": "печатает …",
  "Online — antwortet sofort": "Онлайн — отвечает сразу",
  "Gespräch neu starten": "Начать разговор заново",
  "Chat-Verlauf löschen": "Удалить историю чата",
  "Chat-Verlauf löschen?": "Удалить историю чата?",
  "Alle Nachrichten in diesem Chat werden endgültig gelöscht. Danach startest du neu im Hauptmenü.":
    "Все сообщения в этом чате будут удалены навсегда. После этого ты начнёшь заново в главном меню.",
  Chatgruppen: "Чат-группы",
  Anmelden: "Войти",
  Konto: "Аккаунт",
  "Konto (Premium)": "Аккаунт (Premium)",
  "Bild vergrößern": "Увеличить изображение",
  "Zum neuesten Beitrag springen": "К последнему сообщению",
  Zurück: "Назад",
  "Zurück ins Menü": "Назад в меню",
  "… oder frei schreiben": "… или напиши сам",
  "Nachricht schreiben …": "Написать сообщение …",
  Senden: "Отправить",
  Abbrechen: "Отмена",
  Löschen: "Удалить",
  Schließen: "Закрыть",
  Hauptmenü: "Главное меню",
  "Unbekannter Fehler": "Неизвестная ошибка",
  "Verbindung fehlgeschlagen": "Нет соединения",
  "Chat konnte nicht geladen werden.": "Не удалось загрузить чат.",
  "Der Flow konnte nicht fortgesetzt werden.": "Не удалось продолжить диалог.",

  // Rahmen, Darstellung, Sprache
  "Zurück zum Chat": "Назад в чат",
  "Zum Chat": "В чат",
  Darstellung: "Оформление",
  Design: "Дизайн",
  Modus: "Режим",
  Hintergrund: "Фон",
  Sprache: "Язык",
  Community: "Community",
  Klassisch: "Классика",
  Hell: "Светлый",
  Dunkel: "Тёмный",
  Automatisch: "Авто",
  Foto: "Фото",
  "Ohne Bild": "Без фото",

  // Login
  "Bei Lebenplus anmelden": "Вход в Lebenplus",
  "Mitglieder schalten mit ihrem Konto alle Premiuminhalte im Chat frei. Ein Passwort brauchst du nicht.":
    "С аккаунтом участники получают доступ ко всем премиум-материалам в чате. Пароль не нужен.",
  "Wir haben dir eine Mail geschickt an": "Мы отправили письмо на",
  "Gib den 6-stelligen Code hier ein, dann bleibst du genau hier angemeldet. Schau notfalls auch im Spam-Ordner nach.":
    "Введи здесь 6-значный код, и ты войдёшь прямо здесь. Если письма нет, проверь папку «Спам».",
  "Code aus der Mail": "Код из письма",
  "Mit Google anmelden": "Войти через Google",
  oder: "или",
  "E-Mail-Adresse": "Адрес e-mail",
  "du@beispiel.de": "ty@primer.ru",
  "Neuen Code schicken": "Отправить новый код",
  "Login-Code schicken": "Отправить код для входа",
  "Nutze dieselbe E-Mail-Adresse, mit der du dein Abo bezahlt hast — darüber ordnen wir es deinem Konto zu.":
    "Используй тот же e-mail, с которого ты оплатил подписку, — по нему мы привяжем её к твоему аккаунту.",
  "Bitte gib eine gültige E-Mail-Adresse ein.": "Пожалуйста, введи правильный адрес e-mail.",
  "Wir haben dir gerade schon Links geschickt. Schau in dein Postfach oder versuch es in ein paar Minuten nochmal.":
    "Мы только что уже отправили тебе письмо. Проверь почту или попробуй снова через несколько минут.",
  "Die Mail konnte nicht verschickt werden. Bitte versuch es später nochmal.":
    "Не удалось отправить письмо. Пожалуйста, попробуй позже.",
  "Der Code stimmt nicht oder ist abgelaufen. Prüf die Ziffern oder fordere einen neuen Code an.":
    "Код неверный или устарел. Проверь цифры или запроси новый код.",
  "Dieser Login-Link ist abgelaufen oder wurde schon benutzt. Fordere einfach einen neuen an.":
    "Эта ссылка для входа устарела или уже использована. Просто запроси новую.",
  "Die Anmeldung mit Google hat nicht geklappt. Bitte versuch es nochmal oder nutze deine E-Mail-Adresse.":
    "Вход через Google не удался. Попробуй ещё раз или войди по e-mail.",
  "Anmeldung bestätigen": "Подтверждение входа",
  "Fast geschafft": "Почти готово",
  "Ein Klick noch, dann bist du angemeldet.": "Ещё один клик — и ты в аккаунте.",
  "Jetzt anmelden": "Войти сейчас",
  "Anmeldung läuft …": "Выполняется вход …",
  "In der Lebenplus-App öffnen": "Открыть в приложении Lebenplus",
  "Du hast den Link in der App angefordert, deshalb funktioniert er nur dort. Öffne ihn auf dem Handy, auf dem Lebenplus installiert ist.":
    "Ты запросил ссылку в приложении, поэтому она работает только там. Открой её на телефоне, где установлен Lebenplus.",
  "Zurück zur App": "Назад в приложение",
  Angemeldet: "Вход выполнен",
  "Du wirst gleich zurück in die Lebenplus-App geleitet.": "Сейчас ты вернёшься в приложение Lebenplus.",

  // Konto
  "Dein Konto": "Твой аккаунт",
  "Angemeldet als": "Вход выполнен как",
  "Premium freischalten": "Открыть Premium",
  "ist ein Premium-Tool. Mit dem Abo nutzt du es und alle anderen Premium-Inhalte.":
    "— это премиум-инструмент. С подпиской ты можешь пользоваться им и всеми другими премиум-материалами.",
  "Dieses Tool ist für Mitglieder mit Abo.": "Этот инструмент доступен участникам с подпиской.",
  "Die Bezahlung ist noch nicht eingerichtet. Bitte versuche es später noch einmal.":
    "Оплата пока не настроена. Пожалуйста, попробуй позже.",
  "Danke! Deine Zahlung wird noch verarbeitet. Lade die Seite in einem Moment neu, dann ist dein Zugang aktiv.":
    "Спасибо! Твой платёж ещё обрабатывается. Обнови страницу через минуту — и доступ будет активен.",
  "Premium aktiv ✅": "Premium активен ✅",
  "Du hast Zugriff auf alle Inhalte im Chat.": "У тебя есть доступ ко всем материалам в чате.",
  "Zu den Chatgruppen": "К чат-группам",
  "Abo verwalten": "Управлять подпиской",
  "Noch kein aktives Abo": "Подписки пока нет",
  "Mit einem Abo schaltest du alle Mitgliederinhalte im Chat frei, zum Beispiel den Bewilligungsguide, die Netzwerk-Events, die persönliche Beratung und die Chatgruppen der Community.":
    "С подпиской ты получаешь доступ ко всем материалам для участников в чате, например к гиду по разрешениям, нетворкинг-встречам, личной консультации и чат-группам сообщества.",
  "Schon bezahlt, zum Beispiel über Telegram? Dann melde dich mit derselben E-Mail-Adresse an, die du beim Bezahlen angegeben hast.":
    "Уже оплатил, например через Telegram? Тогда войди с тем же e-mail, который ты указал при оплате.",
  Abmelden: "Выйти",
  "Die Zahlungsseite konnte nicht geöffnet werden. Bitte versuch es gleich nochmal.":
    "Не удалось открыть страницу оплаты. Пожалуйста, попробуй ещё раз.",
  "Die Abo-Verwaltung ist gerade nicht erreichbar. Bitte versuch es später nochmal.":
    "Управление подпиской сейчас недоступно. Пожалуйста, попробуй позже.",

  // Gruppen
  "Tausch dich mit anderen aus, die denselben Weg in die Schweiz gehen. Die Gruppen ersetzen die bisherigen Telegram-Gruppen.":
    "Общайся с теми, кто идёт тем же путём в Швейцарию. Эти группы заменяют прежние группы в Telegram.",
  "Für die Gruppen musst du angemeldet sein.": "Чтобы попасть в группы, нужно войти.",
  "mit Abo": "по подписке",
  "Die Gruppe": "Группа",
  "ist für Lebenplus-Mitglieder mit Abo.": "доступна участникам Lebenplus с подпиской.",
  "Abo abschließen": "Оформить подписку",
  "Der Name muss 2 bis {max} Zeichen lang sein.": "Имя должно быть длиной от 2 до {max} символов.",
  "Wie sollen dich die anderen in den Gruppen sehen? Deine E-Mail-Adresse bleibt privat.":
    "Как тебя будут видеть другие в группах? Твой e-mail останется скрытым.",
  "Vorname oder Spitzname": "Имя или никнейм",
  "Weiter zur Gruppe": "Дальше в группу",
  "Alle Gruppen": "Все группы",
  "Verbinde …": "Подключение …",
  "Noch keine Nachrichten. Schreib die erste!": "Сообщений пока нет. Напиши первое!",
  "Nachricht löschen": "Удалить сообщение",
  "Nachricht an": "Сообщение в",
  "Senden fehlgeschlagen.": "Не удалось отправить.",
  "Bitte leg zuerst deinen Anzeigenamen fest.": "Сначала укажи своё отображаемое имя.",
  "Die Nachricht ist leer.": "Сообщение пустое.",
  "Diese Nachricht kannst du nicht löschen.": "Это сообщение ты не можешь удалить.",
  "Nicht so schnell — warte kurz.": "Не так быстро — подожди немного.",
  Jobs: "Работа",
  Wohnen: "Жильё",
  Selbstständige: "Самозанятые",
  Eltern: "Родители",
  "LPG Core": "LPG Core",
  "Jobsuche, Bewerbungen und Arbeitsalltag in der Schweiz.": "Поиск работы, заявки и рабочие будни в Швейцарии.",
  "Wohnungssuche, Besichtigungen, Mieten und Nachbarschaft.": "Поиск квартиры, осмотры, аренда и соседи.",
  "Gründen, Steuern und Kunden finden als Selbstständige.": "Открытие бизнеса, налоги и поиск клиентов для самозанятых.",
  "Kita, Schule und Familienleben in der Schweiz.": "Детский сад, школа и семейная жизнь в Швейцарии.",
  "Der innere Kreis der Lebenplus-Community.": "Внутренний круг сообщества Lebenplus.",

  // Anleitung
  Anleitung: "Инструкция",
  "So funktioniert Lebenplus": "Как работает Lebenplus",
  "In {n} Bildern. Rot markiert ist, worauf du tippst.": "В {n} картинках. Красным отмечено, куда нажимать.",
  "Tipp:": "Совет:",
  "Schreib „Menü“ in den Chat, dann bist du sofort im Hauptmenü. Mit „Hilfe“ bekommst du Unterstützung.":
    "Напиши в чат «меню» — и сразу окажешься в главном меню. Напиши «помощь» — и получишь поддержку.",
  "Fragen?": "Вопросы?",
  "Los geht's, zum Chat": "Поехали, в чат",
  "Mit Google oder per Code an deine E-Mail. Ein Passwort brauchst du nicht.":
    "Через Google или по коду на твой e-mail. Пароль не нужен.",
  "Anmeldeseite mit den Knöpfen „Mit Google anmelden“ und „Login-Code schicken“":
    "Страница входа с кнопками «Войти через Google» и «Отправить код для входа»",
  "Einmal zustimmen": "Один раз согласиться",
  "Tippe auf „Ich akzeptiere“. Das fragen wir nur beim ersten Mal.": "Нажми «Принимаю». Мы спрашиваем об этом только в первый раз.",
  "Chat mit dem Knopf „Ich akzeptiere“": "Чат с кнопкой «Принимаю»",
  "Thema wählen": "Выбрать тему",
  "Im Hauptmenü tippst du auf dein Thema, zum Beispiel Jobs, Wohnungen oder Tools.":
    "В главном меню нажми на свою тему, например «Работа», «Жильё» или «Инструменты».",
  "Hauptmenü mit Themen-Knöpfen wie Jobs, Wohnungen, Tools": "Главное меню с кнопками тем: работа, жильё, инструменты",
  "Schritt für Schritt weiter": "Шаг за шагом дальше",
  "Der Chat führt dich mit Knöpfen weiter. „Zurück“ geht einen Schritt zurück, „Zurück ins Menü“ zum Anfang.":
    "Чат ведёт тебя дальше кнопками. «Назад» — на шаг назад, «Назад в меню» — в начало.",
  "Ein Thema im Chat mit den Knöpfen „Zurück“ und „Zurück ins Menü“": "Тема в чате с кнопками «Назад» и «Назад в меню»",
  "Tools öffnen": "Открыть инструменты",
  "Unter „Tools“ findest du Rechner und Ratgeber. Ein Tipp öffnet das Tool.":
    "В разделе «Инструменты» есть калькуляторы и гиды. Одно нажатие открывает инструмент.",
  "Liste der Tools im Chat, „Gehaltsrechner“ ist markiert": "Список инструментов в чате, отмечен «Калькулятор зарплаты»",
  "Unten links im Tool bringt dich „Zurück zum Chat“ genau dorthin, wo du warst.":
    "Кнопка «Назад в чат» внизу слева в инструменте вернёт тебя точно туда, где ты был.",
  "Geöffnetes Tool mit dem Knopf „Zurück zum Chat“ unten links": "Открытый инструмент с кнопкой «Назад в чат» внизу слева",
  "Tausch dich mit anderen aus: Jobs, Wohnen, Selbständige, Eltern.": "Общайся с другими: работа, жильё, самозанятые, родители.",
  "Übersicht der Chatgruppen": "Обзор чат-групп",
  "Oben rechts": "Вверху справа",
  "Pfeilkreis: Gespräch neu starten. Personen: Chatgruppen. Figur: dein Konto.":
    "Круговая стрелка: начать разговор заново. Люди: чат-группы. Фигурка: твой аккаунт.",
  "Kopfzeile des Chats mit den drei Symbolen neu starten, Chatgruppen und Konto":
    "Шапка чата с тремя значками: заново, чат-группы и аккаунт",
  "Hier siehst du, ob Premium aktiv ist, und kannst dich abmelden.": "Здесь видно, активен ли Premium, и можно выйти.",
  "Kontoseite mit Hinweis „Premium aktiv“": "Страница аккаунта с надписью «Premium активен»",
};

const DICTS: Record<Lang, Record<string, string> | null> = { de: null, ru: RU };

export function translate(lang: Lang, de: string): string {
  return DICTS[lang]?.[de] ?? de;
}
