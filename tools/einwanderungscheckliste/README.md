# Einwanderungs-Checkliste Schweiz

Interaktive Checkliste für EU/EFTA-Bürger, die in die Schweiz ziehen. Statisch, ohne Build-Schritt.

- `index.html` – kompakte Ansicht
- `premium.html` – erweiterte Übersicht mit zusätzlichen Hinweisen
- Beide Seiten verwenden `data-lp-native` und folgen der Design- und Moduswahl in der Lebenplus-App.
- `assets/data.js` – **alle Inhalte** (Schritte, Fristen, Beträge, Quellen). Texte und Zahlen nur hier ändern.
- `assets/app.js` – Logik: Fristen ab Einreisedatum, Fortschritt (localStorage), Profil-Filter, Kalender-Export (.ics), Drucken
- `assets/checklist.css` – gemeinsame Aufgaben-Bausteine
- `assets/community.css` – natives Layout mit Farbvariablen aus `/lp/lp-tool.css`
- `assets/light.css` / `assets/premium.css` – alte Designs, nicht mehr eingebunden

## Inhalte pflegen

Jeder Punkt in `data.js` hat `sources` mit offiziellen Links (admin.ch, ch.ch, BAZG, BAG, BSV, SEM, ESTV).
Beträge, die sich jährlich ändern, bitte jeweils im Herbst prüfen und `stand` anpassen:

| Wert | Quelle |
| --- | --- |
| Säule 3a Maximalbetrag | bsv.admin.ch/de/beitrag-3-sauele |
| Serafe-Abgabe | serafe.ch |
| Familienzulagen Mindestansätze | bsv.admin.ch/de/zulagen-fuer-familien |
| Vignette | ch.ch/de/autobahnvignette |
| Freimengen / Wertfreigrenze | bazg.admin.ch |

## Lokal ansehen

Die Lebenplus-App im Repository lokal starten und (angemeldet) `/tools/einwanderungscheckliste/index.html` öffnen. Der Tool-Endpunkt fügt `/lp/tool-theme.js` ein und stellt die gemeinsamen Styles und Bilder bereit.
