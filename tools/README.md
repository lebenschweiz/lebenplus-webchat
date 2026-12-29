# Geschützte Tools

Die früheren Telegram-Mini-Apps (`t.me/gehalt_bot/…`) als statische Webseiten.
Sie liegen bewusst **nicht** in `public/`: ausgeliefert werden sie nur über
`/tools/<name>/…` (siehe `src/app/tools/[tool]/[[...path]]/route.ts`), und
das nur für angemeldete Mitglieder mit Abo.

Neues Tool: Ordner `tools/<name>/` mit `index.html` anlegen, Namen in
`src/lib/tools.ts` eintragen und im Chat den Telegram-Link darauf umbiegen
(`MINI_APPS` in `src/lib/flow/flows.ts`).

| Ordner | Quelle |
|---|---|
| `bewerbungstraining/` | Eigenes Tool: 20 Workbooks/Checklisten in 5 Phasen (Inhalte in `data.js`, Eingaben nur im localStorage, eigenes Design über `<html data-lp-native>`). Verlinkt aus den Leitfäden-Nachrichten (`TRAINING_PHASES` in `flows.ts`). |
| `einwanderungscheckliste/` | Kopie aus `lebenschweiz/einwanderungshilfe` (Ordner `einwanderungscheckliste/`) |
| `autoguideswiss/` | autoguideswiss.netlify.app (Mini-App `autoguideswiss`) |
| `bewerbungsenden/` | Eigenes Formular „Unterlagen prüfen lassen“ (ersetzt sendvita2lp.netlify.app/EmailJS): Upload von bis zu 3 PDF/Word-Dateien, Versand per Mail über `/api/unterlagen` (Brevo), Dateien werden nicht gespeichert. |
| `bewilligungsberatung/` | bewilligungsberatung.netlify.app (Mini-App `bewilligungsberatung`) |
| `bruttonettorechner/` | bruttonettorechner.netlify.app (Mini-App `bruttonettorechner`) |
| `budget-rechner/` | budget-rechner.netlify.app (Mini-App `budget_rechner`) |
| `drei-saeulen-prinzip/` | drei-saeulen-prinzip.netlify.app (Mini-App `drei_saeulen_prinzip`) |
| `gehaltsrechner/` | gehaltsrechnermedian.netlify.app (Mini-App `gehaltsrechner`) |
| `immobilieninvestmentguide/` | immobilien-invest-guide.netlify.app (Mini-App `immobilieninvestmentguide`) |
| `immobilienkaufpreismonitor/` | immobilienkaufpreismonitor.netlify.app (Mini-App `immobilienkaufpreismonitor`) |
| `job-ampel-schweiz/` | job-ampel-schweiz.netlify.app (Mini-App `job_ampel_schweiz`) |
| `jobmarktanalyse/` | jobmarktanalyse.netlify.app (Mini-App `jobmarktanalyse`) |
| `jobportaleswiss/` | jobportaleswiss.netlify.app (Mini-App `jobportaleswiss`) |
| `kitakostenrechner/` | kitakostenrechner.netlify.app (Mini-App `kitakostenrechner`) |
| `lagerraumguide/` | lagerung-guide.netlify.app (Mini-App `lagerraumguide`) |
| `mietpreisrechner/` | mietpreisberechnung.netlify.app (Mini-App `mietpreisrechner`) |
| `recruiteranfrage/` | recruiteranfrage.netlify.app (Mini-App `recruiteranfrage`) |
| `selbststaendigkeitsguide/` | selbststaendigkeitsguide.netlify.app (Mini-App `selbststaendigkeitsguide`) |
| `umzugsratgeber/` | umzugsratgeber.netlify.app (Mini-App `umzugsratgeber`) |
| `versicherungsguide/` | lp-versicherungsguide.netlify.app (Mini-App `versicherungsguide`) |
| `wohnortwahlanalyse/` | wohnortwahlanalyse.netlify.app (Mini-App `wohnortwahlanalyse`) |
| `wohnungsfinder/` | wohnungsfinder.netlify.app (Mini-App `wohnungsfinder`) |

Die Netlify-Seiten sind Stand 2026-12-28 kopiert (je eine `index.html`, Bibliotheken per CDN).
