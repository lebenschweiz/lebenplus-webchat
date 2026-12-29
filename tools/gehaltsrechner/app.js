/* Medianlohn-Rechner: liest window.LSE (data.js, BFS LSE 2024). */
(function () {
  "use strict";
  var L = window.LSE;
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return Math.round(n).toLocaleString("de-CH").replace(/,/g, "'"); };
  var chf = function (n) { return "CHF " + fmt(n); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  var KT = { ZH: "Zürich", BE: "Bern", LU: "Luzern", UR: "Uri", SZ: "Schwyz", OW: "Obwalden", NW: "Nidwalden", GL: "Glarus", ZG: "Zug", FR: "Freiburg", SO: "Solothurn", BS: "Basel-Stadt", BL: "Basel-Landschaft", SH: "Schaffhausen", AR: "Appenzell A.Rh.", AI: "Appenzell I.Rh.", SG: "St. Gallen", GR: "Graubünden", AG: "Aargau", TG: "Thurgau", TI: "Tessin", VD: "Waadt", VS: "Wallis", NE: "Neuenburg", GE: "Genf", JU: "Jura" };
  var REG = {}; L.regions.forEach(function (r) { REG[r[0]] = r[1]; });
  var GRP = {}; L.groups.forEach(function (g) { GRP[g[0]] = g; });
  var AGE = ["alle Altersgruppen", "bis 29 Jahre", "30–49 Jahre", "50 Jahre und älter"];
  var SEX = ["alle", "Frauen", "Männer"];
  var state = { grp: "-1", kt: "", age: "0", sex: "0", per: "m12" };
  try { var saved = JSON.parse(localStorage.getItem("lp-lohn") || "{}"); Object.keys(state).forEach(function (k) { if (saved[k] != null) state[k] = String(saved[k]); }); } catch (e) {}

  function region() { return state.kt ? L.cantons[state.kt] : "-1"; }
  function get(r, g, a, s) { return L.v[r + "|" + g + "|" + a + "|" + s] || null; }

  // ---------- Auswahllisten ----------
  var grp = $("grp");
  var html = '<option value="-1">Alle Berufe</option>', open = false;
  L.groups.forEach(function (g) {
    if (g[0].slice(1) === "0") {
      if (open) html += "</optgroup>";
      html += '<optgroup label="' + esc(g[0][0] + " · " + g[1]) + '">';
      html += '<option value="' + g[0] + '">' + esc(g[1]) + " (gesamt)</option>";
      open = true;
    } else html += '<option value="' + g[0] + '">' + esc(g[0] + " · " + g[1]) + "</option>";
  });
  grp.innerHTML = html + "</optgroup>";
  var ktHtml = '<option value="">Ganze Schweiz</option>';
  Object.keys(KT).sort(function (a, b) { return KT[a].localeCompare(KT[b], "de"); }).forEach(function (k) {
    ktHtml += '<option value="' + k + '">' + esc(KT[k]) + "</option>";
  });
  $("kt").innerHTML = ktHtml;
  $("akt").innerHTML = L.regions.map(function (r) { return '<option value="' + r[0] + '">' + esc(r[1]) + "</option>"; }).join("");

  function setSeg(id, v) {
    Array.prototype.forEach.call($(id).querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === v)); });
  }
  ["age", "sex", "per"].forEach(function (id) {
    $(id).addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      state[id] = b.dataset.v; setSeg(id, b.dataset.v); render();
    });
  });
  grp.addEventListener("change", function () { state.grp = grp.value; render(); });
  $("kt").addEventListener("change", function () { state.kt = $("kt").value; render(); });
  $("mine").addEventListener("input", render);
  $("pensum").addEventListener("input", render);

  // ---------- Suche ----------
  var norm = function (s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
  $("q").addEventListener("input", function () {
    var q = norm($("q").value.trim());
    var out = "";
    if (q.length >= 2) {
      L.groups.filter(function (g) { return g[0].slice(1) !== "0" && norm(g[1] + " " + g[2]).indexOf(q) >= 0; }).slice(0, 6).forEach(function (g) {
        out += '<button type="button" class="chip" data-g="' + g[0] + '">' + esc(g[1]) + "</button>";
      });
      if (!out) out = '<span class="sub">Nichts gefunden. Wähle die Gruppe unten aus der Liste.</span>';
    }
    $("hits").innerHTML = out;
  });
  $("hits").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-g]"); if (!b) return;
    state.grp = b.dataset.g; grp.value = state.grp; $("hits").innerHTML = ""; $("q").value = ""; render();
  });

  // ---------- Tabs ----------
  $("tabs").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-tab]"); if (!b) return;
    Array.prototype.forEach.call($("tabs").querySelectorAll("button"), function (x) {
      x.setAttribute("aria-pressed", String(x === b));
      $("tab-" + x.dataset.tab).classList.toggle("hidden", x !== b);
    });
  });

  // ---------- Hilfen ----------
  function bars(el, rows, max) {
    max = max || Math.max.apply(null, rows.map(function (r) { return r.v || 0; }));
    el.innerHTML = rows.map(function (r) {
      var w = r.v ? Math.max(2, (r.v / max) * 100) : 0;
      return '<div class="brow' + (r.me ? " me" : "") + '"><span class="n" title="' + esc(r.n) + '">' + esc(r.n) + '</span><span class="t"><span style="width:' + w.toFixed(1) + '%"></span></span><span class="val">' + (r.v ? fmt(r.v) + (r.u ? "*" : "") : "–") + "</span></div>";
    }).join("");
  }
  // ungefähres Perzentil aus P10, P25, P50, P75, P90 (linear dazwischen)
  function pctOf(x, v) {
    var P = [[10, v[1]], [25, v[2]], [50, v[0]], [75, v[3]], [90, v[4]]];
    if (x <= P[0][1]) return "unter 10";
    if (x >= P[4][1]) return "über 90";
    for (var i = 0; i < 4; i++) {
      if (x <= P[i + 1][1]) return String(Math.round(P[i][0] + ((x - P[i][1]) / (P[i + 1][1] - P[i][1])) * (P[i + 1][0] - P[i][0])));
    }
  }

  function render() {
    try { localStorage.setItem("lp-lohn", JSON.stringify(state)); } catch (e) {}
    grp.value = state.grp; $("kt").value = state.kt;
    setSeg("age", state.age); setSeg("sex", state.sex); setSeg("per", state.per);
    var r = region(), g = state.grp, a = state.age, s = state.sex;
    var gInfo = GRP[g];
    $("examples").textContent = gInfo && gInfo[2] ? "Typische Berufe in dieser Gruppe: " + gInfo[2] + "." : g === "-1" ? "Tipp: Suche oben nach deinem Beruf, um ihn der richtigen Berufsgruppe zuzuordnen." : "";
    var v = get(r, g, a, s);
    var place = state.kt ? KT[state.kt] + " (Region " + REG[r].replace(/ \(.*/, "") + ")" : "ganze Schweiz";
    $("r-title").textContent = (gInfo ? gInfo[1] : "Alle Berufe") + " · " + place + " · " + AGE[+a] + (s !== "0" ? " · " + SEX[+s] : "");
    if (!v) {
      $("r-median").textContent = "Keine Angabe";
      $("r-year").textContent = "Für diese Kombination hat das BFS zu wenige Daten veröffentlicht. Wähle eine grössere Gruppe, „Alle“ beim Alter oder die ganze Schweiz.";
      $("band").innerHTML = ""; $("r-stats").innerHTML = ""; $("r-flag").textContent = ""; $("r-you").classList.add("hidden");
    } else {
      $("r-median").textContent = chf(v[0]) + " / Monat";
      $("r-year").textContent = "Medianlohn brutto, das sind rund " + chf(v[0] * 12) + " pro Jahr (inkl. 13. Monatslohn).";
      var lo = v[1] * 0.85, hi = v[4] * 1.08, pos = function (x) { return ((Math.min(Math.max(x, lo), hi) - lo) / (hi - lo)) * 100; };
      var mine = parseFloat($("mine").value), pens = parseFloat($("pensum").value) || 100;
      var my = null;
      if (mine > 0 && pens > 0) {
        my = state.per === "y" ? mine / 12 : state.per === "m13" ? (mine * 13) / 12 : mine;
        my = my * (100 / Math.min(Math.max(pens, 10), 100));
      }
      var bh = '<div class="rail"></div><div class="iqr" style="left:' + pos(v[2]) + "%;width:" + (pos(v[3]) - pos(v[2])) + '%"></div><div class="med" style="left:' + pos(v[0]) + '%"></div>';
      bh += '<span class="lbl" style="left:' + pos(v[1]) + '%">' + fmt(v[1]) + '</span><span class="lbl" style="left:' + pos(v[0]) + '%">Median</span><span class="lbl" style="left:' + pos(v[4]) + '%">' + fmt(v[4]) + "</span>";
      if (my) bh += '<div class="you" style="left:' + pos(my) + '%" title="Dein Lohn"></div>';
      $("band").innerHTML = bh;
      if (my) {
        var p = pctOf(my, v), diff = (my / v[0] - 1) * 100;
        $("r-you").innerHTML = "Dein Lohn entspricht <strong>" + chf(my) + "</strong> pro Monat bei 100 % (×12 gerechnet). Das ist <strong>" + (diff >= 0 ? "+" : "") + diff.toFixed(1).replace(".", ",") + " %</strong> gegenüber dem Median. Ungefähr <strong>" + p + " %</strong> der Vergleichsgruppe verdienen weniger als du.";
        $("r-you").classList.remove("hidden");
      } else $("r-you").classList.add("hidden");
      var old = L.m2022[r + "|" + g + "|" + a + "|" + s];
      var st = [
        ["Untere 10 %", "unter " + chf(v[1])],
        ["Mittlere Hälfte", fmt(v[2]) + " – " + fmt(v[3])],
        ["Obere 10 %", "über " + chf(v[4])],
      ];
      if (old) st.push(["Seit 2022", ((v[0] / old - 1) * 100 >= 0 ? "+" : "") + ((v[0] / old - 1) * 100).toFixed(1).replace(".", ",") + " %", "2022: " + chf(old)]);
      $("r-stats").innerHTML = st.map(function (x) { return '<div class="stat"><div class="k">' + x[0] + '</div><div class="v">' + x[1] + "</div>" + (x[2] ? '<div class="d">' + x[2] + "</div>" : "") + "</div>"; }).join("");
      $("r-flag").textContent = v[5] ? "Hinweis: Das BFS weist diesen Wert als statistisch weniger genau aus (kleine Stichprobe)." : "";
    }
    // Vergleiche
    bars($("cmp-region"), L.regions.map(function (x) { var w = get(x[0], g, a, s); return { n: x[1].replace(/ \(.*/, ""), v: w && w[0], u: w && w[5], me: x[0] === r }; }));
    bars($("cmp-age"), [1, 2, 3].map(function (x) { var w = get(r, g, x, s); return { n: AGE[x], v: w && w[0], u: w && w[5], me: String(x) === a }; }));
    bars($("cmp-sex"), [1, 2].map(function (x) { var w = get(r, g, a, x); return { n: SEX[x], v: w && w[0], u: w && w[5], me: String(x) === s }; }));
  }

  // ---------- Alle Berufe ----------
  function renderAll() {
    var r = $("akt").value;
    var rows = L.groups.filter(function (x) { return x[0].slice(1) !== "0"; }).map(function (x) { var w = get(r, x[0], 0, 0); return { n: x[1], v: w && w[0], u: w && w[5], me: x[0] === state.grp }; })
      .filter(function (x) { return x.v; }).sort(function (p, q) { return q.v - p.v; });
    bars($("all-bars"), rows);
  }
  $("akt").addEventListener("change", renderAll);

  // ---------- Branchen ----------
  var bsort = { col: 2, dir: -1 };
  function cell(x) { return x == null ? "–" : x < 0 ? "(" + fmt(-x) + ")" : fmt(x); }
  function renderBranches() {
    var q = norm($("bq").value.trim());
    var rows = L.branches.filter(function (b) { return !q || norm(b[1]).indexOf(q) >= 0; });
    if (bsort.col !== null) rows = rows.slice().sort(function (p, o) {
      var a = p[bsort.col], b = o[bsort.col];
      if (bsort.col === 1) return a.localeCompare(b, "de") * bsort.dir;
      a = a == null ? -1 : Math.abs(a); b = b == null ? -1 : Math.abs(b);
      return (a - b) * bsort.dir;
    });
    $("btable").querySelector("tbody").innerHTML = rows.map(function (b) {
      var sector = /^SEKTOR/.test(b[1]);
      return "<tr" + (sector ? ' class="hl"' : "") + "><td>" + esc(sector ? b[1].charAt(0) + b[1].slice(1).toLowerCase() : b[1]) + ' <span class="sub">(' + esc(b[0]) + ")</span></td>" +
        [2, 3, 4, 5, 6, 7, 8].map(function (i) { return '<td class="num">' + cell(b[i]) + "</td>"; }).join("") + "</tr>";
    }).join("");
  }
  $("bq").addEventListener("input", renderBranches);
  $("btable").querySelector("thead").addEventListener("click", function (e) {
    var th = e.target.closest("th[data-sort]"); if (!th) return;
    var c = +th.dataset.sort; bsort.dir = bsort.col === c ? -bsort.dir : c === 1 ? 1 : -1; bsort.col = c; renderBranches();
  });

  render(); renderAll(); renderBranches();
})();
