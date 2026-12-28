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
| `einwanderungscheckliste/` | Kopie aus `lebenschweiz/einwanderungshilfe` (Ordner `einwanderungscheckliste/`) |
