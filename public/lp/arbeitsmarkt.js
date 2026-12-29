/* Aktuelle Arbeitsmarktzahlen für Arbeitsmarkt-Analyse und Job-Ampel.
   Nur amtliche Quellen. Monatlich nachführen, sobald das SECO „Die Lage auf
   dem Arbeitsmarkt“ publiziert (jeweils in der ersten Woche des Folgemonats).

   Quellen:
   - SECO, Die Lage auf dem Arbeitsmarkt, November 2026 (publiziert 07.12.2026)
   - BFS, Beschäftigungsstatistik (BESTA) 3. Quartal 2026 (publiziert 26.11.2026)
   - SECO/Arbeit.swiss, Meldepflichtige Berufsarten 2027 (gültig 01.01.–31.12.2027)
   - BFS, Lohnstrukturerhebung 2024 (publiziert 25.11.2025)
*/
window.AM = {
  stand: "November 2026",
  seco: {
    monat: "November 2026",
    publiziert: "07.12.2026",
    url: "https://www.arbeit.swiss/api/media/fileservice/sdweb-docs-prod-arbeitswiss-files/files/2026/12/07/8cb309a4-e083-477e-8f80-552ce7f35770.pdf",
    quote: 3.1, quoteVormonat: 3.0,
    arbeitslose: 144040,
    stellensuchende: 235963, quoteStellensuchende: 5.0,
    offeneStellenRAV: 39089,
    sprachregion: [["Deutschschweiz", 2.6], ["Westschweiz und Tessin", 4.2]],
    nationalitaet: [["Schweizer/innen", 2.1], ["Ausländer/innen", 5.3], ["davon EU/EFTA", 4.9], ["davon übrige Staaten", 6.4]],
    alter: [["15–24 Jahre", 3.1], ["25–49 Jahre", 3.3], ["50–64 Jahre", 2.7]],
    kantone: {
      ZH: 2.9, BE: 2.3, LU: 2.0, UR: 0.8, SZ: 1.2, OW: 1.1, NW: 1.2, GL: 1.7, ZG: 2.7, FR: 2.6, SO: 3.1, BS: 4.5, BL: 3.1,
      SH: 3.2, AR: 1.7, AI: 0.6, SG: 2.0, GR: 1.4, AG: 3.2, TG: 2.3, TI: 3.3, VD: 4.9, VS: 3.6, NE: 4.3, GE: 5.3, JU: 4.1,
    },
    // Berufshauptgruppen CH-ISCO-19 (Quote in %)
    berufe: [
      ["1", "Führungskräfte", 2.6],
      ["2", "Akademische Berufe", 2.6],
      ["3", "Techniker/innen und gleichrangige Berufe", 2.5],
      ["4", "Bürokräfte und verwandte Berufe", 3.7],
      ["5", "Dienstleistungsberufe und Verkauf", 4.1],
      ["6", "Fachkräfte Land- und Forstwirtschaft", 0.8],
      ["7", "Handwerks- und verwandte Berufe", 3.0],
      ["8", "Anlagen- und Maschinenbedienung, Montage", 2.8],
      ["9", "Hilfsarbeitskräfte", 7.9],
    ],
    // Wirtschaftsabteilungen nach letztem Arbeitgeber (Quote in %; laut SECO leicht überschätzt)
    branchen: [
      ["Gastgewerbe", 6.8],
      ["Leder, Lederwaren, Schuhe", 7.7],
      ["Uhrenindustrie", 5.0],
      ["Forschung und Entwicklung", 5.1],
      ["Information und Kommunikation", 4.2],
      ["Informatikdienstleistungen", 4.1],
      ["Grosshandel", 4.0],
      ["Nahrungsmittel, Getränke, Tabak", 3.9],
      ["Banken", 3.8],
      ["Detailhandel", 3.7],
      ["Chemische Industrie, Mineralöl", 3.7],
      ["Elektrotechnik, Elektronik, Uhren, Optik", 3.6],
      ["Metallerzeugung, Metallerzeugnisse", 3.6],
      ["Kunst, Unterhaltung, Erholung", 3.4],
      ["Verkehr und Transport", 3.3],
      ["Freiberufliche, technische und wissenschaftliche Dienstleistungen", 3.3],
      ["Baugewerbe", 3.2],
      ["Fahrzeugbau", 3.1],
      ["Grundstücks- und Wohnungswesen", 2.9],
      ["Autohandel und -gewerbe", 2.9],
      ["Versicherungen", 2.6],
      ["Maschinenbau", 2.6],
      ["Gesundheits- und Sozialwesen", 2.1],
      ["Öffentliche Verwaltung, Sozialversicherungen", 1.9],
      ["Energieversorgung", 1.9],
      ["Erziehung und Unterricht", 1.7],
      ["Land- und Forstwirtschaft, Fischerei", 1.3],
    ],
  },
  besta: {
    quartal: "3. Quartal 2026",
    publiziert: "26.11.2026",
    beschaeftigte: 5.684, // Mio., ohne Landwirtschaft
    veraenderungVorjahr: 1.2, // %
    offeneStellen: 93900,
    offeneStellenVorjahr: 3.3, // %
    rekrutierungsschwierig: 34.2, // % der Unternehmen (gewichtet)
    aussichten: 1.03, // Beschäftigungsaussichten-Indikator
    aufbau: 10.6, abbau: 5.1, // % der Unternehmen mit geplantem Personalauf-/abbau
  },
  // Meldepflichtige Berufsarten 2027 (Arbeitslosenquote der Berufsart ≥ 5 %)
  meldepflicht2027: [
    ["1221", "Führungskräfte in Vertrieb und Marketing"],
    ["21130", "Chemiker/innen"],
    ["21310", "Biolog/innen, Botaniker/innen, Zoolog/innen"],
    ["21330", "Umweltwissenschaftler/innen"],
    ["21660", "Grafik- und Multimediadesigner/innen"],
    ["2422", "Spezialist/innen strategische Planung (Politik, Wirtschaft)"],
    ["24331", "Technische Verkaufsfachleute (Technik)"],
    ["24332", "Technische Verkaufsfachleute (Medizin)"],
    ["2631–2633", "Volkswirt/innen, Soziolog/innen, Philosoph/innen, Historiker/innen, Politolog/innen"],
    ["26540", "Regisseur/innen und Produzent/innen (Film, Bühne)"],
    ["26550", "Schauspieler/innen"],
    ["33320", "Konferenz- und Veranstaltungsplaner/innen"],
    ["4222–4223", "Callcenter, Telefonist/innen"],
    ["42240", "Hotelrezeptionist/innen"],
    ["4225–4229", "Auskunfts- und Empfangspersonal, Interviewer/innen"],
    ["51200", "Köche/Köchinnen"],
    ["51311", "Chefs de Service"],
    ["51313", "Servicekräfte und Servicehilfskräfte"],
    ["51320", "Barkeeper/innen"],
    ["52230", "Verkäufer/innen im Handel"],
    ["54140", "Sicherheitsdienstpersonal"],
    ["71140", "Betonierer/innen, Betonoberflächenfertiger/innen"],
    ["71190", "Sonstige Baukonstruktionsberufe"],
    ["71230", "Gipser/innen, Trockenbauer/innen"],
    ["71240", "Isolierer/innen"],
    ["71310", "Maler/innen"],
    ["72120", "Schweisser/innen, Brennschneider/innen"],
    ["72240", "Metallpolierer/innen, Schleifer/innen, Werkzeugschärfer/innen"],
    ["73112", "Uhrenarbeiter/innen"],
    ["81570", "Bediener/innen von Wäschereimaschinen"],
    ["83440", "Staplerfahrer/innen"],
    ["90, 93", "Hilfsarbeitskräfte (Bergbau, Bau, Produktion, Transport)"],
    ["91120", "Reinigungspersonal und Hilfskräfte (Büros, Hotels u. a.)"],
    ["92110", "Hilfsarbeitskräfte Gemüse- und Obstbau"],
    ["92140", "Hilfsarbeitskräfte Gartenbau"],
    ["94", "Hilfskräfte in der Nahrungsmittelzubereitung"],
    ["962", "Sonstige Hilfsarbeitskräfte"],
  ],
  meldepflichtUrl: "https://www.arbeit.swiss/api/media/fileservice/sdweb-docs-prod-arbeitswiss-files/files/2026/12/02/6498522c-0fc9-49ab-ae6b-82aebc2f49f6.pdf",
  // BFS LSE 2024: Medianlohn brutto/Monat nach Berufsgruppe (2-stellig), ganze Schweiz
  lohn: {
    "11": 10831, "12": 10375, "13": 9594, "14": 6723, "21": 8730, "22": 8000, "23": 9697, "24": 9509, "25": 9949, "26": 9122,
    "31": 7507, "32": 6203, "33": 7900, "34": 7078, "35": 7859, "41": 6637, "42": 5965, "43": 6035, "44": 6356,
    "51": 4927, "52": 4970, "53": 5629, "54": 6528, "61": 5622, "62": 6109, "71": 6172, "72": 6394, "73": 6165, "74": 6432,
    "75": 5302, "81": 5778, "82": 5980, "83": 5951, "91": 4549, "92": 4919, "93": 5541, "94": 4429, "96": 5288,
  },
  lohnTotal: 7024,
};
