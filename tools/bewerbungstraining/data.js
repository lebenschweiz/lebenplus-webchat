/*
 * Inhalte des Lebenplus-Bewerbungstrainings.
 *
 * Jedes Modul ist ein kurzer Text in einer einfachen Zeilen-Sprache
 * (siehe app.js, Funktion parse). Eine Zeile = ein Baustein:
 *   # Titel            Abschnitt (wird nummeriert)
 *   p Text             Absatz
 *   quote Text -- Wer  Zitat
 *   note Text          Hinweis-Kasten
 *   card Titel         Karte (gilt bis zur nächsten Karte oder zum nächsten Abschnitt)
 *   sub Text           kursive Unterzeile in einer Karte
 *   q Frage            Frage mit Antwortfeld (mehrzeilig)
 *   s Feld             kurzes Eingabefeld
 *   c Text             Häkchen (Text vor dem ersten ":" wird fett)
 *   li Text            Aufzählungspunkt
 *   h Text             Zwischentitel
 *   chips A | B | C    Auswahl zum Antippen (mehrere möglich)
 *   grid A | B | C     Tabelle zum Ausfüllen; danach "rows 4" oder "rows X | Y | Z"
 *   cols 2             die folgenden Karten des Abschnitts stehen nebeneinander
 *   values             Werkzeug Wertehierarchie (Auswahl, Paarvergleich, Rangliste)
 *   end                schliesst die aktuelle Karte
 * Eingaben werden nur im Browser gespeichert (localStorage), nie auf dem Server.
 */
window.LP_PHASES = [
  { id: 1, title: "Fundament, Mindset & Organisation", lead: "Bevor die erste Bewerbung rausgeht: sich selbst organisieren und wissen, was einen antreibt." },
  { id: 2, title: "Deine Story & Strategie", lead: "Was erzählen Sie über sich, wo suchen Sie, und wer hilft Ihnen dabei?" },
  { id: 3, title: "Bewerbungsunterlagen", lead: "Lebenslauf, Brief, Zeugnisse: Dokumente, die überzeugen." },
  { id: 4, title: "Interview-Vorbereitung", lead: "Sie haben eine Einladung. Jetzt geht es um Inhalt und Wirkung." },
  { id: 5, title: "Training & Tag X", lead: "Kurz vor dem Termin: üben, Checklisten abhaken, Video drehen." },
];

/* Guides auf lebenplus-community.ch: werden dort gepflegt, hier nur verlinkt.
 * Ein Modul kann mit `guides: ["bewerbung"]` auf passende Guides zeigen. */
window.LP_GUIDES = {
  bewerbung: {
    title: "Bewerbungsguide Schweiz",
    text: "Dossier, Lebenslauf, Motivationsschreiben, Zeugnisse, Lohnvorstellung in CHF und Checkliste vor dem Absenden.",
    url: "https://lebenplus-community.ch/bewerbungsguide/bewerbung.html",
    pdf: "https://lebenplus-community.ch/bewerbungsguide/Lebenplus_Bewerbungsguide_Schweiz.pdf",
  },
  linkedin: {
    title: "LinkedIn-Guide Schweiz",
    text: "So finden Schweizer Recruiter Sie: Standort, Headline, «Open to Work», Info-Text, Sprachen und Kontaktaufnahme.",
    url: "https://lebenplus-community.ch/bewerbungsguide/linkedin.html",
    pdf: "https://lebenplus-community.ch/bewerbungsguide/Lebenplus_LinkedIn-Guide_Schweiz.pdf",
  },
};

window.LP_DOCS = [
  // ───────────── Phase 1 ─────────────
  {
    slug: "selbstmanagement",
    phase: 1,
    kind: "Workbook",
    title: "Selbstmanagement",
    subtitle: "Von der Vision zur Aktion mit einem konkreten Plan",
    lead: "Sich selbst gut zu organisieren heisst, Verantwortung für die eigene Entwicklung zu übernehmen und Entscheidungen zu treffen, auch unabhängig von äusseren Einflüssen. Selbstmanagement bringt Beruf und Privates in Balance.",
    body: `
# Reflexionsfragen zum Selbstmanagement
p Berufliches und Privates unter einen Hut zu bringen, ist ein Balanceakt. Im Kern geht es um die Frage: «Was strebe ich an und wie erreiche ich es?» Reflektieren Sie Ihre aktuelle Situation ehrlich.
card Ressourcen & Methoden
q Wie erlauben es Ihnen Ihre Rahmenbedingungen, Bedürfnisse und Aufgaben zu vereinen?
q Welche Methoden nutzen Sie für eine gezielte Arbeitsorganisation?
q Wie kontrollieren Sie sich selbst (Ziele, Zeitlimits)?
card Motivation & Energie
q Wie motivieren Sie sich zu Ihren Zielen? Wo tanken Sie Energie?
q Wie belohnen Sie sich für geleistete Arbeit und (Teil-)Erfolge?
q Wer unterstützt Sie (Lernpartner/in, Netzwerk)?

# Life Balance & Motivation
p Motivationsfaktoren sind der Treibstoff für Ihre Ziele. Finden Sie heraus, was Sie wirklich antreibt: Geld, Sinn, Anerkennung, Spass, Verantwortung?
h Meine persönlichen Motivationsfaktoren
p Listen Sie Ihre wichtigsten Motivatoren auf und bewerten Sie, wie gut sie heute erfüllt sind (1–10).
grid Motivator (Was treibt mich an?) | Wert (1–10) | Konkrete Bedeutung für mich
rows 5
h Lebensrad: Bereiche optimieren
p Welches Lebensfeld (Beruf, Familie, Finanzen, Gesundheit …) möchten Sie verbessern?
card Strategie zur Balance
s Fokus-Bereich
q Was soll sich verändern? (Mehr Zeit, weniger Belastung, etwas Neues?)
q Konkrete Massnahme

# Von der Vision zur Aktion
quote Wenn du ein Schiff bauen willst, dann rufe nicht die Menschen zusammen, um Pläne zu machen … sondern lehre sie die Sehnsucht nach dem weiten, endlosen Meer. -- Antoine de Saint-Exupéry
card Persönliches Leitbild
q Was ist Ihr «Nordstern»? Formulieren Sie Ihre Vision in wenigen Sätzen.
card Mein SMART-Ziel
sub Ziele müssen Spezifisch, Messbar, Akzeptiert, Realistisch und Terminiert sein.
s Spezifisch: Was genau?
s Messbar: Woran erkenne ich es?
s Akzeptiert: Ist es attraktiv für mich?
s Realistisch: Ist es machbar?
s Terminiert: Bis wann?

# Aktions- und Massnahmenplan
p Damit die Bewerbungsstrategie zum Erfolg führt, braucht es ein strukturiertes Vorgehen.
card Rahmenbedingungen & Ziel
s Geplanter Stellenantritt
s Alternative Tätigkeiten
h Wo bin ich flexibel?
chips Arbeitszeiten | Arbeitsort | Pensum | Lohn
card Suchstrategie
grid Kanal | Strategie (wie, wo?) | Frequenz
rows Positionieren | Vernetzen | Recherchieren | Bewerben (offene Stellen) | Bewerben (verdeckter Markt)
card Optimierung (Unterlagen & Selbst)
s Lebenslauf
s Brief
s Online-Profil
s Weiterbildung

# Wochenplaner
s Wochenmotto
grid Zeit | Mo | Di | Mi | Do | Fr
rows 08:00 | 10:00 | 12:00 | 14:00 | 16:00
card Auswertung der Woche
q Das habe ich effektiv erreicht:
q Konkrete Schritte für nächste Woche:

# Projektplan im Lerntandem
p Verbindlichkeit durch gegenseitige Kontrolle: Nutzen Sie ein Tandem mit einer anderen Person aus der Community für Austausch und Feedback.
card Protokoll für die Projektwoche
cols 2
s Vereinbarung vom
s Überprüfung am
q Meine Ziele / mein Projektauftrag
q Anliegen an meine Lernpartnerin / meinen Lernpartner
q Aufgaben und Meilensteine bis zur Überprüfung
q (Teil-)Erfolge, Gelungenes
q Entwicklungspotenzial, Handlungsbedarf
`,
  },
  {
    slug: "wertehierarchie",
    phase: 1,
    kind: "Workbook",
    title: "Wertehierarchie",
    subtitle: "Meine inneren Antreiber verstehen",
    lead: "Werte bestimmen, wofür wir einstehen und was uns motiviert. Weil sich Prioritäten je nach Lebensphase oder Rolle ändern, hilft dieses Werkzeug, Klarheit über die aktuell wichtigsten Antreiber zu gewinnen.",
    body: `
# Kontext wählen
p Werte sind nicht statisch. Je nach Rolle (z. B. Führungskraft oder Teammitglied) verschieben sich die Prioritäten.
card Schritt 1
q Für welche Rolle oder Funktion erstelle ich diese Hierarchie?

# Werte auswählen und vergleichen
p Wählen Sie intuitiv die zehn Werte, die Ihnen für Ihre Arbeit gerade am wichtigsten sind. Danach vergleichen Sie immer zwei miteinander; daraus entsteht automatisch Ihre Rangliste.
values

# Erkenntnis & Konsequenz
card Was bedeutet das Ergebnis?
q Was bedeutet diese Rangliste für meine aktuelle Stellensuche?
q Welche Stellen, Firmen oder Teams passen dazu, welche eher nicht?
`,
  },
  {
    slug: "aktionsplan",
    phase: 1,
    kind: "Workbook",
    title: "Aktions- und Massnahmenplan",
    subtitle: "Reflexionsfragen für die Bewerbungsstrategie",
    lead: "Damit Ihre Bewerbungsstrategie zum Erfolg führt, bleiben Sie gezielt, strukturiert und vor allem konstant an Ihrer Marktbearbeitung dran. Planen Sie Ihre Aktionen nach dem SMART-Prinzip.",
    body: `
# Reflexionsfragen zur Strategie
p Überlegen Sie, wie Sie Ihren Plan gestalten wollen. Denken Sie mögliche Hindernisse gleich mit, damit sie Sie später nicht ausbremsen.
card Meine Rahmenbedingungen
q Welchen Termin haben Sie sich für einen Stellenantritt gesetzt?
q Welche alternativen Tätigkeiten kommen für Sie in Frage?
q Wie flexibel sind Sie (Arbeitszeit, Ort, Pensum, Lohn)?
card Marktbearbeitung & Netzwerk
q Wie gehen Sie auf den offenen und den verdeckten Arbeitsmarkt zu?
q Wie pflegen und vergrössern Sie Ihr berufliches Netzwerk?
q Wie schaffen Sie einen Ausgleich (Life Balance) zur Stellensuche?

# Bewerbungsstrategie & Suchbereiche
p Erfassen Sie alle Aktivitäten ganzheitlich. Das ist die Basis für Ihre nächsten Schritte.
card 1. Ziel definieren
s Bis wann habe ich eine Stelle?
s Als was (Funktion, Branche)?
card 2. Suchbereiche & Alternativen
sub Planen Sie die Anzahl Bewerbungen pro Monat.
grid Funktion / Branche | Bewerbungen pro Monat
rows 4
card 3. Such- und Bewerbungsstrategie
sub Wie oft recherchieren Sie? Welche Plattformen nutzen Sie?
s Recherchieren
s Vernetzen
s Positionieren

# Optimierung & Organisation
card Unterlagen & Kommunikation: Was optimieren Sie bis wann?
s Lebenslauf
s Bewerbungsbrief
s Dossier-Varianten
s Telefontraining
s Vorstellungsgespräch
card Kompetenzerwerb & Tools
q Welche Weiterbildungen sind entscheidend?
q Wie behalten Sie den Überblick (Agenda, Tools, Lesezeichen)?
card Energie & Hilfe
q Was tun Sie für Erholung und Motivation?
q Wo brauchen oder bekommen Sie Hilfe (Feedback, Beratung)?

# Wochenplaner
s Wochenmotto
grid Zeit | Mo | Di | Mi | Do | Fr
rows 08:00 | 10:00 | 12:00 | 14:00 | 16:00
card Auswertung der Woche
q Das habe ich effektiv erreicht (Erfolge):
q Was hat nicht funktioniert, was ändere ich nächste Woche?
q Konkrete nächste Schritte:
`,
  },
  {
    slug: "bewerbungs-canvas",
    phase: 1,
    kind: "Arbeitsblatt",
    title: "Bewerbungs-Canvas & Fortschritt",
    subtitle: "Ihre Stellensuche auf einer Seite, wie ein Geschäftsmodell",
    lead: "Betrachten Sie Ihre Stellensuche wie ein kleines Unternehmen: Sie haben ein Angebot, Zielgruppen, Kanäle und Ressourcen. Der Canvas zeigt alles auf einen Blick, das Board hält fest, wo Sie stehen.",
    body: `
# Mein Bewerbungs-Canvas
p Füllen Sie die Felder in Stichworten aus. Beginnen Sie in der Mitte beim Angebot und arbeiten Sie sich nach aussen.
cols 2
card Mein Angebot
sub Welchen Nutzen, welche Lösungen biete ich Arbeitgebern heute und in Zukunft?
q Angebot und Mehrwert
card Zielgruppen
sub Welche Branchen, Unternehmen und Ansprechpersonen brauchen mein Angebot?
q Zielmärkte und Ansprechpersonen
card Kanäle
sub Wie erfahre ich vom Bedarf, und wie mache ich mein Angebot bekannt?
q Kanäle
card Beziehungen
sub Welche Kontakte pflege, aktiviere und halte ich?
q Beziehungen
card Ressourcen
sub Welche Skills, Kompetenzen, Erfahrungen und Qualifikationen setze ich ein?
q Ressourcen
card Aufgaben
sub Was muss ich konkret tun (Tasks, To-dos)?
q Aufgaben
card Support
sub Wer oder was hilft mir bei Risiken und Herausforderungen?
q Support
card Aufwand & Ertrag
sub Was investiere ich (Zeit, Geld, Energie), und was bekomme ich dafür (Lohn, Sinn, Entwicklung)?
q Aufwand
q Ertrag

# Progress Board
p Tragen Sie Ihre Bewerbungen und Aufgaben ein und verschieben Sie sie gedanklich von links nach rechts. So sehen Sie jederzeit, was läuft.
grid Geplant | In Arbeit | Versendet / im Test | Nachfassen / optimieren | Erledigt
rows 5

# Verbessern statt hoffen
p Behandeln Sie Ihre Bewerbungen wie kleine Experimente nach dem PDCA-Kreislauf: Planen, Umsetzen, Prüfen, Anpassen.
card Mein PDCA-Zyklus
s Plan: Was probiere ich aus?
s Do: Wie setze ich es um?
s Check: Woran messe ich, ob es wirkt?
s Act: Was übernehme ich, was ändere ich?
card A/B-Test
sub Testen Sie zwei Varianten gegeneinander, z. B. zwei Einstiege im Brief oder zwei Kurzprofile im Lebenslauf, und vergleichen Sie die Rückmeldungen.
grid Variante | Was ist anders? | Versendet an | Rückmeldungen
rows A | B
`,
  },

  // ───────────── Phase 2 ─────────────
  {
    slug: "standortbestimmung",
    phase: 2,
    kind: "Workbook",
    title: "Standortbestimmung & Strategie",
    subtitle: "Wie finden Sie die Stellen, die zu Ihnen passen?",
    lead: "In der Stellensuche entscheidet das «Wie»: Wo finden Sie passende Stellen, wie erfahren Sie mehr als andere, und wie bewerben Sie sich so, dass Ihr Profil die besten Chancen hat? Die passende Strategie ist Ihre Basis.",
    body: `
# Meine Schlüsselbegriffe
p Je mehr Technik bei der Personalauswahl mitarbeitet (Jobportale, Bewerbermanagement-Systeme, KI), desto wichtiger sind die richtigen Begriffe. Sie brauchen sie im Lebenslauf, im Online-Profil, bei der Stellensuche und im Gespräch.
li Suchen: Welche Begriffe stehen in Ihrem Lebenslauf, in Zeugnissen, Diplomen, in passenden Inseraten und Berufsbeschreibungen?
li Festhalten: Welche Worte beschreiben Ihre Skills, Tätigkeiten, Berufe und Branchen am besten?
li Weitersammeln: Ergänzen Sie laufend neue Begriffe und testen Sie, mit welchen Sie die besten Treffer bekommen.
grid Berufsbezeichnungen | Fachliche Skills | Branchen & Themen
rows 4

# Welche Bewerbungsformen passen zu mir?
p Tippen Sie an, welche Aussagen auf Sie zutreffen. Wo Sie viel markieren, liegt eine Strategie, die Sie stärker nutzen sollten.
card Persönlich vorbeigehen
chips Ich wirke im persönlichen Kontakt gut | Ich rede lieber als ich schreibe | Ich treffe Chefs leicht direkt an (Laden, Baustelle, Restaurant)
card Über Bekannte
chips Ich habe früher oft über Bekannte Arbeit gefunden | Ich kenne viele Leute oder möchte neue kennenlernen | Mein Dossier allein reicht nicht, ich brauche Empfehlungen
card Vermittlung & Temporärarbeit
chips Ich möchte rasch Erfahrung in der Schweiz sammeln | Eine Temporärstelle ist für mich in Ordnung | Ich möchte, dass andere mein Profil vorschlagen
card Aktivbewerbung (verdeckter Markt)
chips Ich will in ein ganz bestimmtes Unternehmen | Ich finde kaum passende Inserate | Ich möchte wenig Konkurrenz
card Online sichtbar werden
chips Ich bin aktiv auf LinkedIn oder anderen Netzwerken | Ich kann meine Arbeit mit Fotos oder Videos zeigen | Ich möchte gefunden werden
card Klassisch auf Inserate
chips Es gibt viele passende Inserate | Mein Dossier ist stark und passt gut | Ich erfülle die Anforderungen klar

# Mein Strategiemix
p Die meisten erfolgreichen Suchen kombinieren mehrere Wege. Über 70 % der Stellen werden über Kontakte und den verdeckten Markt besetzt, deshalb gehört fast immer Netzwerken dazu.
grid Strategie | Wie gehe ich konkret vor? | Was brauche ich noch? | Anteil meiner Zeit
rows 4
card Aktivbewerbung vorbereiten
q Welche 5 Unternehmen könnten mich brauchen, auch ohne ausgeschriebene Stelle?
q Welches Problem könnte ich dort lösen? Wer ist die richtige Ansprechperson?
`,
  },
  {
    slug: "storyboard",
    phase: 2,
    kind: "Workbook",
    title: "Storyboard",
    subtitle: "Struktur für Ihre persönliche Botschaft",
    lead: "Gute Geschichten bewegen Menschen. Ein Storyboard strukturiert Ihre Botschaft so, dass Ihr Gegenüber den Mehrwert sofort erkennt: im Video, im Vorstellungsgespräch oder am Netzwerk-Event.",
    body: `
# Die Ausgangslage
p Jede gute Story beginnt mit einer Person, die ein Ziel hat und auf ein Hindernis stösst. In Ihrem Fall: Wer ist Ihre Zielgruppe (der Arbeitgeber) und was ist deren Herausforderung?
card 1. Der Protagonist & seine Bedürfnisse
q Wer ist die Zielperson? Was sind ihre zentralen Bedürfnisse und Wünsche?
note Tipp: Denken Sie an die Branche oder die konkrete Herausforderung des Unternehmens.
card 2. Das Problem
q Was ist das Kernproblem? Welches Hindernis steht im Weg?
note Tipp: Welcher Schmerzpunkt wird durch Ihre Anstellung gelöst?

# Ihre Rolle als Lösung
p Hier treten Sie auf den Plan: nicht als «Held», sondern als kompetenter Guide, der versteht und führt.
card 3. Empathie & Kompetenz
q Wie zeigen Sie, dass Sie das Problem verstehen? Welche Erfahrung bringen Sie mit?
note Tipp: Verbinden Sie Verständnis für die Situation mit harten Fakten und Erfolgen.
card 4. Der Plan
q Was ist der konkrete Plan? Wie sieht die Zusammenarbeit aus?
note Tipp: Nennen Sie 2–3 klare Schritte, wie Sie die Herausforderung angehen würden.

# Handlung & Resultat
p Eine Geschichte braucht eine Entscheidung. Was soll die Zielperson jetzt tun, und was steht dabei auf dem Spiel?
card 5. Die Handlungsaufforderung (Call to Action)
q Welche Aktion soll ausgelöst werden? Was ist der nächste Schritt?
note Tipp: Ein Termin? Ein Dossier-Check? Ein kurzes Telefonat?
card Der Wendepunkt
q Der Weg zum Erfolg: Was sind die grossartigen Resultate, wenn der Plan aufgeht?
q Das Risiko: Was passiert, wenn nichts unternommen wird?
end
note Ein Storyboard soll nicht alles aufschreiben, sondern die Essenz Ihrer Botschaft herausarbeiten. Nutzen Sie die Struktur für Ihren Elevator Pitch oder Ihr Bewerbungsscript.
`,
  },
  {
    slug: "netzwerkstrategie",
    phase: 2,
    kind: "Workbook",
    title: "Netzwerkstrategie",
    subtitle: "Massnahmenplan für erfolgreiches Networking",
    lead: "Networking ist Beziehungsmanagement. Ein starkes Netzwerk ist einer der wichtigsten Faktoren im Bewerbungsprozess. Es lebt von Gegenseitigkeit, System und einer klaren Strategie.",
    body: `
# Warum Netzwerken?
p Über 70 % aller Stellen werden über den verdeckten Arbeitsmarkt besetzt, also über Kontakte und Empfehlungen. Netzwerken heisst nicht «Vitamin B» im negativen Sinn, sondern echtes Vertrauen und Austausch aufbauen.
quote Netzwerken heisst nicht, Leute zu benutzen. Netzwerken heisst, für Leute nützlich zu sein.
card Bestandesaufnahme
q Wer sind die 5 wichtigsten Personen in meinem beruflichen Umfeld?
q Welchen Mehrwert (Wissen, Kontakte, Erfahrung) kann ich anderen bieten?
q Was hindert mich aktuell am aktiven Netzwerken?

# Wo treffe ich mein Netzwerk?
p Kontakte entstehen nicht nur im Beruf. Tippen Sie an, wo Sie heute schon Menschen begegnen, und notieren Sie, wen Sie dort ansprechen könnten.
chips Familie & Partner/in | Freundeskreis | Feste & Feiern | Hobbys & Vereine | Nachbarschaft & unterwegs | Elternabend, Kita, Schule | Sport | Weiterbildung & Kurse | Events & Messen | Tag der offenen Tür | Berufsverbände | Vermittlungen & RAV | LinkedIn & Social Media | Expat- und Community-Gruppen
q Wen könnte ich an diesen Orten konkret ansprechen?

# Massnahmenplan für das Netzwerken
p Planen Sie Ihre Netzwerkaktivitäten gezielt. Die Tabelle bringt Struktur in Ihre Kontaktpflege.
grid Warum? (Ziel) | Wer? (Person) | Wie / was? (Aktivität) | Wo / wann? | Ziel erreicht?
rows 5
h Tipps für das Vorgehen
li Vorbereitung: Recherchieren Sie Person und Firma vorab (LinkedIn, Website).
li Inhalt: Formulieren Sie einen klaren Aufhänger, z. B. ein gemeinsames Interesse oder eine Fachfrage.
li Plattform: Wählen Sie das passende Medium (LinkedIn-Nachricht, Telefon, Kaffee).
li Follow-up: Bedanken Sie sich nach einem Gespräch innert 24 Stunden.
card Nächste Schritte
q Welche 3 konkreten Netzwerk-Aktionen führe ich diese Woche durch?
`,
  },
  {
    slug: "online-profil",
    guides: ["linkedin"],
    phase: 2,
    kind: "Checkliste",
    title: "Online-Profil & Social Networks",
    subtitle: "LinkedIn & Co. für die Stellensuche nutzen",
    lead: "Rekrutierende suchen aktiv online. Ein gepflegtes Profil hilft Ihnen, Stellen und Zusatzinformationen zu finden, sich mit Qualifikation, Motivation und Persönlichkeit zu zeigen, und gefunden zu werden.",
    body: `
# Profil-Check
card Grundlagen
c Konten prüfen: Bestehende Profile angeschaut, nicht mehr genutzte gelöscht oder aktualisiert.
c Privatsphäre: Einstellungen so gewählt, dass Rekrutierende Ihr berufliches Profil sehen, Privates aber privat bleibt.
c Offen für Jobs: Auf LinkedIn «Open to Work» für Rekrutierende aktiviert (auf Wunsch nur für Recruiter sichtbar).
card Vollständiges Profil
c Foto: Professionell, freundlich, aktuell; dazu ein passendes Titelbild.
c Headline: Nicht nur die Funktion, sondern Ihr Angebot, z. B. «Pflegefachfrau HF | Intensivpflege | ab sofort in Zürich verfügbar».
c Info-Text: Kurzprofil mit Stärken, Erfolgen und dem, was Sie suchen.
c Erfahrung & Ausbildung: Vollständig, mit Ergebnissen statt nur Aufgaben.
c Skills: Wichtigste Kenntnisse eingetragen und von Kontakten bestätigen lassen.
c Portfolio: Arbeitsproben, Zertifikate oder Empfehlungen hinzugefügt.
c Sprache: Profil auf Deutsch (oder zusätzlich auf Deutsch) für den Schweizer Markt.

# Gefunden werden
p Rekrutierende suchen mit Stichworten. Bauen Sie Ihre wichtigsten Begriffe in Headline, Info-Text und Erfahrungen ein, und testen Sie: Finden Sie mit diesen Begriffen passende Stellen und Profile?
grid Meine Top-10-Suchbegriffe
rows 10
card Profil zeigen
c Eigene Profil-URL eingerichtet (z. B. linkedin.com/in/vorname-nachname).
c Link im Lebenslauf, in der E-Mail-Signatur und auf der Visitenkarte.

# Vernetzen & sichtbar werden
card Vernetzen
c Keine Kontaktanfrage ohne persönliche Nachricht (Bezug, Gemeinsamkeit, Anlass).
c Personen: Mit beruflichen und privaten Kontakten sowie spannenden neuen Personen vernetzt.
c Firmen: Wunschunternehmen gefolgt, mit Mitarbeitenden vernetzt.
c Gruppen: Communities aus Beruf, Branche und Interessen beigetreten.
c Events: Veranstaltungen gesucht und Teilnahme bestätigt.
card Sichtbar werden
c Beiträge anderer kommentieren, teilen und Wertschätzung zeigen.
c Selbst Inhalte posten: Erfahrungen, Fragen, Erfolge, Fachartikel.
c Personen und Firmen mit @Name erwähnen, Schlüsselbegriffe als #Hashtag.
card Meine Ziele für die nächsten 2 Wochen
q Mit wem vernetze ich mich, welchen Beitrag poste ich?
`,
  },

  // ───────────── Phase 3 ─────────────
  {
    slug: "checkliste-lebenslauf",
    guides: ["bewerbung", "linkedin"],
    phase: 3,
    kind: "Checkliste",
    title: "Checkliste Lebenslauf",
    subtitle: "Überprüfen Sie Ihr Profil auf Relevanz und Wirkung",
    lead: "Ein professioneller Lebenslauf ist Ihre Visitenkarte. Entscheiden Sie, welche Kriterien für Rekrutierende profilstärkend, relevant, aktuell und authentisch sind, und prüfen Sie Form und Inhalt Punkt für Punkt.",
    body: `
# Formales & Struktur
card 1. Kontaktangaben
c Vollständigkeit: Name, Adresse, Mobilnummer und eine professionelle E-Mail-Adresse stehen prominent auf Seite 1 (oder in der Kopfzeile jeder Seite).
c Digitale Präsenz: Link oder QR-Code zu LinkedIn oder Portfolio integriert.
c Funktions-Check: Von Dritten geprüft: Funktionieren Telefonnummer, Links und E-Mail?
card 2. Daten & Chronologie
c Lückenlos: Die Berufsbiografie ist vollständig erfasst.
c Format: Jeweils Monat und Jahr angegeben (z. B. 06.2022 – 12.2023).
c Reihenfolge: Antichronologisch, das Aktuellste zuerst.
c Lücken: Zeiträume ab etwa 3 Monaten sind ehrlich und positiv beschrieben.
c Fokus: Alte oder irrelevante Stationen zusammengefasst (z. B. «2005–2010: diverse Tätigkeiten im Detailhandel»).
card 3. Berufliche Inhalte
c Details: Dauer, Funktion, Firma, Ort und Kernaufgaben sind aufgeführt.
c Konsistenz: Angaben stimmen exakt mit den Arbeitszeugnissen überein.
c Nachweise: Zeugnisse und Bestätigungen liegen als Anhang bei.

# Kompetenzen & Qualifikationen
card 4. Bildung & Kenntnisse
c Aus- und Weiterbildung: Dauer, Abschluss, Institution und Ort genannt; Diplome im Anhang.
c Ausländische Abschlüsse: Wo nötig mit Schweizer Entsprechung oder Anerkennung ergänzt.
c Fachkompetenz: Branchenspezifische Hard Skills konkret benannt.
c Sprachen: Niveau konkret angegeben (z. B. «Deutsch C1»); die für die Stelle wichtigste Sprache zuerst.
c IT-Skills: Software und Tools mit Niveau beschrieben (z. B. «tägliche Anwendung», «Expertin»).
card 5. Persönliches & Foto
c Daten: Geburtsdatum, Nationalität und Aufenthaltsbewilligung (in der Schweiz üblich). Zivilstand und Kinder optional.
c Foto: Professionell, aktuell, freundlich und passend zur Branche.
c Engagement: Hobbys oder Ehrenämter, die Fähigkeiten oder Persönlichkeit unterstreichen.

# Wirkung & Strategie
card 6. Selbstmarketing
c USP: Kurzprofil, Stärken oder Erfolgsgeschichten integriert. Was ist mein Alleinstellungsmerkmal?
c Referenzen: Passende Zitate aus Zeugnissen eingebaut; Kontakte von Referenzpersonen nur auf Anfrage oder auf einem separaten Blatt.
card 7. Textqualität
c Verständlich: Klar, konkret, glaubwürdig, ohne interne Abkürzungen.
c Kurz: So wenig wie möglich, so viel wie nötig, als Angebot formuliert.
c Keywords: Schlüsselbegriffe aus Inserat und Branche integriert (wichtig für Bewerbermanagement-Systeme).
c Fehlerfrei: Von einer Drittperson Korrektur gelesen.

# Design & Zielausrichtung
quote Personalverantwortliche überfliegen einen Lebenslauf oft in weniger als einer Minute. Klare Struktur und Übersichtlichkeit sind entscheidend.
card 8. Design & Layout
c Visuelle Führung: Titel, Zahlen und Keywords fett oder farbig hervorgehoben.
c Einheitlich: Schriften, Abstände und Einzüge sind konsistent.
c Lesbar: Schriftgrösse auch am Bildschirm und für Software gut lesbar.
c Format: Als PDF gespeichert und die Versandqualität geprüft.
card 9. Der Match zur Stelle
sub Die wichtigsten Gründe für eine Zusage sind auf Seite 1 erkennbar.
c Fachkompetenz: «Darum kann ich das» ist klar erkennbar.
c Motivation: «Darum will ich das» kommt rüber.
c Persönlichkeit: «Darum passe ich zu Ihnen» ist spürbar.
c Anpassung: Der Lebenslauf ist auf diese Stelle zugeschnitten.
card Notizen zur Überarbeitung
q Was ändere ich als Nächstes?
`,
  },
  {
    slug: "bewerbungsbrief",
    guides: ["bewerbung"],
    phase: 3,
    kind: "Checkliste",
    title: "Bewerbungsbrief & AIDA",
    subtitle: "Ein Motivationsschreiben, das man gerne zu Ende liest",
    lead: "Der Brief ist Ihre Chance, das zu sagen, was nicht im Lebenslauf steht: warum gerade Sie, warum gerade hier. Mit der Werbeformel AIDA bauen Sie ihn so auf, dass er überrascht, überzeugt und zum Anruf bewegt.",
    body: `
# Die Werbeformel AIDA
p Vier Absätze, vier Aufgaben. Notieren Sie zuerst Stichworte, dann ganze Sätze.
card A – Aufmerksamkeit
sub Wie überrasche ich die Leserin oder den Leser und mache neugierig, auch unter vielen anderen Bewerbungen?
q Mein Einstieg
card I – Interesse
sub Welche Qualifikationen und Erfahrungen bringe ich mit? Wie erfülle ich die Anforderungen, und wo ist der Nutzen erkennbar?
q Meine Qualifikation
card D – Wunsch (Desire)
sub Warum zahlt man lieber mir den Lohn als jemand anderem? Was ist mein USP?
q Mein Mehrwert
card A – Aktion
sub Was ist der nächste Schritt? Was sage ich zum Schluss, damit man mich gleich anrufen will?
q Mein Schluss

# Form & Aufbau
card Briefkopf
c Layout wie im Lebenslauf: gleiche Schrift, Farben und Abstände.
c Absender mit Name und Adresse; Empfänger mit Firma, Name, Funktion und vollständiger Adresse.
c Ort und Datum, z. B. «Zürich, 12. März 2027».
c Klare Betreffzeile: Worum geht es? z. B. «Verstärkung für Ihr Pflegeteam, Pflegefachfrau 80 %».
c Bezug: Woher kennen Sie die Stelle (Inserat-Nummer, Gespräch vom …)?
c Anrede mit Namen («Guten Tag Frau Muster»), wenn immer möglich eine konkrete Ansprechperson herausfinden.
card Schluss
c Passende Grussformel, z. B. «Freundliche Grüsse».
c Vor- und Nachname mit (eingescannter) Unterschrift.
c Beilagen aufgeführt, z. B. «Bewerbungsdossier».
card Umfang & Struktur
c Eine Seite, übersichtlich, vier Absätze.
c Als Angebot aufgebaut, keine reine Wiederholung von Lebenslauf und Inserat.

# Sprache & Wirkung
card Klar formuliert
c Kurze, klare, aussagestarke Sätze.
c Ohne Floskeln, Schlagwörter, Wiederholungen und Null-Informationen.
c Ohne Schachtelsätze und Fachchinesisch.
c Ohne «hätte, könnte, würde, sollte».
card Auf Augenhöhe
c Als Beitrag zum Unternehmen formuliert, nicht als Bitte.
c Auf das Gegenüber ausgerichtet, nicht «ich, ich, ich».
c Ohne Forderungen, Ratschläge oder Erwartungen.
c Auf die Zukunft ausgerichtet, ohne Negatives aus der Vergangenheit.
card Passend zur Stelle
c Recherche zu Firma und Stelle ist erkennbar.
c Die Anforderungen sind klar erfüllt; für fehlende Punkte gibt es ein Angebot (z. B. Weiterbildung, Einarbeitung).
c Wichtige Keywords aus dem Inserat stehen im Text (auch für Software lesbar).
c Es wird konkret, was die Skills in der Praxis bringen.
card Emotion
c Es entstehen Bilder im Kopf.
c Motivation und Energie sind spürbar.
c Man möchte die Person kennenlernen.
`,
  },
  {
    slug: "zeugnisse-referenzen",
    guides: ["bewerbung"],
    phase: 3,
    kind: "Workbook",
    title: "Arbeitszeugnisse & Referenzen",
    subtitle: "Das Fremdbild in Ihrem Dossier",
    lead: "Lebenslauf und Brief zeigen, wie Sie sich selbst sehen. Arbeitszeugnisse und Referenzen zeigen, wie andere Sie erlebt haben. In der Schweiz werden sie genau gelesen, und alle Dokumente sollten dieselbe Geschichte erzählen.",
    body: `
# Arbeitszeugnisse in der Schweiz
p In der Schweiz haben Arbeitnehmende einen gesetzlichen Anspruch auf ein Arbeitszeugnis (Art. 330a Obligationenrecht). Sie können es jederzeit verlangen, auch während einer laufenden Anstellung.
card Die drei Arten
li Vollzeugnis (qualifiziertes Zeugnis): Art und Dauer der Anstellung plus Beurteilung von Leistung und Verhalten. Das ist der Normalfall.
li Arbeitsbestätigung: Nur Art und Dauer der Anstellung, ohne Beurteilung. Üblich bei kurzen Einsätzen oder auf eigenen Wunsch.
li Zwischenzeugnis: Während der Anstellung, z. B. bei neuer Vorgesetzter, neuer Funktion oder Reorganisation. Es ist eine gute Basis für das spätere Schlusszeugnis.
card Was in ein Vollzeugnis gehört
c Titel, Firma, Ausstellungsdatum und rechtsgültige Unterschrift.
c Ihre Personalien und die Dauer der Anstellung.
c Funktion und Aufgaben.
c Beurteilung von Leistung und Verhalten (gegenüber Vorgesetzten, Team, Kundschaft).
c Austrittsgrund (wenn Sie es wünschen) sowie Dank und gute Wünsche.
note Ein Zeugnis muss wahr und zugleich wohlwollend sein. Ist etwas falsch oder fehlt etwas Wichtiges, dürfen Sie eine Korrektur verlangen: am besten freundlich, schriftlich und mit einem konkreten Formulierungsvorschlag.

# Meine Zeugnisse analysieren
p Gehen Sie jedes Zeugnis durch. Achten Sie auf die Gesamtnote, auf Lücken (fehlt etwa die Beurteilung des Verhaltens?) und darauf, ob die Aufgaben mit Ihrem Lebenslauf übereinstimmen.
grid Arbeitgeber & Zeitraum | Stärkste Aussage (Zitat) | Was fehlt oder ist unklar? | Massnahme
rows 4
card Zeugnissprache verstehen
sub In der Schweiz ist der «Zeugniscode» weniger streng als in Deutschland. Diese Abstufungen begegnen Ihnen aber häufig:
li Sehr gut: «stets zu unserer vollsten Zufriedenheit», «übertraf unsere Erwartungen».
li Gut: «stets zu unserer vollen Zufriedenheit».
li Genügend bis schwach: «zu unserer Zufriedenheit», «bemühte sich», «im Grossen und Ganzen».
li Achtung bei auffälligem Weglassen: Fehlt der Dank oder das Bedauern über den Austritt, wirkt das oft negativ.
card Fragen dazu vorbereiten
q Welche Fragen könnten im Gespräch zu meinen Zeugnissen kommen, und wie antworte ich sachlich und überzeugend?
q Welche Zitate aus Zeugnissen nutze ich im Lebenslauf oder im Brief?

# Referenzen
p Referenzpersonen bestätigen am Telefon, was in Ihren Unterlagen steht. Gute Referenzen können den Ausschlag geben, vor allem, wenn Sie neu in der Schweiz sind.
card Gute Referenzen vorbereiten
c 2–3 Personen ausgewählt, die Ihre Arbeit gut kennen (frühere Vorgesetzte, Kundinnen, Projektleitung).
c Jede Person vorher gefragt, ob sie Auskunft gibt, und kurz informiert, auf welche Stelle Sie sich bewerben.
c Erreichbarkeit geklärt (Sprache, Zeitzone, Telefon oder E-Mail).
c Nach dem Gespräch: Danke gesagt und über das Ergebnis informiert.
end
note Referenzen gehören nicht in den Lebenslauf, sondern auf ein separates Referenzblatt, das Sie auf Anfrage abgeben. Ohne Ihr Einverständnis darf ein Arbeitgeber keine Referenzen einholen.
h Mein Referenzblatt
grid Name & Funktion | Firma & Beziehung zu mir | Telefon / E-Mail | Gefragt am
rows 3
`,
  },
  {
    slug: "dossier-feedback",
    phase: 3,
    kind: "Arbeitsblatt",
    title: "Dossier-Feedback",
    subtitle: "Lassen Sie Ihr Dossier mit den Augen eines Arbeitgebers prüfen",
    lead: "Bitten Sie eine Person aus der Community, Ihr Dossier zu lesen, als wäre sie die Arbeitgeberin. Die drei Königsfragen geben die Struktur vor, die Feedback-Regeln sorgen dafür, dass Feedback zum Geschenk wird.",
    body: `
# Die drei Königsfragen ans Dossier
p Die Feedback-Person beantwortet zu jeder Frage: Was begeistert? Was fehlt, ist zu viel oder wirft Fragen auf?
cols 2
card Kann sie / er den Job? (Qualifikation)
q Was begeistert?
q Was fehlt, ist zu viel oder wirft Fragen auf?
card Will sie / er den Job? (Motivation)
q Was begeistert?
q Was fehlt, ist zu viel oder wirft Fragen auf?
card Passt sie / er zu uns? (Persönlichkeit)
q Was begeistert?
q Was fehlt, ist zu viel oder wirft Fragen auf?
card Gesamteindruck
chips ++ würde sofort einladen | + eher einladen | ? unsicher | – eher absagen
q Der wichtigste Tipp

# Damit Feedback zum Geschenk wird
cols 2
card Feedback geben
li Konkret, wertschätzend, konstruktiv und positiv.
li Bei Verbesserungsvorschlägen Beispiele nennen.
li In Ich-Botschaften sprechen: die eigene Wahrnehmung beschreiben.
li Die Wirkung des Beobachteten schildern, nicht bewerten oder urteilen.
card Feedback erhalten
li Zuhören, notieren, verarbeiten.
li Nicht unterbrechen; Unklarheiten erst am Ende klären.
li Nützliches heraussuchen und dankbar annehmen.
li Nicht Zutreffendes stehen lassen, ohne sich zu rechtfertigen.

# Was ich ändere
card Meine Massnahmen
q Was übernehme ich aus dem Feedback, bis wann?
`,
  },

  // ───────────── Phase 4 ─────────────
  {
    slug: "risikoabklaerung",
    phase: 4,
    kind: "Workbook",
    title: "Risikoabklärung",
    subtitle: "Die drei Königsfragen der Rekrutierung",
    lead: "Hinter jeder Fachfrage im Interview stehen drei grundlegende Unsicherheiten des Arbeitgebers. Eine erfolgreiche Bewerbung räumt diese Risiken aktiv aus und macht Ihren Mehrwert sichtbar.",
    body: `
# Persönlichkeit: Passen wir zusammen?
p «Can we tolerate working with you?» Hier geht es um die menschliche Passung und die Integration ins Team und in bestehende Strukturen.
card Zwischenmenschlicher Mehrwert
q Woran ist erkennbar, dass die Zusammenarbeit mit Ihnen gewinnbringend und bereichernd wird?
q Wie passt Ihre Haltung zur Unternehmenskultur, zur Struktur und zum Team?
card Wahrnehmung & Ausgleich
q Welche Fragen beantworten Sie schon allein durch Ihren Auftritt?
q Welchen Ausgleich wollen Sie dazu schaffen (bewusste Gegenakzente)?

# Qualifikation: Können Sie den Job?
p «Can you do the job?» Im Fokus stehen Fachkompetenz, Erfahrung und die Fähigkeit, auch künftige Herausforderungen zu meistern.
card Fachliche Relevanz
q Mit welchen entscheidenden Kompetenzen tragen Sie zum Unternehmenserfolg bei?
q Welche Schlüssel-Skills bringen Sie für die Zukunft des Unternehmens mit?
card Belege & Wirkung
q Welche Fragen beantworten Ihre Unterlagen bereits (Fakten)?
q Wo müssen Sie im Gespräch nachlegen oder Unklarheiten ausräumen?

# Motivation: Wollen Sie den Job?
p «Will you love the job?» Begeisterung und innerer Antrieb sind oft das Zünglein an der Waage. Passen Ihre Werte zur Mission des Unternehmens?
card Antrieb & Begeisterung
q Woran ist erkennbar, dass Sie hoch motiviert an die Sache herangehen?
q Wie begeistern Sie andere durch Ihre Einstellung und Ihr Handeln?
card Strategie & Werte
q Welche Fragen beantworten Sie schon durch Ihr Vorgehen?
q Wie bestätigen Sie Ihre Motivation zusätzlich?
end
note Die Risikoabklärung hilft, Einwände vorwegzunehmen. Wer auf alle drei Bereiche klare Antworten liefert, senkt das Einstellungsrisiko für den Arbeitgeber.
`,
  },
  {
    slug: "erfolgskriterien-interviews",
    phase: 4,
    kind: "Workbook",
    title: "Erfolgskriterien Interviews",
    subtitle: "Leitfaden für eine überzeugende Performance",
    lead: "Ein Vorstellungsgespräch ist mehr als Informationsaustausch. Es ist eine strategische Begegnung, in der Persönlichkeit, Fachkompetenz und Ihre Ausrichtung auf die Zukunft über den Erfolg entscheiden.",
    body: `
# Zentrale Botschaften & Zukunft
p Erfolg im Gespräch basiert auf Klarheit über die drei Königsfragen (Persönlichkeit, Kompetenz, Motivation) und auf einem klaren Blick nach vorne.
card Meine Kernbotschaften
q Welche 1–2 Sätze fassen meinen Mehrwert in Bezug auf Persönlichkeit, Kompetenz und Motivation zusammen?
card Zukunftsausrichtung (Rückblick, Status, Ausblick)
q Wie verbinde ich meine Erfahrungen (Rückblick) mit der heutigen Situation (Status) zu einer gemeinsamen Perspektive (Ausblick)?

# Vis-à-vis: Fokus & Struktur
p Ein Gespräch ist keine Einbahnstrasse. Konzentrieren Sie sich auf den Bedarf Ihres Gegenübers und geben Sie Orientierung durch Struktur.
card Bedarf des Gegenübers
q Mit welchen Fragen kläre ich den Bedarf und bringe passende Angebote ein?
card Klarheit & Orientierung
q Wie nutze ich die «Handtechnik» (3–5 Punkte pro Aussage) und eine klare Struktur (Titel, Lead, Inhalt, Fazit)?

# Mentale Anker & Auftritt
p Bleiben Sie in Erinnerung, indem Sie Bilder im Kopf erzeugen und authentisch auftreten.
card Mentale Anker & Storytelling
q Welche Metaphern, Praxisbeispiele oder Bilder verankern meine Botschaften?
card Ballast abwerfen
q Wie vermeide ich Floskeln und Wiederholungen? Wie trete ich authentisch und professionell auf (Ich-Botschaften)?

# Lohnfrage & digitaler Check
p Souveränität bei der Lohnfrage und ein Bewusstsein für moderne Auswahlprozesse runden die Vorbereitung ab.
card Die Lohnfrage
q Was ist meine realistische Bandbreite (Jahresbruttolohn), und welche Benefits gehören zum Gesamtpaket?
note Tipp: Prüfen Sie Ihre Lohnvorstellung vorher mit dem Lebenplus-Lohnvergleich oder dem Brutto-Netto-Rechner.
card Software & KI-Check
q Welche Schlüsselbegriffe baue ich in meine Antworten ein, damit sie auch beim automatischen Abgleich (Matching) erkannt werden?
end
note Erfolg im Interview ist kein Zufall, sondern das Ergebnis von Vorbereitung, Struktur und der Fähigkeit, eine emotionale und fachliche Verbindung zum Gegenüber aufzubauen.
`,
  },
  {
    slug: "workbook-bewerbungsgespraeche",
    phase: 4,
    kind: "Workbook",
    title: "Workbook Bewerbungsgespräche",
    subtitle: "Der persönliche Kontakt entscheidet",
    lead: "Leitfaden für Telefoninterviews, Vorstellungsgespräche und Assessments. In der Selbstpräsentation muss deutlich werden, dass Sie die Kompetenzen mitbringen, motiviert sind und ins Team passen.",
    body: `
# Wirkungskriterien für Gespräche
quote Die Qualität der Begegnung und die kommunizierten Werte sind zusammen der entscheidende Wettbewerbsfaktor. -- Karl-Heinz Nägele
card Rückblick
q Was war Ihr bestes Gesprächserlebnis? Was möchten Sie künftig unbedingt einbringen?
h Die 3 Königsfragen
p Jedes Unternehmen sucht Antworten auf diese drei Kernfragen. Wie beantworten Sie sie durch Ihren Auftritt?
card 1. Kompetenz: Can you do the job?
sub Verfügen Sie über das Wissen und die Erfahrung für den Erfolg?
li Woran ist erkennbar, dass ich fachlich qualifiziert bin?
li Beantwortet mein Auftritt die Frage, ob ich den Job machen kann?
q Meine Antwort
card 2. Motivation: Will you love the job?
sub Sind Sie begeistert und engagiert?
li Woran ist meine hohe Motivation spürbar?
li Begeistere ich andere durch meine Einstellung?
q Meine Antwort
card 3. Persönlichkeit: Can we tolerate working with you?
sub Passen wir menschlich zusammen?
li Ist meine Persönlichkeit als Mehrwert erkennbar?
li Würde man gerne jeden Tag mit mir zusammenarbeiten?
q Meine Antwort

# Das Telefongespräch
p Der erste Eindruck am Telefon kann Türen öffnen. Gute Vorbereitung ist Pflicht (siehe auch die Checkliste Telefonieren).
card Vorbereitung
c Ruhige Umgebung ohne Störungen.
c Unterlagen bereit: Dossier, Fragen, Stift.
c Ziel des Anrufs klar: Informationen holen oder Termin vereinbaren?
c Gute Stimmung und ein Lächeln: Man hört es!
card Telefon-Protokoll
cols 2
s Firma
s Ansprechperson
q Einstieg: «Guten Tag, mein Name ist … Ich beziehe mich auf … / Ich interessiere mich für …»
q Meine Fragen (1–3 offene W-Fragen)
q Erhaltene Informationen und Antworten
q Verbleib und nächster Schritt

# Vorstellungsgespräch
card Vorbereitung: Information & Organisation
c Informationen über das Unternehmen gesammelt (Produkte, Grösse, Leitbild).
c Eigene Unterlagen studiert: Was steht in meinem Lebenslauf?
c Lohnvorstellung definiert (Spanne von–bis).
c Kleidung gewählt, passend zur Branche und Position.
c Anreise geplant, mit Zeitpuffer.
card Im Gespräch: Kommunikation
li Aktiv zuhören und ausreden lassen.
li Etwa 50 % Redeanteil anstreben.
li Blickkontakt halten, auf die Körpersprache achten (aufrecht, offen).
li Bei Unklarheiten nachfragen.
h Häufige Fragen trainieren
card Zur Person & Motivation
q Erzählen Sie uns etwas über sich! (Ihr Pitch)
q Warum wollen Sie genau diesen Job, und warum zu uns?
q Was sind Ihre Stärken, was Ihre Schwächen?
q Wo sehen Sie sich in 5 Jahren?
card Zu Lebenslauf & Wechsel
q Warum haben Sie Firma XY verlassen?
q Erklären Sie diese Lücke oder diesen Wechsel im Lebenslauf.
q Was war Ihr grösster Erfolg, was Ihr grösster Misserfolg?

# Lohnverhandlung
p Nennen Sie eine Spanne und betrachten Sie das Gesamtpaket: Lohn, Ferien, Sozialleistungen, Zusatzleistungen.
card Mein Lohn-Script
cols 2
s Jahresbrutto von CHF
s bis CHF
q Argumentation: Warum bin ich das wert?

# Nachbereitung
card Gesprächs-Reflexion
q Was lief gut?
q Lernfelder: Was mache ich nächstes Mal besser?
q Gefühl zum Unternehmen und zum Team

# Assessment-Fragen (Vertiefung)
p Zur Vorbereitung auf anspruchsvolle Interviews. Denken Sie an konkrete Beispiele nach der STAR-Methode: Situation, Task (Aufgabe), Aktion, Resultat.
card Motivation & Leistung
li Nennen Sie eine Situation, in der Sie besonders motiviert waren. Warum?
li Worauf sind Sie besonders stolz?
li Was demotiviert Sie?
card Selbstmanagement & Belastbarkeit
li Wie reagieren Sie, wenn das Arbeitsvolumen unerwartet steigt?
li Schildern Sie einen beruflichen Rückschlag. Wie sind Sie damit umgegangen?
li Wie stellen Sie sicher, dass Sie fehlerfrei arbeiten?
card Soziale Kompetenz & Team
li Wie gewinnen Sie Kontakt zu neuen Kolleginnen und Kunden?
li Was war Ihr grösster Konflikt im Team, und wie wurde er gelöst?
li Arbeiten Sie lieber allein oder im Team? Warum?
card Führung (falls relevant)
li Wie delegieren Sie Aufgaben?
li Wie gehen Sie mit ungenügender Leistung im Team um?
li Wie motivieren Sie Ihr Team für Ziele?
card Meine Praxisbeispiele (STAR)
q Beispiel 1
q Beispiel 2
q Beispiel 3
`,
  },
  {
    slug: "fragenkatalog",
    phase: 4,
    kind: "Workbook",
    title: "Fragenkatalog Gesprächstraining",
    subtitle: "Antworten vorbereiten, Stolpersteine entschärfen",
    lead: "Ein souveräner Auftritt basiert auf der Reflexion der eigenen Stärken, dem Umgang mit kritischen Fragen und der Fähigkeit, authentisch auf das Gegenüber zu reagieren. Gute Vorbereitung ist die halbe Miete.",
    body: `
# Rolle Linienvorgesetzte/r: Standardfragen
p Häufige Fragen zum Werdegang und zur Person.
card 1. Werdegang
q Führen Sie uns kurz durch Ihren Lebenslauf.
card 2. Selbstreflexion
q Wo sehen Sie Ihre Stärken, wo Ihre Schwächen?
card 3. Alleinstellungsmerkmal
q Warum Sie und nicht jemand anders?

# Rolle HR: Stolpersteine im Dossier
p Kritische Punkte in Ihren Unterlagen, z. B. Lücken, häufige Wechsel, fehlende Erfahrung in der Schweiz, ein schwaches Zeugnis.
card 4. Stolperstein I
s Die Frage dazu
q Meine Antwort
card 5. Stolperstein II
s Die Frage dazu
q Meine Antwort
card 6. Stolperstein III
s Die Frage dazu
q Meine Antwort

# Rolle HR: Überraschungsfragen
p Unvorhergesehene Fragen testen Flexibilität und Spontaneität.
card 7. Überraschungsfrage I
s Die Frage
q Meine Antwort
card 8. Überraschungsfrage II
s Die Frage
q Meine Antwort

# Weitere häufige Fragen
p Tippen Sie an, welche Fragen Sie schon sicher beantworten können. Für die anderen notieren Sie unten Stichworte.
card Zur Person
chips Warum sollten wir uns für Sie entscheiden? | Wie reagieren Sie bei Konflikten? | Was bringt Sie aus der Ruhe?
card Zusammenarbeit
chips Arbeiten Sie lieber allein oder im Team? | Was ist Ihnen in der Zusammenarbeit wichtig? | Was erwarten Sie von Ihrer/Ihrem Vorgesetzten?
card Motivation
chips Was wissen Sie über unsere Firma? | Wie stellen Sie sich die Arbeit vor? | Wo haben Sie sich noch beworben? | Seit wann suchen Sie eine Stelle? | Was motiviert Sie bei der Arbeit?
card Wechsel & Verfügbarkeit
chips Warum haben Sie gekündigt bzw. wurde Ihnen gekündigt? | Was gefiel Ihnen an der letzten Stelle, was nicht? | Sind Sie bereit für Überstunden oder Schichtarbeit? | Ab wann können Sie anfangen?
card Lohn & Referenzen
chips Was haben Sie zuletzt verdient? | Was möchten Sie bei uns verdienen? | Wo dürfen wir Referenzen einholen?
end
note Fragen zu Familienplanung, Schwangerschaft, Religion oder Gesundheit (ausser sie betreffen die Stelle direkt) sind im Bewerbungsgespräch in der Regel nicht zulässig. Sie dürfen höflich ausweichen.
card Meine Stichworte
q Antworten, die ich noch üben will

# Eigene Fragen an das Unternehmen
p Das Ende des Gesprächs ist Ihre Gelegenheit, eigene Akzente zu setzen.
card Meine Fragen
q Welche Fragen möchte ich dem Arbeitgeber stellen?
`,
  },

  // ───────────── Phase 5 ─────────────
  {
    slug: "checkliste-bewerbungsgespraeche",
    phase: 5,
    kind: "Checkliste",
    title: "Checkliste Bewerbungsgespräche",
    subtitle: "Vorbereitung, Durchführung & Nachbereitung",
    lead: "Sicherheit durch Struktur: Im Vorstellungsgespräch sind Sie als Persönlichkeit gefragt. Gründliche Vorbereitung reduziert Nervosität und sorgt dafür, dass Sie von der Anreise bis zum Follow-up alles im Blick haben.",
    body: `
# Vorbereitung: Alles im Griff
p In dieser Phase bestimmen Sie den Erfolg des Gesprächs entscheidend mit.
card Mitnehmen
c 2 Bewerbungsdossiers (eines für Sie, eines für das Gegenüber).
c Schreibzeug, Agenda und Notizblock.
c Eigene vorbereitete Fragen und das Stelleninserat.
c Aktuelles Referenzblatt.
card Auftritt & Aussehen
c Passende Kleidung: sauber, branchenüblich, eher dezent.
c Gepflegtes Äusseres (Haare, Nägel, dezentes Parfum).
card Anreise
c Genug Zeitpuffer eingeplant (Ankunft etwa 10 Minuten vorher).
c Telefonnummer und Name der Ansprechperson notiert.
card Informationen sammeln
c Infos über das Unternehmen (Grösse, Geschichte, Leitbild).
c Eigene Unterlagen und Verkaufsargumente nochmals studiert.
c Lohnvorstellung definiert (branchenübliche Spanne).
card Eigene Fragen vorbereiten
q Welche Fragen signalisieren echtes Interesse?

# Durchführung: Der verbindende Dialog
p Achten Sie auf ausgewogene Kommunikation und einen höflichen Umgang.
card Während des Gesprächs
c Kommunikation: Aktiv zuhören, das Gegenüber ausreden lassen.
c Anteil: Etwa 50 % selbst sprechen, 50 % dem Gegenüber überlassen.
c Präzision: Kurz und genau antworten, auf die Wortwahl achten.
c Körpersprache: Offene Haltung, Blickkontakt, lächeln.
c Umgangsformen: Höflich bleiben, das Gegenüber mit Namen ansprechen.
c Abschluss: Nächste Schritte klären (wer macht bis wann was?).

# Nachbereitung: Reflexion & Handlung
p Die Wirkung des Gesprächs hängt stark von Reflexion und Follow-up ab.
card Persönliche Reflexion
q Was sagt mein Bauchgefühl? Waren wir uns sympathisch?
q Was lief besonders gut? Was optimiere ich beim nächsten Mal?
q Gefallen mir Unternehmen, Team und Arbeitsplatz?
card Nach dem Gespräch
c Dank: Kurze Dankes-E-Mail geschickt und das Interesse betont.
c Termine: Abgemachte Fristen eingehalten (z. B. Unterlagen nachgereicht).
c Nachfassen: Ohne Rückmeldung zum vereinbarten Termin aktiv nachgefragt.
`,
  },
  {
    slug: "checkliste-telefonieren",
    phase: 5,
    kind: "Checkliste",
    title: "Checkliste Telefonieren",
    subtitle: "Souverän am Telefon, vom ersten Anruf bis zum Telefoninterview",
    lead: "Ob Sie wegen einer Stelle anrufen oder zum Telefoninterview eingeladen sind: Am Telefon zählt nur, was man hört. Mit dieser Checkliste sind Technik, Ort, Unterlagen und Reaktionen vorbereitet.",
    body: `
# Vor dem Anruf
card 1. Technik bereit
c Akku geladen, gute Verbindung.
c Bei Video-Calls: Kamera, Mikrofon und Link vorher getestet.
card 2. Guter Zeitpunkt
c Termin abgemacht: Wann passt es Ihnen und Ihrer Kontaktperson am besten?
c Gut vorbereitet, damit das Gespräch nicht länger dauert als nötig.
card 3. Passender Ort
c Ruhig, konzentriert, ohne Unterbrechungen und Störgeräusche.
c Aufrecht und bequem: Eine gute Haltung macht die Stimme kräftiger.
c Ein Glas Wasser bereit.
card 4. Unterlagen parat
c Name der Kontaktperson, Inserat und Informationen über die Firma.
c Bewerbungsdossier, Kalender und Notizzettel.
c 1–5 Fragen: Warum rufe ich an, was will ich klären?
c Ihre wichtigsten Aussagen zu Qualifikation, Motivation und Persönlichkeit.

# Reaktionen vorbereiten
card 5. Was sage ich bei …
q … einem «Ja»: Wie geht es weiter?
q … einem «Vielleicht»: Was braucht es jetzt noch?
q … einem «Nein» (kein Interesse, keine Zeit, keine Stelle frei): Wie schliesse ich gut ab und bleibe in Verbindung?

# Nach dem Anruf
card 6. Verlässlich sein
c Notizen gemacht: Was wurde vereinbart? Nächster Termin? Etwas nachschicken?
c Zugesagtes pünktlich erledigt, damit man sich auf Sie verlassen kann.
card Notizen
q Vereinbarungen und nächste Schritte
`,
  },
  {
    slug: "bewerbung-4-0",
    phase: 5,
    kind: "Workbook",
    title: "Bewerbung 4.0 & Bewerbungsvideo",
    subtitle: "Rekrutierungstrends und Ihr Video als digitale Visitenkarte",
    lead: "Das Bewerbungsvideo ist ein starkes Mittel der Selbstpräsentation: Es schafft sofort Aufmerksamkeit, bleibt in Erinnerung und löst Emotionen aus. Dieses Workbook führt von der Standortbestimmung über das Drehbuch bis zum Versand.",
    body: `
# Technologisierung & Rekrutierung
p Die Digitalisierung verändert Berufsbilder und die Art, wie wir uns bewerben. Software und KI übernehmen erste Auswahlschritte, Medienkompetenz wird zur Schlüsselqualifikation.
quote Wir haben nicht die Wahl, ob wir Social Media nutzen. Die Frage ist, wie gut wir sie nutzen. -- Erik Qualman
card Meine Ausgangslage
q Welche digitalen Kanäle nutze ich schon für die Stellensuche?
q Wie schätze ich meine Wirkung im digitalen Raum ein (LinkedIn, Portfolio)?
card Meine Medienkompetenz
q Methoden & Fertigkeiten: Wie fit bin ich mit neuen Technologien und Apps?
q Mindset: Wie offen bin ich für Neues, wie kreativ gehe ich mit Veränderungen um?
q Infrastruktur & Netzwerk: Auf welche Ressourcen (Kamera, Software, Unterstützung) kann ich zurückgreifen?

# Videoanalyse
p Das Video ersetzt das Dossier noch nicht, ist aber ein mächtiger Türöffner. Suchen Sie auf YouTube nach «Bewerbungsvideo» und analysieren Sie etwa fünf Beispiele.
cols 2
card Was mir gefällt (Inspiration)
q Was bleibt positiv in Erinnerung?
card Was ich vermeiden will
q Was sind No-Gos, bei denen ich wegklicken würde?

# Konzept & Drehbuch
p Planen Sie Ihr Kurzporträt von 60–120 Sekunden präzise, bevor Sie filmen.
card Strategie-Check
s USP / Kernbotschaft: Was ist meine zentrale Aussage?
s Zielgruppe: Branche, Unternehmenskultur?
s Setting: Hintergrund, Kleidung, Ausstattung?
card 1. Einstieg (Hook)
q Wie wecke ich in den ersten 5–10 Sekunden Interesse?
card 2. Kernbotschaft
q Was sind meine wichtigsten Kompetenzen und Erfahrungen?
card 3. Mehrwert & Call to Action
q Welchen Nutzen biete ich, und was ist der nächste Schritt?
h Storyboard
grid Szene | Bild / Aktion | Ton / Text / Botschaft
rows 1 | 2 | 3 | 4 | 5

# Technik & Produktion
card Hardware & Software
li Kamera: Ein Smartphone in HD reicht meist. Entscheidend sind Licht und Ton.
li Stativ: Für ein ruhiges Bild (oder eine Handy-Halterung).
li Schnitt: z. B. iMovie, CapCut, Clipchamp oder DaVinci Resolve.
card Checkliste Aufnahme
c Licht: Gesicht gut ausgeleuchtet, Licht von vorne, keine harten Schatten.
c Ton: Ruhige Umgebung, keine Störgeräusche, kein Hall.
c Position: Kamera auf Augenhöhe, nicht von unten.
c Format: Querformat 16:9 für Desktop und YouTube.
c Sprechen: Kernbotschaften frei und deutlich üben, nicht ablesen.
card Schnitt-Tipps
li Länge: 60–120 Sekunden. Nach 60 Sekunden sinkt die Aufmerksamkeit deutlich.
li Einblendungen: Name, Kontakt und Kernkompetenzen als Text im Bild.
li Schnittbilder: Arbeitsproben oder Grafiken lockern das reine «Talking Head»-Video auf.
li Musik: Nur lizenzfreie Musik verwenden.

# Einsatz & Versand
card Wo setze ich das Video ein?
chips Als Ergänzung zum Dossier | Statt des Bewerbungsbriefs | Im LinkedIn-Profil | Für Aktivbewerbungen
card Veröffentlichen
li Hosting: YouTube «nicht gelistet» für diskrete Bewerbungen oder Vimeo mit Passwort.
li Einbinden: Link im Lebenslauf, im Brief oder im LinkedIn-Profil.
li Dateiformat: MP4 ist Standard.
s Gewählte Plattform / Übermittlung
card Meine To-do-Liste bis zum fertigen Video
q To-dos
`,
  },
  {
    slug: "feedback-bewerbungsvideo",
    phase: 5,
    kind: "Feedbackbogen",
    title: "Feedbackkriterien Bewerbungsvideo",
    subtitle: "Analyse und Bewertung Ihres Bewerbungsvideos",
    lead: "Ein Video sagt mehr als tausend Worte. Mit diesen Kriterien beurteilen Sie (oder jemand aus der Community) Strategie, Auftritt und Technik Ihres Videos systematisch, und sehen, wo es noch besser werden kann.",
    body: `
# Strategie & Selbstpräsentation
p Tippen Sie an, was schon überzeugt. Notieren Sie zu jedem Bereich Anmerkungen.
card 1. Strategie
c Zielorientierung: Die Absicht ist klar.
c Zielgruppe: Das Video passt zu den Adressaten.
c Einsatz: Möglichkeiten und Potenziale sind erkennbar.
q Anmerkungen
card 2. Selbstpräsentation
c USP & Kernbotschaft: Es wird klar, was Sie besonders macht.
c Auftritt & Wirkung: Mimik, Gestik und Kleidung überzeugen.
q Anmerkungen

# Konzept & Bildsprache
card 3. Konzept
c Idee: Originell und nachvollziehbar.
c Aufbau: Klare Struktur und Methode.
c Länge: Angemessen (60–120 Sekunden).
c Wording: Passende Sprache und Texte.
q Anmerkungen
card 4. Bildsprache
c Bildqualität, Farben und Licht.
c Kameraführung, Zoom und Bildausschnitt.
c Fotos und Grafiken.
q Anmerkungen

# Ton, Ausstattung & Schnitt
card 5. Ton
c Tonqualität und Lautstärke.
c Aussprache, Verständlichkeit und Tempo.
c Musikauswahl (falls vorhanden).
q Anmerkungen
card 6. Ausstattung
c Raum und Setting wirken passend.
c Material und Equipment.
c Symbole und Visualisierungen.
q Anmerkungen
card 7. Videoschnitt
c Übergänge und Effekte.
c Bild, Text und Ton sind aufeinander abgestimmt.
q Anmerkungen
`,
  },
];
