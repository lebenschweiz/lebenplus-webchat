/* Job-Ampel: Farbe aus amtlichen Kennzahlen (window.AM, /lp/arbeitsmarkt.js).
   Je Beruf: Berufsgruppe nach CH-ISCO-19 (2-stellig), Code der meldepflichtigen
   Berufsart 2027 (falls auf der Liste) und zwingende Anerkennungsstelle. */
(function () {
  "use strict";
  var A = window.AM, S = A.seco;
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return Math.round(n).toLocaleString("de-CH").replace(/,/g, "'"); };
  var pc = function (n) { return n.toFixed(1).replace(".", ",") + " %"; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  var REC = {
    MEBEKO: "Ausländische Diplome in Medizinalberufen anerkennt die Medizinalberufekommission MEBEKO (BAG). Für den Registereintrag sind zudem Kenntnisse einer Landessprache nachzuweisen.",
    SRK: "Für die Berufsausübung braucht es die Anerkennung des ausländischen Diploms durch das Schweizerische Rote Kreuz (SRK).",
    EDK: "Ausländische Lehrdiplome anerkennt die Schweizerische Konferenz der kantonalen Erziehungsdirektoren (EDK). Ohne Anerkennung ist eine feste Anstellung an öffentlichen Schulen in der Regel nicht möglich.",
    ANWALT: "Vor Gericht vertreten dürfen nur Anwältinnen und Anwälte mit kantonalem Anwaltspatent oder, aus EU/EFTA-Staaten, mit Eintrag nach dem Anwaltsgesetz (BGFA).",
    PSYKO: "Für die Psychotherapie braucht es die Anerkennung durch die Psychologieberufekommission PsyKo (BAG).",
  };
  // [Titel, ISCO-2, Meldepflicht-Code 2027 oder "", Anerkennung oder ""]
  var DB = {
    "Informatik": [
      ["Softwareentwickler/in", "25", "", ""], ["SAP-Berater/in", "25", "", ""], ["Cyber-Security-Spezialist/in", "25", "", ""],
      ["Systemadministrator/in, Cloud Engineer", "25", "", ""], ["Data Analyst / Data Scientist", "25", "", ""], ["IT-Support, Helpdesk", "35", "", ""],
    ],
    "Gesundheit": [
      ["Ärztin / Arzt", "22", "", "MEBEKO"], ["Apotheker/in", "22", "", "MEBEKO"], ["Zahnärztin / Zahnarzt", "22", "", "MEBEKO"],
      ["Pflegefachperson HF/FH", "22", "", "SRK"], ["Physiotherapeut/in", "22", "", "SRK"], ["Hebamme", "22", "", "SRK"],
      ["Fachperson Medizinisch-technische Radiologie", "32", "", "SRK"], ["Fachfrau/Fachmann Gesundheit (FaGe)", "32", "", ""],
      ["Pflegehelfer/in, Betreuung Betagte", "53", "", ""], ["Psychotherapeut/in", "26", "", "PSYKO"],
    ],
    "Bau und Handwerk": [
      ["Elektroinstallateur/in", "74", "", ""], ["Bauführer/in, Polier/in", "31", "", ""], ["Sanitär- und Heizungsinstallateur/in", "71", "", ""],
      ["Zimmermann / Zimmerin", "71", "", ""], ["Schreiner/in", "75", "", ""], ["Maler/in", "71", "71310", ""], ["Gipser/in, Trockenbauer/in", "71", "71230", ""],
      ["Architekt/in", "21", "", ""], ["Bauhilfsarbeiter/in", "93", "90, 93", ""],
    ],
    "Finanzen und Büro": [
      ["Buchhalter/in, Treuhänder/in", "24", "", ""], ["Controller/in", "24", "", ""], ["Compliance, Risk Management", "24", "", ""],
      ["Kaufmännische/r Sachbearbeiter/in", "41", "", ""], ["Versicherungsfachperson", "33", "", ""], ["Callcenter, Kundendienst am Telefon", "42", "4222–4223", ""],
      ["Empfang, Réception", "42", "4225–4229", ""],
    ],
    "Industrie und Technik": [
      ["Maschineningenieur/in", "21", "", ""], ["Elektroingenieur/in, Automation", "21", "", ""], ["Chemiker/in", "21", "21130", ""],
      ["Biologe/Biologin", "21", "21310", ""], ["Qualitätsmanagement (Pharma, Medtech)", "31", "", ""], ["Polymechaniker/in", "72", "", ""],
      ["Schweisser/in", "72", "72120", ""], ["Uhrenarbeiter/in", "73", "73112", ""], ["Lastwagenführer/in", "83", "", ""], ["Staplerfahrer/in, Lager", "83", "83440", ""],
    ],
    "Bildung und Soziales": [
      ["Lehrperson Primar/Sekundar", "23", "", "EDK"], ["Dozent/in Hochschule", "23", "", ""], ["Sozialpädagoge/Sozialpädagogin", "34", "", ""],
      ["Fachperson Betreuung Kinder (Kita)", "53", "", ""], ["Sozialarbeiter/in", "26", "", ""],
    ],
    "Gastronomie, Hotellerie, Verkauf": [
      ["Koch / Köchin", "51", "51200", ""], ["Servicefachkraft", "51", "51313", ""], ["Barkeeper/in", "51", "51320", ""], ["Hotelrezeptionist/in", "42", "42240", ""],
      ["Hoteldirektion, Restaurantleitung", "14", "", ""], ["Coiffeur/Coiffeuse", "51", "", ""], ["Verkäufer/in Detailhandel", "52", "52230", ""],
      ["Reinigungskraft", "91", "91120", ""], ["Sicherheitsdienst", "54", "54140", ""], ["Küchenhilfe", "94", "94", ""],
    ],
    "Marketing, Medien, Recht": [
      ["Grafiker/in, Multimediadesigner/in", "21", "21660", ""], ["Marketing- oder Verkaufsleiter/in", "12", "1221", ""], ["Marketingspezialist/in", "24", "", ""],
      ["Event- und Konferenzplaner/in", "33", "33320", ""], ["Jurist/in, Anwalt/Anwältin", "26", "", "ANWALT"], ["Journalist/in", "26", "", ""],
    ],
  };

  var MELD = {}; A.meldepflicht2027.forEach(function (m) { MELD[m[0]] = m[1]; });
  var BHG = {}; S.berufe.forEach(function (b) { BHG[b[0]] = b; });

  function judge(j) {
    var why = [], hg = BHG[j[1].charAt(0)], color;
    if (j[2]) {
      color = "bad";
      why.push("Meldepflichtig 2027: „" + MELD[j[2]] + "“. Die Arbeitslosenquote dieser Berufsart liegt bei mindestens 5 %.");
    } else {
      why.push("Nicht auf der Liste der meldepflichtigen Berufsarten 2027.");
    }
    var above = hg[2] > S.quote;
    why.push("Arbeitslosigkeit in der Berufshauptgruppe „" + hg[1] + "“: " + pc(hg[2]) + " (Schweiz " + pc(S.quote) + ")" + (above ? ", also über dem Schnitt." : "."));
    if (j[3]) why.push("Diplomanerkennung nötig (" + (j[3] === "ANWALT" ? "Anwaltspatent" : j[3] === "PSYKO" ? "PsyKo" : j[3]) + ").");
    if (!color) color = above || j[3] ? "warn" : "good";
    return { color: color, why: why, hg: hg };
  }
  var LABEL = { bad: "Rot · viel Konkurrenz", warn: "Gelb · mit Hürden", good: "Grün · gute Ausgangslage" };

  $("stand").textContent = A.stand; $("s-monat").textContent = S.monat;
  $("src-seco").href = S.url; $("src-meld").href = A.meldepflichtUrl;

  var grp = $("grp"), job = $("job");
  grp.innerHTML = '<option value="">– Berufsfeld wählen –</option>' + Object.keys(DB).map(function (g) { return '<option>' + esc(g) + "</option>"; }).join("");
  function fillJobs() {
    var list = DB[grp.value] || [];
    job.disabled = !list.length;
    job.innerHTML = '<option value="">' + (list.length ? "– Beruf wählen –" : "Zuerst Berufsfeld wählen") + "</option>" + list.map(function (j, i) { return '<option value="' + i + '">' + esc(j[0]) + "</option>"; }).join("");
  }
  grp.addEventListener("change", function () { fillJobs(); show(); });
  job.addEventListener("change", show);

  function show() {
    var j = (DB[grp.value] || [])[job.value];
    $("result").classList.toggle("hidden", !j);
    if (!j) return;
    var r = judge(j);
    Array.prototype.forEach.call(document.querySelectorAll(".lights span"), function (s) { s.className = s.dataset.c === r.color ? "on " + r.color : ""; });
    $("r-tag").className = "tag " + r.color; $("r-tag").textContent = LABEL[r.color];
    $("r-title").textContent = j[0];
    $("r-why").innerHTML = r.why.map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("");
    var lohn = A.lohn[j[1]];
    $("r-stats").innerHTML = [
      ["Medianlohn der Berufsgruppe", "CHF " + fmt(lohn), "brutto/Monat, Vollzeit (Schweiz " + fmt(A.lohnTotal) + ")"],
      ["Arbeitslosenquote Berufshauptgruppe", pc(r.hg[2]), S.monat],
      ["Stellenmeldepflicht 2027", j[2] ? "Ja" : "Nein", j[2] ? "RAV-Vorsprung von 5 Arbeitstagen" : "Stellen werden frei ausgeschrieben"],
    ].map(function (x) { return '<div class="stat"><div class="k">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + "</div></div>"; }).join("");
    $("r-rec").classList.toggle("hidden", !j[3]);
    $("r-rec").textContent = j[3] ? REC[j[3]] : "";
    try { localStorage.setItem("lp-ampel", JSON.stringify([grp.value, job.value])); } catch (e) {}
  }

  // Suche
  var norm = function (s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
  $("q").addEventListener("input", function () {
    var q = norm($("q").value.trim()); if (q.length < 2) return;
    for (var g in DB) for (var i = 0; i < DB[g].length; i++) if (norm(DB[g][i][0]).indexOf(q) >= 0) { grp.value = g; fillJobs(); job.value = String(i); show(); return; }
  });

  // Übersicht
  $("all").innerHTML = Object.keys(DB).map(function (g) {
    return '<h4 style="margin:14px 0 6px;font-size:15px;color:var(--accent-text)">' + esc(g) + '</h4><div class="list">' + DB[g].map(function (j, i) {
      return '<button type="button" data-g="' + esc(g) + '" data-i="' + i + '"><span class="dot ' + judge(j).color + '"></span>' + esc(j[0]) + "</button>";
    }).join("") + "</div>";
  }).join("");
  $("all").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-g]"); if (!b) return;
    grp.value = b.dataset.g; fillJobs(); job.value = b.dataset.i; show();
    $("result").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  fillJobs();
  try { var s = JSON.parse(localStorage.getItem("lp-ampel") || "null"); if (s && DB[s[0]]) { grp.value = s[0]; fillJobs(); job.value = s[1]; show(); } } catch (e) {}
})();
