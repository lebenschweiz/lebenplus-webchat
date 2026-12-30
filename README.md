# Lebenplus Web-Chat

Nachbau der ManyChat-Automation „Lebenplus Groundzero Bot" als eigenständiger
Web-Chat: Besucher chatten direkt im Browser statt in Telegram, die Flow-Logik
läuft serverseitig in einer eigenen Engine.

## Stand

**Alle 9 aktiven Flows der Automation sind übernommen** — 185 Schritte mit
echten Texten, Bildern, Buttons und Bedingungen aus ManyChat. 263 Sprünge
geprüft, keine toten Verweise.

| Flow | Schritte |
|---|---|
| Lebenplus Groundzero Bot (`tg_welcome`) | 162 |
| GW_Verify_Subscription | 8 |
| Unsubscribe from Telegram | 4 |
| 00 - AGB GATE | 3 |
| Telegram Default Reply, Subscribe to Telegram, Persönliche Beratung | je 2 |
| Telegram Hilfemenü, Test Gatekeeper NEU | je 1 |

Nicht übernommen: die beiden Arbeitskopien `Lebenplus Groundzero Bot copy`
(156 Schritte) und `copy 2` (151) — Duplikate des Live-Flows.

## Starten

```bash
npm run dev
```

### Von einem anderen Gerät im Netz

Der Dev-Server ist unter der LAN-Adresse erreichbar (z. B.
`http://192.168.178.35:3000`). Damit die Seite dort nicht nur angezeigt wird,
sondern auch reagiert, muss der Host in `allowedDevOrigins` stehen — sonst
blockiert Next den Zugriff auf `/_next/hmr`, das Client-JS hydriert nicht und
nichts lässt sich anklicken. Weitere Geräte ohne Codeänderung freigeben:

```bash
DEV_ORIGINS=192.168.178.50 npm run dev
```

Betrifft nur `next dev` — der Production-Build kennt diese Einschränkung nicht.

Ohne `STRIPE_SECRET_KEY` läuft die App im Simulationsmodus: jede E-Mail auf
`@test.*` gilt als zahlender Kunde. Ohne `BREVO_API_KEY` (bzw. `RESEND_API_KEY`) steht der
Login-Link im Terminal statt in einer Mail. Vorlage: `.env.local.example`.

## Online stellen

Die App speichert Sessions und Verlauf in einer SQLite-Datei. Sie braucht
deshalb einen Hoster mit **dauerhaftem Speicher** — auf Vercel & Co. (Serverless)
ginge der Verlauf bei jedem Neustart verloren. Das `Dockerfile` im Repo läuft
auf jedem Docker-Hoster; empfohlen ist [Railway](https://railway.com):

1. Bei Railway mit dem GitHub-Konto anmelden, **New Project → Deploy from
   GitHub repo** → `lebenschweiz/lebenplus-webchat`. Build und Start stehen in
   `railway.json` (Dockerfile, Health-Check, genau eine Instanz, weil die
   Chatgruppen ihre Live-Updates im Prozess verteilen).
2. Im Service **Volume hinzufügen**, Mount-Pfad `/data`. Dort liegt
   `chat.db` (Pfad per `CHAT_DB_PATH` im Image voreingestellt).
3. Unter **Settings → Networking → Generate Domain** eine öffentliche Adresse
   erzeugen (Port `3000`). Eigene Domain optional ebenda.
4. Jeder Push auf `main` deployt automatisch neu.
5. Ohne `BREVO_API_KEY` werden keine Login-Mails verschickt: der Link steht
   dann in den **Deploy Logs** (`[login] … Login-Link fuer …`). So kann man
   sich zum Testen trotzdem anmelden.

Umgebungsvariablen (alle optional, unter **Variables** setzen, nie ins Repo):

| Variable | Wann |
|---|---|
| `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID` | erst wenn Stripe scharfgeschaltet wird. Ohne ist Premium online nur für `PREMIUM_EMAILS` frei (der `@test.*`-Simulationsmodus gilt nur lokal) |
| `APP_URL` | öffentliche Adresse, z. B. `https://lebenplus.up.railway.app`. Auf Railway optional (dann gilt die erzeugte Domain), bei eigener Domain setzen |
| `RESEND_API_KEY`, `MAIL_FROM` | nur als Ersatz, falls Brevo wegfällt: Versand über [Resend](https://resend.com), Absender-Domain dort bestätigen |
| `BREVO_API_KEY` | für alle Mails: Login-Links und „Unterlagen prüfen lassen“ (Lebenslauf per Mail mit Anhang ans Team, `/tools/bewerbungsenden`). Versand über die HTTP-API von [Brevo](https://www.brevo.com), Absender `team@lebenplus-community.ch` (Domain dort authentifiziert). SMTP geht auf Railway Hobby nicht |
| `BEWILLIGUNGSBERATUNG_TO` | optional: Empfänger der Bewilligungsberatung (Standard wie `UNTERLAGEN_TO`); Versand über den bestehenden Brevo-Maildienst |
| `JOBS_BEWERBUNG_TO` | optional: Empfänger der Job-Anfragen von lebenplus-jobs.ch (Standard wie `UNTERLAGEN_TO`) |
| `UNTERLAGEN_TO`, `MAIL_SENDER` | optional: Empfänger der Unterlagen (Standard `lebenschweizconsulting@gmail.com`) und Absender (`Name <adresse>`) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | für „Mit Google anmelden“, ohne fehlt der Button |
| `PREMIUM_EMAILS` | kommagetrennte Adressen, die ohne Abo freigeschaltet sind (Team, Sonderfälle) |
| `ADMIN_EMAILS` | kommagetrennte Adressen, die in den Chatgruppen fremde Nachrichten löschen dürfen |

## Login und Premium

Besucher können den Chat ohne Konto nutzen. Für die Premiumzweige der Flows
(alle Stellen, an denen ManyChat `ActiveSubscription` prüft) muss man
angemeldet sein **und** ein aktives Abo haben.

- **Anmelden** unter `/login`: per Login-Link an die E-Mail-Adresse (kein
  Passwort) oder mit Google. Beide Wege führen bei gleicher Adresse ins
  selbe Konto.
- **Premium** heißt: zur Konto-Adresse gibt es bei Stripe ein Abo im Status
  `active`, `trialing` oder `past_due`. Damit zählen auch Abos aus dem
  Telegram-Zahlungsbot, solange der Kunde sich mit derselben Adresse anmeldet.
  Der Status wird 10 Minuten zwischengespeichert; „Zugriff prüfen“ im Chat
  und die Rückkehr aus dem Checkout fragen sofort neu.
- **Kontoseite** `/konto`: Status, „Premium freischalten“ (Stripe Checkout),
  „Abo verwalten“ (Stripe-Kundenportal, dort im Dashboard aktivieren), Abmelden.
- Die Paywall-Nachrichten im Chat verweisen statt auf den Telegram-Bot auf
  `/konto`; `GW_Verify_Subscription` prüft das Konto statt der `TG_ID`
  (beides in `flows.ts`).

Google einrichten: in der [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
einen OAuth-Client vom Typ „Webanwendung“ anlegen, als Weiterleitungs-URI
`<APP_URL>/api/auth/google/callback` eintragen.

Ein ManyChat-API-Key wird zur Laufzeit nicht gebraucht: die Flows sind in den
Code übersetzt.

Lokal testen: `docker build -t lebenplus-webchat . && docker run -p 3000:3000 -v lebenplus-data:/data lebenplus-webchat`

## Aufbau

| Datei | Zweck |
|---|---|
| `src/lib/flow/types.ts` | Datenmodell, bildet die ManyChat-Primitive 1:1 ab |
| `src/lib/flow/engine.ts` | Führt Flows aus, verwaltet Tags, Felder und Position |
| `src/lib/flow/flows.generated.ts` | **Automatisch erzeugt** — nicht von Hand ändern |
| `src/lib/flow/flows.ts` | Einstiegspunkt, Ort für bewusste Abweichungen |
| `src/lib/flow/handlers.ts` | Externe Aktionen (Abo-Prüfung) |
| `src/lib/db.ts` | Gemeinsame SQLite-Verbindung (`node:sqlite`, keine Dependency) |
| `src/lib/store.ts` | Sessions und Verlauf |
| `src/lib/auth/` | Konten, Login-Link, Google-Login, Anmelde-Cookie |
| `src/lib/billing.ts` | Premium-Status und Checkout über die Stripe-REST-API |
| `src/app/login`, `src/app/konto` | Anmelde- und Kontoseite |
| `src/app/api/chat/route.ts` | HTTP-Schnittstelle, Session per Cookie |
| `src/app/api/import/route.ts` | Nimmt Flow-Dumps entgegen (nur Dev) |
| `src/components/Chat.tsx` | Chat-Oberfläche: Verlauf, Quick Replies, Composer |
| `src/components/RichText.tsx` | Rendert ManyChat-Texte (Umbrüche, Trennlinien, Links) |
| `src/components/icons.tsx` | Inline-SVG-Icons, keine Icon-Dependency |
| `scripts/convert-manychat.mjs` | Übersetzt Dumps in Flow-Definitionen |

## Oberfläche

- **Zurück-Navigation** — jeder Schritt wird serverseitig als Snapshot
  gesichert (`snapshots`-Tabelle); der Pfeil im Header stellt den vorherigen
  Zustand wieder her und schneidet den Verlauf entsprechend zurück. Bei einem
  Baum mit 162 Schritten ist das der wichtigste Ausweg aus einer Sackgasse.
- **Tipp-Indikator mit Lesepause** vor jeder Bot-Antwort, Dauer abhängig von
  der Textlänge. `Smart Delay`-Nodes aus ManyChat steuern ihn direkt.
- **Freitext bleibt immer möglich**, auch wenn Buttons angeboten werden —
  so verhält sich auch das Original.
- **Link-Buttons sind echte `<a>`-Elemente**: Mittelklick und „Link kopieren"
  funktionieren, und sie erzeugen keine zweite Bot-Nachricht.
- **Bilder** öffnen sich per Klick in einer Lightbox (Esc schließt).
- Light und Dark über Systemeinstellung, ab 375 px nutzbar, respektiert
  `prefers-reduced-motion`.

## Prozessboard (Flows ansehen und bearbeiten)

Unter **`/admin/flows`** zeigt die App alle Chat-Flows wie der
ManyChat-Builder: jeder Schritt als Karte mit Text, Bild, Buttons und Links,
Verbindungen als Linien. Nur für Moderatoren (`ADMIN_EMAILS`); der Link
steht auch auf der Kontoseite.

- **Suche** über alle Flows nach Text, Button-Beschriftung oder URL; der Reiter
  **Alle Links** listet jeden Link-Button (Telegram-Links orange).
- **Klick auf eine Karte** öffnet die Bearbeitung: Text, Bild, Buttons
  (Beschriftung, Link oder Sprungziel, Reihenfolge, hinzufügen/entfernen) und
  „weiter zu“. Bei Bedingungen und Aktionen lassen sich nur die Ziele ändern.
- `↩` an einem Button heißt Sprung zurück (z. B. Hauptmenü), `↪` Sprung in
  einen anderen Flow — beides anklickbar.

Gespeichert wird als Überschreibung pro Schritt in der Tabelle
`flow_overrides` der `chat.db` (Volume `/data`), siehe
`src/lib/flow/overrides.ts`. Der Chat nutzt Änderungen sofort, sie überleben
Deployments, und ein neuer ManyChat-Import überschreibt sie nicht.
„Auf Original zurücksetzen“ löscht die Überschreibung, dann gilt wieder der
Stand aus dem Code. Neue Schritte oder Flows anlegen geht im Board noch nicht.

## Weitere Flows übernehmen

Die ManyChat API gibt Flow-Inhalte nicht heraus (alle Content-Endpoints
antworten 404). Die Daten stammen deshalb aus dem **Basic Builder**, wo das
gerenderte Datenmodell im Seiten-State liegt:

1. In ManyChat den Flow öffnen und auf **Go To Basic Builder** wechseln.
2. Jeden Schritt auswählen und das Datenmodell einsammeln — der Builder lädt
   Blöcke und Buttons nur für den gerade gewählten Schritt.
3. Ergebnis als `data/manychat/<flow-ns>.json` ablegen.
4. `node scripts/convert-manychat.mjs` erzeugt daraus
   `src/lib/flow/flows.generated.ts` neu.

Die Flow-IDs (`ns`) liefert die ManyChat API über `/fb/page/getFlows`.

### Abbildung

| ManyChat | hier |
|---|---|
| Content-Step (`telegram`) | `{ type: "message" }` mit Text, Bild und Buttons |
| Button `content` | `goto: { node }` |
| Button `url` | `url` — Auswahl bleibt offen |
| Condition (`case`/`default`) | `{ type: "condition", if, then, else }` |
| Filter `cuf_13947804 = TRUE` | `{ type: "field_is", field: "ActiveSubscription", value: true }` |
| Custom Field | `Session.fields` |
| Tag | `Session.tags` |

## Unterschiede zum ManyChat-Original

Bewusste Abweichungen, weil der Kanal ein anderer ist:

- **Keine Telegram-ID.** Das Custom Field `TG_ID` hat im Web keinen Sinn;
  als Identitätsmerkmal für den Stripe-Abgleich dient die E-Mail-Adresse.
- **Instagram-Automation entfällt.** Der Kommentar-Trigger „Quick Automation EN"
  und „Auto-DM links from comments" haben im Web-Chat keine Entsprechung.
- **Delays sind rein visuell.** Statt verzögert zuzustellen zeigt der Client
  für die Dauer den Tipp-Indikator.
- **URL-Buttons** öffnen einen neuen Tab und lassen die Auswahl stehen, statt
  die Konversation zu beenden.

## Offen

Zwei Dinge stehen im Datenmodell des Builders schlicht nicht drin und müssen
aus ManyChat ergänzt werden. Beide sind im generierten Code als
`TODO`-Kommentar markiert:

- **9 „Start Automation"-Sprünge** ohne auslesbares Ziel und **6 Action-Nodes**
  ohne Inhalt. Die sichtbaren davon sind in `flows.ts` überbrückt: unbekannter
  Text bekommt einen Hinweis mit Menü-Button, neue Besucher sehen zuerst das
  AGB-Gate, „Ich akzeptiere" setzt `AGB_ACCEPTED` und führt ins Hauptmenü
  (bleibt auch nach „Neu starten“ gültig), „1:1-Beratung buchen" ohne Abo
  zeigt die Paywall.
- **Inline-Link-Buttons** (`<<inline-button-anchor:…>>`) fehlen im Export. Ihre
  Ziele sind in `INLINE_LINKS` (`flows.ts`) nachgetragen (Stand 2026-12-29,
  aus dem ManyChat-Builder) und erscheinen als Link-Buttons.
- Jede Nachricht ohne Buttons am Ende eines Zweigs bekommt „Zum Hauptmenü".

Außerdem:

- **Stripe scharfschalten**: `STRIPE_SECRET_KEY` und `STRIPE_PRICE_ID` setzen,
  mehr braucht es nicht
- Optional: Admin-Dashboard auf Basis von `store.list()` (das Prozessboard deckt nur die Flows ab)

## Chatgruppen

Die fünf Telegram-Gruppen des Originals (Jobs, Wohnen, Selbstständige,
Eltern, LPG Core) laufen als eigene Gruppenchats unter `/gruppen`. Die
Bot-Buttons, die bisher Telegram-Einladungslinks öffneten, führen jetzt dorthin.

- Zugang wie im Original: **Jobs** für alle Angemeldeten, die anderen vier nur
  mit aktivem Abo. Festgelegt in `src/lib/groups.ts`.
- Wer sich per E-Mail-Link anmeldet, legt beim ersten Besuch einen
  Anzeigenamen fest; die E-Mail-Adresse sieht in den Gruppen niemand.
- Neue Nachrichten kommen per Server-Sent Events in Echtzeit. Der Event-Bus
  lebt im Serverprozess — passt zu einer Instanz mit SQLite-Volume. Wer auf
  mehrere Instanzen skaliert, muss ihn ersetzen (z. B. Postgres LISTEN/NOTIFY).
- Eigene Nachrichten lassen sich löschen, Adressen in `ADMIN_EMAILS` dürfen
  alle löschen.

## Als App (iOS und Android)

Lebenplus gibt es zusätzlich als native App. Sie ist eine Hülle
([Capacitor](https://capacitorjs.com)) um die online gestellte Webapp: Chat,
Chatgruppen, Login und Premium laufen weiter auf dem Server, jede Änderung an
der Webapp ist sofort auch in der App. Ohne Internet zeigt die App die Seite
aus `mobile/www`.

Voraussetzungen: Node 24, für Android [Android Studio](https://developer.android.com/studio),
für iOS ein Mac mit Xcode.

```bash
# Adresse der online gestellten Webapp in die App eintragen und Projekte aktualisieren
LEBENPLUS_URL=https://deine-domain.ch npm run app:sync

npm run app:android   # öffnet Android Studio -> Run
npm run app:ios       # öffnet Xcode -> Run (nur auf dem Mac)
```

Zum Testen im Heimnetz geht auch `LEBENPLUS_URL=http://192.168.178.35:3000`.

**Login in der App.** Google erlaubt die Anmeldung nicht in eingebetteten
Browsern. Die App öffnet „Mit Google anmelden“ deshalb im System-Browser und
springt danach über `ch.lebenplus.app://login` zurück. Login-Links aus der Mail,
die in der App angefordert wurden, führen ebenfalls zurück in die App. Beide
Tokens sind an ein Geheimnis gebunden, das nur in der App liegt, damit eine
fremde App den Rücksprung nicht abfangen kann.

**Vor der Veröffentlichung im Store**
- App-ID `ch.lebenplus.app` in `capacitor.config.ts` prüfen (danach nicht mehr änderbar).
- Echtes Logo statt Platzhalter „L+“ (Icons in `public/`, `android/…/mipmap-*`, `ios/…/AppIcon.appiconset`).
- Apple Developer Program (99 USD/Jahr) und Google Play Console (einmalig 25 USD).
- Premium-Abo über Stripe: Apple und Google haben eigene Regeln für den Verkauf
  digitaler Abos in Apps. Vor dem Einreichen klären, ob der Kauf in der App
  angeboten werden darf oder nur auf der Website.

## LebenPlus KI-Assistent (Beta)

`/assistent` ist über den Hauptchat, die Gruppenübersicht und das Premium-Konto
erreichbar. Zusätzlich werden nach akzeptierten AGB nicht zu einem Menü-Keyword
oder einer erwarteten Formulareingabe passende freie Fragen direkt im Hauptchat
beantwortet. Vor der ersten KI-Frage wird separat eingewilligt; der KI-Verlauf
bleibt nur im Browser-Arbeitsspeicher. Menü-Buttons bleiben aktiv, und nur
die vorherigen KI-Nachrichten werden an den Anbieter gesendet, keine
Menü-/Formularantworten. Beide Oberflächen verwenden dieselbe autorisierte
API und dieselben Kostenlimits; keine automatische Gruppen-Kommentierung.
Zum Aktivieren in Railway einen **eigenen OpenAI-Projekt-API-Key**
als `OPENAI_API_KEY` hinterlegen (nicht in Git, nicht im Browser). Die API wird
separat von einem ChatGPT-Abo abgerechnet. `LP_AI_ENABLED=false` schaltet ihn sofort
ab; Standard ist Premium-Zugang, `LP_AI_ACCESS=members` erlaubt alle eingeloggten
Mitglieder. Erst nach Prüfung der Datenverarbeitung und Datenschutzerklärung
für Mitglieder aktivieren.

Es wird ausschließlich `gpt-6-luna` mit Responses API (`store: false`) verwendet,
ohne Websuche, Tools oder Dateien als Modellfunktionen. Kuratierte Notizen und
offizielle Links befinden sich in `src/lib/assistant/knowledge.ts` (Stand
30.12.2026); redaktionell regelmässig erneuern. Empfehlungen zu registrierten
App-Tools respektieren die bestehenden Zugriffsrechte. Pro Antwort erscheinen
maximal drei passende eigene Mini-Apps, Community-Gruppen oder eigene Angebote
(vorrangig) und maximal ein nützlicher externer amtlicher Quellenlink.
Ein kostenloses Perspektivgespräch auf lebenplus-community.ch/gespraech/ wird
bei persönlichem Unterstützungsbedarf oder ausdrücklicher Nachfrage
zurückhaltend empfohlen, nicht bei jeder Sachfrage. Folgefragen zeigen weniger
Links; Modell-URLs werden verworfen. Rechts- und Steuerfragen
werden nicht verbindlich beantwortet. Das System überträgt die Frage und bis zu
sechs zurückliegende Nachrichten, keine Konto-/Gruppendaten. Die App speichert
den persönlichen KI-Chat nicht dauerhaft; OpenAI kann Anfragen zur
Missbrauchskontrolle vorübergehend aufbewahren. Die Weitergabe wird vorher im
Chat erklärt und muss bestätigt werden.

Kostenkontrolle: standardmässig 8 USD pro UTC-Kalendermonat
(`LP_AI_MONTHLY_USD`, zulässig 0–10 USD, ungültige Werte sperren Anfragen).
Für das fest konfigurierte Modell werden die Standardraten vom 30.12.2026
(0,10 USD/M Input, 0,50 USD/M Output) mit dem Faktor zwei kalkuliert.
Vor jedem Request reserviert eine SQLite-Transaktion die konservative Obergrenze;
danach wird anhand der vom Anbieter gemeldeten Nutzung abgerechnet. Bei
unklarem Verbrauch bleibt die Reservierung bestehen. Zusätzlich 20 Fragen pro
Tag, 120 pro Monat, acht Sekunden Abstand pro Mitglied. Nur Nutzungszähler,
keine Nachrichten in der Tabelle `assistant_usage`. Separate OpenAI-Projekt-
Budgetwarnungen einrichten. Das appseitige Limit ist kein hartes Limit für
andere API-Nutzung, geänderte Anbieterpreise, Steuern oder Wechselkurse.

Test: `node --experimental-transform-types --test scripts/test-inline-assistant.mjs scripts/test-assistant.mjs`
prüft Routing, unveränderte Flow-Speicherung, Einwilligung, Berechtigung und Limits
mit isolierter SQLite-Datenbank und simuliertem Anbieter.

## Internes Analytics-Dashboard

Unter `/admin/analytics` (Konto → Analytics) erhalten ausschliesslich
`ADMIN_EMAILS` Zugriff auf ein separates Dashboard; auch die API prüft
die Moderator-Berechtigung. Es werden nur aggregierte Daten angezeigt:

- Brevo live (read-only): Listen 3 – Fahrplan und 7 – Webinar, via
  `ANALYTICS_BREVO_LIST_IDS` anpassbar. Dedupliziert anhand Brevo-ID und
  gruppiert nach Kontakt-Erstellungsdatum in Europe/Zurich (kein erneuter
  Lead, wenn ein vorhandener Kontakt später einer Liste hinzugefügt wird).
  Test-/Team- und offenkundige Musterdaten werden technisch gekennzeichnet;
  zusätzliche interne Adressen über `ANALYTICS_EXCLUDE_EMAILS`. Die bisher
  manuell bereinigte Lead-Tabelle kann deshalb abweichen. Brevo-Fehler
  werden angezeigt; keine stillschweigende Null. Kein PII-Cache.
- CV-Eingänge (je erfolgreiche Formularsendung, nicht je Dokument):
  `/api/unterlagen`, `/api/jobs-bewerbung` (nur mit CV) und der
  geschützte `/api/recruiteranfrage` (Recruiter Match mit CV, jetzt ebenfalls
  über vorhandenen Brevo-Versand). Persistiert sind nur Tageszähler und
  Formularquelle; keine Kontaktangaben, Dokumente oder Dateien.
  Historisch werden, sofern aus Brevo abrufbar, in der letzten 30-Tage-Periode
  frühere App-„Unterlagen-Check“-Sendungen vor Beginn der Zählung aus
  Mail-Metadaten bestimmt; ältere/externe/unklare CVs müssen als zusätzliche
  Tageswerte manuell ergänzt werden (nicht doppelt zählen).
- Videos werden mit Datum, Kanal, Titel und optionalem HTTPS-Link erfasst
  und erhalten einen eindeutigen Tracking-Link zur LebenPlus-Startseite
  (`utm_content=lpv-…`). Die Startseite erfasst dieses Attribut in Brevo.
  Direkte Zuordnung nach gespeicherter Video-ID, Tageswerte und 3-Tages-
  Fenster gegenüber dem 7-Tages-Durchschnitt werden getrennt angezeigt.
  Datums-Korrelation ist kein Kausalnachweis; weitere Formulare müssen die
  Video-ID ebenfalls übergeben, damit sie direkt zuordenbar sind.
- Filter, Tagesdetails, CSV-Export aggregierter Tageswerte; keine zusätzlichen
  API-Abos. Der Server ruft Brevo beim Öffnen/Refresh ab, Cache zwei Minuten.
