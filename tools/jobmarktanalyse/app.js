/* Arbeitsmarkt Schweiz: liest window.AM (/lp/arbeitsmarkt.js). */
(function () {
  "use strict";
  var A = window.AM, S = A.seco, B = A.besta;
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return Math.round(n).toLocaleString("de-CH").replace(/,/g, "'"); };
  var pc = function (n) { return n.toFixed(1).replace(".", ",") + " %"; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var KT = { ZH: "Zürich", BE: "Bern", LU: "Luzern", UR: "Uri", SZ: "Schwyz", OW: "Obwalden", NW: "Nidwalden", GL: "Glarus", ZG: "Zug", FR: "Freiburg", SO: "Solothurn", BS: "Basel-Stadt", BL: "Basel-Landschaft", SH: "Schaffhausen", AR: "Appenzell A.Rh.", AI: "Appenzell I.Rh.", SG: "St. Gallen", GR: "Graubünden", AG: "Aargau", TG: "Thurgau", TI: "Tessin", VD: "Waadt", VS: "Wallis", NE: "Neuenburg", GE: "Genf", JU: "Jura" };

  Array.prototype.forEach.call(document.querySelectorAll("[data-am]"), function (el) {
    el.textContent = el.dataset.am.split(".").reduce(function (o, k) { return o && o[k]; }, A);
  });
  $("src-seco").href = S.url; $("m-link").href = A.meldepflichtUrl;

  function bars(el, rows, opt) {
    opt = opt || {};
    var max = opt.max || Math.max.apply(null, rows.map(function (r) { return r.v; }));
    el.innerHTML = rows.map(function (r) {
      return '<div class="brow' + (r.me ? " me" : "") + (r.dim ? " dim" : "") + '"><span class="n" title="' + esc(r.n) + '">' + esc(r.n) + '</span><span class="t"><span style="width:' + ((r.v / max) * 100).toFixed(1) + '%"></span></span><span class="val">' + (r.t || pc(r.v)) + "</span></div>";
    }).join("");
  }

  // Kennzahlen
  var k = [
    ["Arbeitslosenquote", pc(S.quote), S.monat + " (Vormonat " + pc(S.quoteVormonat) + ")"],
    ["Arbeitslose", fmt(S.arbeitslose), "beim RAV registriert"],
    ["Stellensuchende", fmt(S.stellensuchende), "Quote " + pc(S.quoteStellensuchende)],
    ["Offene Stellen", fmt(B.offeneStellen), B.quartal + ", +" + pc(B.offeneStellenVorjahr) + " zum Vorjahr"],
  ];
  $("kpis").innerHTML = k.map(function (x) { return '<div class="stat"><div class="k">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + "</div></div>"; }).join("");

  // Kantone
  var sel = $("kt"), saved = "";
  try { saved = localStorage.getItem("lp-kanton") || ""; } catch (e) {}
  sel.innerHTML = '<option value="">– wählen –</option>' + Object.keys(KT).sort(function (a, b) { return KT[a].localeCompare(KT[b], "de"); }).map(function (c) { return '<option value="' + c + '">' + esc(KT[c]) + "</option>"; }).join("");
  sel.value = KT[saved] ? saved : "";
  function renderKt() {
    var c = sel.value;
    try { localStorage.setItem("lp-kanton", c); } catch (e) {}
    var rows = Object.keys(S.kantone).map(function (x) { return { n: KT[x], v: S.kantone[x], me: x === c }; }).sort(function (a, b) { return b.v - a.v; });
    rows.splice(rows.findIndex(function (r) { return r.v < S.quote; }), 0, { n: "Schweiz", v: S.quote, dim: true });
    bars($("kt-bars"), rows);
    var t = $("kt-text");
    if (!c) { t.textContent = "Wähle deinen Kanton, um ihn mit der ganzen Schweiz zu vergleichen."; return; }
    var q = S.kantone[c], rank = Object.keys(S.kantone).filter(function (x) { return S.kantone[x] < q; }).length + 1;
    t.innerHTML = "<strong>" + esc(KT[c]) + ": " + pc(q) + "</strong>. " + (q < S.quote ? "Das ist tiefer als der Schweizer Schnitt von " + pc(S.quote) + "." : q > S.quote ? "Das ist höher als der Schweizer Schnitt von " + pc(S.quote) + "." : "Das entspricht dem Schweizer Schnitt.") + " Rang " + rank + " von 26 (1 = tiefste Quote).";
  }
  sel.addEventListener("change", renderKt);
  renderKt();

  // Berufe mit Lohn
  var lohn1 = { "1": [10208], "2": [9027], "3": [7523], "4": [6370], "5": [5136], "6": [5670], "7": [6190], "8": [5897], "9": [5120] };
  bars($("beruf-bars"), S.berufe.slice().sort(function (a, b) { return b[2] - a[2]; }).map(function (b) {
    return { n: b[1], v: b[2], t: pc(b[2]) + " · " + fmt(lohn1[b[0]][0]) };
  }));
  bars($("pers-bars"), S.alter.concat(S.nationalitaet, S.sprachregion).map(function (x) { return { n: x[0], v: x[1] }; }));
  bars($("branche-bars"), S.branchen.map(function (x) { return { n: x[0], v: x[1] }; }).sort(function (a, b) { return b.v - a.v; }));

  // BESTA
  var bs = [
    ["Beschäftigte", B.beschaeftigte.toFixed(3).replace(".", ",") + " Mio.", "+" + pc(B.veraenderungVorjahr) + " zum Vorjahr"],
    ["Unternehmen mit Rekrutierungsproblemen", pc(B.rekrutierungsschwierig), "bei der Suche nach Fachkräften"],
    ["Beschäftigungsaussichten", B.aussichten.toFixed(2).replace(".", ","), B.aufbau.toString().replace(".", ",") + " % planen Aufbau, " + B.abbau.toString().replace(".", ",") + " % Abbau"],
  ];
  $("besta").innerHTML = bs.map(function (x) { return '<div class="stat"><div class="k">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + "</div></div>"; }).join("");
  $("rav-share").textContent = "im " + S.monat + " " + fmt(S.offeneStellenRAV) + " RAV-Stellen gegenüber rund " + fmt(B.offeneStellen) + " offenen Stellen laut BFS im " + B.quartal;

  // Meldepflicht
  var norm = function (s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
  function renderM() {
    var q = norm($("mq").value.trim());
    var rows = A.meldepflicht2027.filter(function (m) { return !q || norm(m[1]).indexOf(q) >= 0; });
    $("mtable").innerHTML = rows.length ? rows.map(function (m) { return "<tr><td>" + esc(m[0]) + "</td><td>" + esc(m[1]) + "</td></tr>"; }).join("") : '<tr><td colspan="2">Nicht auf der Liste. Prüfe den genauen Beruf im offiziellen Check-up von Arbeit.swiss.</td></tr>';
  }
  $("mq").addEventListener("input", renderM);
  renderM();
})();
