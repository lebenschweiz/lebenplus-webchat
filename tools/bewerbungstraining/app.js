/*
 * Lebenplus-Bewerbungstraining: Übersicht und Module zum Ausfüllen.
 * Inhalte: data.js. Eingaben bleiben im Browser (localStorage).
 */
(function () {
  "use strict";

  var DOCS = window.LP_DOCS || [];
  var PHASES = window.LP_PHASES || [];
  var GUIDES = window.LP_GUIDES || {};

  // Links zu den Guides auf lebenplus-community.ch (öffnen in neuem Tab).
  function guideLinks(keys) {
    var list = keys.map(function (k) { return GUIDES[k]; }).filter(Boolean);
    if (!list.length) return null;
    return el("div", { class: "guides" }, list.map(function (g) {
      return el("div", { class: "guide" }, [
        el("div", null, [el("strong", { text: g.title }), el("p", { text: g.text })]),
        el("div", { class: "guide-links" }, [
          el("a", { class: "btn", href: g.url, target: "_blank", rel: "noopener", text: "Online lesen ↗" }),
          g.pdf ? el("a", { class: "btn ghost", href: g.pdf, target: "_blank", rel: "noopener", text: "PDF" }) : null,
        ]),
      ]);
    }));
  }
  var KEY = "lp-bt:";
  var root = document.getElementById("app");

  // ---------- Hilfen ----------
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (attrs[k] == null || attrs[k] === false) continue;
        if (k === "class") n.className = attrs[k];
        else if (k === "text") n.textContent = attrs[k];
        else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
        else n.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
      }
    }
    (children || []).forEach(function (c) {
      if (c == null) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  function slugify(s) {
    return s
      .toLowerCase()
      .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48);
  }
  function load(slug) {
    try {
      return JSON.parse(localStorage.getItem(KEY + slug) || "{}") || {};
    } catch (e) {
      return {};
    }
  }
  function save(slug, data) {
    try {
      localStorage.setItem(KEY + slug, JSON.stringify(data));
    } catch (e) {
      /* Speicher voll oder privat: dann nur bis zum Schliessen */
    }
  }
  function autosize(t) {
    t.style.height = "auto";
    t.style.height = Math.max(t.scrollHeight, 44) + "px";
  }
  function find(slug) {
    for (var i = 0; i < DOCS.length; i++) if (DOCS[i].slug === slug) return DOCS[i];
    return null;
  }

  // ---------- Inhalte einlesen ----------
  function parse(doc) {
    if (doc._parsed) return doc._parsed;
    var sections = [];
    var sec = null, card = null, grid = null;
    var used = {};
    function id(kind, label) {
      var base = (sections.length) + "-" + kind + "-" + slugify(label || kind);
      used[base] = (used[base] || 0) + 1;
      return used[base] > 1 ? base + "-" + used[base] : base;
    }
    function target() {
      if (!sec) {
        sec = { title: "", items: [], cards: [] };
        sections.push(sec);
      }
      return card ? card.items : sec.items;
    }
    doc.body.split("\n").forEach(function (raw) {
      var line = raw.trim();
      if (!line) return;
      var sp = line.indexOf(" ");
      var cmd = sp < 0 ? line : line.slice(0, sp);
      var rest = sp < 0 ? "" : line.slice(sp + 1).trim();
      if (cmd === "#") {
        sec = { title: rest, items: [], cards: [] };
        sections.push(sec);
        card = null;
        return;
      }
      if (cmd === "card") {
        target();
        card = { title: rest, items: [] };
        sec.items.push({ type: "card", card: card });
        return;
      }
      if (cmd === "end") {
        card = null;
        return;
      }
      if (cmd === "cols") {
        if (card) card.cols = +rest || 2;
        else {
          target();
          sec.cols = +rest || 2;
        }
        return;
      }
      if (cmd === "rows") {
        if (!grid) return;
        if (/^\d+$/.test(rest)) grid.rows = +rest;
        else grid.labels = rest.split("|").map(function (x) { return x.trim(); });
        grid = null;
        return;
      }
      var t = target();
      switch (cmd) {
        case "p": t.push({ type: "p", text: rest }); break;
        case "h": t.push({ type: "h", text: rest }); break;
        case "sub": t.push({ type: "sub", text: rest }); break;
        case "note": t.push({ type: "note", text: rest }); break;
        case "li": t.push({ type: "li", text: rest }); break;
        case "quote": {
          var parts = rest.split(" -- ");
          t.push({ type: "quote", text: parts[0], who: parts[1] || "" });
          break;
        }
        case "q": t.push({ type: "q", text: rest, id: id("q", rest) }); break;
        case "s": t.push({ type: "s", text: rest, id: id("s", rest) }); break;
        case "c": t.push({ type: "c", text: rest, id: id("c", rest) }); break;
        case "chips":
          t.push({ type: "chips", options: rest.split("|").map(function (x) { return x.trim(); }), id: id("chips", rest.slice(0, 30)) });
          break;
        case "grid":
          grid = { type: "grid", cols: rest.split("|").map(function (x) { return x.trim(); }), rows: 3, id: id("grid", rest) };
          t.push(grid);
          break;
        case "values": t.push({ type: "values", id: "values" }); break;
        default: t.push({ type: "p", text: line });
      }
    });
    doc._parsed = sections;
    return sections;
  }

  // Zählt Felder und ausgefüllte Felder (für den Fortschritt).
  function progress(doc, data) {
    data = data || load(doc.slug);
    var total = 0, done = 0;
    function walk(items) {
      items.forEach(function (it) {
        if (it.type === "card") return walk(it.card.items);
        if (it.type === "q" || it.type === "s" || it.type === "c") {
          total++;
          if (data[it.id]) done++;
        } else if (it.type === "chips") {
          total++;
          if (data[it.id] && data[it.id].length) done++;
        } else if (it.type === "grid") {
          total++;
          var g = data[it.id];
          if (g && Object.keys(g).some(function (k) { return g[k]; })) done++;
        } else if (it.type === "values") {
          total += 2;
          var v = data.values || {};
          if (v.sel && v.sel.length === 10) done++;
          if (v.pairs && Object.keys(v.pairs).length === 45) done++;
        }
      });
    }
    parse(doc).forEach(function (s) { walk(s.items); });
    return { total: total, done: done, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  // ---------- Übersicht ----------
  function renderIndex() {
    document.title = "Bewerbungstraining · Lebenplus";
    var all = DOCS.map(function (d) { return progress(d); });
    var started = all.filter(function (p) { return p.done > 0; }).length;
    var hero = el("header", { class: "hero" }, [
      el("p", { class: "kicker", text: "Lebenplus Community · Bewerbungstraining" }),
      el("h1", { text: "Bewerbungstraining" }),
      el("p", { class: "lead", text: "Workbooks, Checklisten und Arbeitsblätter für Ihre Stellensuche in der Schweiz, geordnet nach den 5 Phasen. Direkt hier ausfüllen, automatisch speichern und bei Bedarf als PDF drucken." }),
      el("div", { class: "hero-meta" }, [
        el("span", { class: "pill", text: DOCS.length + " Module" }),
        el("span", { class: "pill", text: started ? started + " begonnen" : "Noch nichts begonnen" }),
        el("span", { class: "pill subtle", text: "Ihre Eingaben bleiben auf diesem Gerät" }),
      ]),
    ]);
    var main = el("main", { class: "wrap" }, [hero]);
    var guides = guideLinks(Object.keys(GUIDES));
    if (guides) {
      main.appendChild(el("section", { class: "phase guides-sec" }, [
        el("div", { class: "phase-head" }, [
          el("div", null, [el("h2", { text: "Guides zum Nachlesen" }), el("p", { text: "Kompakt zusammengefasst, was in der Schweiz bei Bewerbung und LinkedIn zählt." })]),
        ]),
        guides,
      ]));
    }
    PHASES.forEach(function (ph) {
      var docs = DOCS.filter(function (d) { return d.phase === ph.id; });
      if (!docs.length) return;
      var grid = el("div", { class: "modules" });
      docs.forEach(function (d) {
        var p = progress(d);
        grid.appendChild(
          el("a", { class: "module", href: "?d=" + encodeURIComponent(d.slug) }, [
            el("div", { class: "module-top" }, [
              el("span", { class: "badge", text: d.kind }),
              p.done ? el("span", { class: "module-pct", text: p.pct + " %" }) : null,
            ]),
            el("h3", { text: d.title }),
            el("p", { text: d.subtitle }),
            el("div", { class: "bar", "aria-hidden": "true" }, [el("span", { style: "width:" + p.pct + "%" })]),
            el("span", { class: "module-cta", text: p.done ? (p.pct === 100 ? "Ansehen" : "Weitermachen →") : "Starten →" }),
          ])
        );
      });
      main.appendChild(
        el("section", { class: "phase", id: "phase-" + ph.id }, [
          el("div", { class: "phase-head" }, [
            el("span", { class: "phase-no", text: String(ph.id) }),
            el("div", null, [el("h2", { text: "Phase " + ph.id + ": " + ph.title }), el("p", { text: ph.lead })]),
          ]),
          grid,
        ])
      );
    });
    main.appendChild(
      el("p", { class: "foot", text: "© Lebenplus. Inhalte für Mitglieder der Lebenplus Community. Ihre Eingaben werden nur in diesem Browser gespeichert, nicht auf unseren Servern." })
    );
    root.replaceChildren(main);
  }

  // ---------- Modul ----------
  function renderDoc(doc) {
    document.title = doc.title + " · Bewerbungstraining · Lebenplus";
    var data = load(doc.slug);
    var bar, barText;
    function changed() {
      save(doc.slug, data);
      var p = progress(doc, data);
      bar.style.width = p.pct + "%";
      barText.textContent = p.done + " von " + p.total + " erledigt";
    }

    function text(t, cls) {
      return el("p", { class: cls, text: t });
    }
    function check(it) {
      var m = it.text.match(/^([^:]{2,48}):\s+(.*)$/);
      var label = el("span", null, m ? [el("strong", { text: m[1] + ": " }), m[2]] : [it.text]);
      var box = el("input", {
        type: "checkbox",
        checked: !!data[it.id],
        onchange: function () {
          if (box.checked) data[it.id] = 1;
          else delete data[it.id];
          changed();
        },
      });
      return el("label", { class: "check" }, [box, el("span", { class: "tick", "aria-hidden": "true" }), label]);
    }
    function field(it, multi) {
      var input;
      if (multi) {
        input = el("textarea", {
          rows: "2",
          placeholder: "Ihre Antwort …",
          oninput: function () {
            autosize(input);
            if (input.value.trim()) data[it.id] = input.value;
            else delete data[it.id];
            changed();
          },
        });
      } else {
        input = el("input", {
          type: "text",
          oninput: function () {
            if (input.value.trim()) data[it.id] = input.value;
            else delete data[it.id];
            changed();
          },
        });
      }
      input.value = data[it.id] || "";
      var fid = "f-" + it.id;
      input.id = fid;
      return el("div", { class: multi ? "field field-q" : "field field-s" }, [el("label", { for: fid, text: it.text }), input]);
    }
    function chips(it) {
      var sel = data[it.id] || [];
      var wrap = el("div", { class: "chips", role: "group" });
      it.options.forEach(function (o) {
        var b = el("button", {
          type: "button",
          class: "chip",
          "aria-pressed": String(sel.indexOf(o) >= 0),
          text: o,
          onclick: function () {
            var cur = data[it.id] || [];
            var i = cur.indexOf(o);
            if (i >= 0) cur.splice(i, 1);
            else cur.push(o);
            if (cur.length) data[it.id] = cur;
            else delete data[it.id];
            b.setAttribute("aria-pressed", String(i < 0));
            changed();
          },
        });
        wrap.appendChild(b);
      });
      return wrap;
    }
    function grid(it) {
      var g = data[it.id] || {};
      var labels = it.labels;
      var n = labels ? labels.length : it.rows;
      var thead = el("tr", null, it.cols.map(function (c) { return el("th", { scope: "col", text: c }); }));
      var tbody = el("tbody");
      for (var r = 0; r < n; r++) {
        var tr = el("tr");
        for (var c = 0; c < it.cols.length; c++) {
          if (labels && c === 0) {
            tr.appendChild(el("th", { scope: "row", text: labels[r] }));
            continue;
          }
          (function (key, col) {
            var t = el("textarea", {
              rows: "1",
              "aria-label": (labels ? labels[r] + ", " : "Zeile " + (r + 1) + ", ") + col,
              oninput: function () {
                autosize(t);
                var cur = data[it.id] || {};
                if (t.value.trim()) cur[key] = t.value;
                else delete cur[key];
                data[it.id] = cur;
                changed();
              },
            });
            t.value = g[key] || "";
            tr.appendChild(el("td", null, [t]));
          })(r + ":" + c, it.cols[c]);
        }
        tbody.appendChild(tr);
      }
      if (it.cols.length === 1 && !labels) {
        // einfache nummerierte Liste
        return el("ol", { class: "numlist" }, Array.prototype.map.call(tbody.querySelectorAll("textarea"), function (t) {
          return el("li", null, [t]);
        }));
      }
      return el("div", { class: "table-wrap" }, [el("table", { class: "fill" }, [el("thead", null, [thead]), tbody])]);
    }

    // Wertehierarchie: 10 Werte wählen, paarweise vergleichen, Rangliste.
    var VALUES = ["Abenteuer", "Achtung", "Anerkennung", "Authentizität", "Autorität", "Begeisterung", "Beziehungen", "Disziplin", "Ehrlichkeit", "Effektivität", "Eigenverantwortung", "Erfolg", "Ethik", "Fairness", "Fleiss", "Flexibilität", "Freiheit", "Freude", "Geduld", "Gelassenheit", "Gerechtigkeit", "Gesundheit", "Harmonie", "Herausforderung", "Hilfsbereitschaft", "Humor", "Integrität", "Kompetenz", "Kreativität", "Kultiviertheit", "Lebensfreude", "Leistung", "Liebe", "Loyalität", "Mut", "Natur", "Neugier", "Offenheit", "Optimismus", "Ordnung", "Pünktlichkeit", "Respekt", "Sicherheit", "Sinnsuche", "Solidarität", "Spass", "Spiritualität", "Spontanität", "Status", "Toleranz", "Unabhängigkeit", "Verantwortung", "Vertrauen", "Vielfalt", "Wissen", "Zufriedenheit"];
    function values() {
      var box = el("div", { class: "values" });
      function v() {
        return data.values || (data.values = { sel: [], pairs: {} });
      }
      function draw() {
        var st = v();
        var sel = st.sel;
        var parts = [];
        // 1. Auswahl
        var list = VALUES.slice();
        sel.forEach(function (s) { if (list.indexOf(s) < 0) list.push(s); });
        var chipsBox = el("div", { class: "chips" });
        list.forEach(function (w) {
          var on = sel.indexOf(w) >= 0;
          chipsBox.appendChild(
            el("button", {
              type: "button",
              class: "chip",
              "aria-pressed": String(on),
              disabled: !on && sel.length >= 10,
              text: w,
              onclick: function () {
                var i = sel.indexOf(w);
                if (i >= 0) sel.splice(i, 1);
                else if (sel.length < 10) sel.push(w);
                st.pairs = {}; // Auswahl geändert: Vergleich neu
                changed();
                draw();
              },
            })
          );
        });
        var own = el("input", { type: "text", placeholder: "Eigenen Wert ergänzen", "aria-label": "Eigenen Wert ergänzen" });
        var add = el("button", {
          type: "button",
          class: "btn small",
          text: "Hinzufügen",
          onclick: function () {
            var w = own.value.trim();
            if (!w || sel.indexOf(w) >= 0 || sel.length >= 10) return;
            sel.push(w);
            st.pairs = {};
            changed();
            draw();
          },
        });
        parts.push(
          el("div", { class: "card" }, [
            el("h3", { text: "Schritt 2: 10 Werte wählen" }),
            el("p", { class: "sub", text: "Ausgewählt: " + sel.length + " von 10" }),
            chipsBox,
            el("div", { class: "inline-add" }, [own, add]),
          ])
        );
        // 2. Paarvergleich
        if (sel.length === 10) {
          var pairs = st.pairs;
          var n = Object.keys(pairs).length;
          var listP = el("div", { class: "pairs" });
          for (var i = 0; i < 10; i++) {
            for (var j = i + 1; j < 10; j++) {
              (function (a, b) {
                var key = a + "-" + b;
                var win = pairs[key];
                function pick(x) {
                  pairs[key] = x;
                  changed();
                  draw();
                }
                listP.appendChild(
                  el("div", { class: "pair" }, [
                    el("button", { type: "button", class: "chip", "aria-pressed": String(win === a), text: sel[a], onclick: function () { pick(a); } }),
                    el("span", { class: "vs", text: "oder" }),
                    el("button", { type: "button", class: "chip", "aria-pressed": String(win === b), text: sel[b], onclick: function () { pick(b); } }),
                  ])
                );
              })(i, j);
            }
          }
          parts.push(
            el("div", { class: "card" }, [
              el("h3", { text: "Schritt 3: Paarvergleich" }),
              el("p", { class: "sub", text: "Was ist Ihnen wichtiger? " + n + " von 45 Vergleichen erledigt." }),
              listP,
            ])
          );
          // 3. Rangliste
          var score = sel.map(function () { return 0; });
          Object.keys(pairs).forEach(function (k) { score[pairs[k]]++; });
          var order = sel.map(function (w, i) { return i; }).sort(function (a, b) {
            if (score[b] !== score[a]) return score[b] - score[a];
            // Gleichstand: der direkte Vergleich entscheidet
            var k = Math.min(a, b) + "-" + Math.max(a, b);
            return pairs[k] === a ? -1 : pairs[k] === b ? 1 : a - b;
          });
          parts.push(
            el("div", { class: "card" }, [
              el("h3", { text: "Meine persönliche Hierarchie" }),
              el("p", { class: "sub", text: n === 45 ? "Fertig. So sieht Ihre Rangliste aus:" : "Zwischenstand, wird mit jedem Vergleich genauer:" }),
              el("ol", { class: "rank" }, order.map(function (i) {
                return el("li", null, [el("span", { text: sel[i] }), el("span", { class: "pts", text: score[i] + " Punkte" })]);
              })),
            ])
          );
        }
        box.replaceChildren.apply(box, parts);
      }
      draw();
      return box;
    }

    function items(list, container) {
      var ul = null;
      list.forEach(function (it) {
        if (it.type !== "li") ul = null;
        switch (it.type) {
          case "p": container.appendChild(text(it.text)); break;
          case "h": container.appendChild(el("h4", { text: it.text })); break;
          case "sub": container.appendChild(text(it.text, "sub")); break;
          case "note": container.appendChild(el("div", { class: "note", role: "note" }, [it.text])); break;
          case "quote":
            container.appendChild(el("blockquote", null, [el("p", { text: "«" + it.text + "»" }), it.who ? el("cite", { text: it.who }) : null]));
            break;
          case "li":
            if (!ul) {
              ul = el("ul", { class: "list" });
              container.appendChild(ul);
            }
            ul.appendChild(el("li", { text: it.text }));
            break;
          case "q": container.appendChild(field(it, true)); break;
          case "s": container.appendChild(field(it, false)); break;
          case "c": container.appendChild(check(it)); break;
          case "chips": container.appendChild(chips(it)); break;
          case "grid": container.appendChild(grid(it)); break;
          case "values": container.appendChild(values()); break;
          case "card": {
            var c = el("div", { class: "card" + (it.card.cols ? " card-cols" : "") }, [el("h3", { text: it.card.title })]);
            items(it.card.items, c);
            container.appendChild(c);
            break;
          }
        }
      });
    }

    var ph = PHASES.filter(function (p) { return p.id === doc.phase; })[0];
    var idx = DOCS.indexOf(doc);
    var prev = DOCS[idx - 1], next = DOCS[idx + 1];
    bar = el("span");
    barText = el("span", { class: "progress-text" });

    var head = el("header", { class: "doc-head" }, [
      el("a", { class: "back", href: "./" + (ph ? "#phase-" + ph.id : ""), text: "← Alle Module" }),
      el("p", { class: "kicker" }, [doc.kind + " · Phase " + doc.phase + (ph ? ": " + ph.title : "")]),
      el("h1", { text: doc.title }),
      el("p", { class: "subtitle", text: doc.subtitle }),
      el("p", { class: "lead", text: doc.lead }),
      el("div", { class: "toolbar" }, [
        el("div", { class: "progress" }, [el("div", { class: "bar" }, [bar]), barText]),
        el("div", { class: "actions" }, [
          el("button", { type: "button", class: "btn", text: "Drucken / PDF", onclick: function () { window.print(); } }),
          el("button", {
            type: "button",
            class: "btn ghost",
            text: "Eingaben löschen",
            onclick: function () {
              if (!window.confirm("Alle Eingaben in diesem Modul löschen? Das lässt sich nicht rückgängig machen.")) return;
              try { localStorage.removeItem(KEY + doc.slug); } catch (e) { /* egal */ }
              renderDoc(doc);
            },
          }),
        ]),
      ]),
      el("p", { class: "save-hint", text: "Wird automatisch auf diesem Gerät gespeichert." }),
    ]);
    var docGuides = doc.guides ? guideLinks(doc.guides) : null;
    if (docGuides) head.appendChild(el("div", { class: "doc-guides" }, [el("p", { class: "kicker", text: "Passend dazu" }), docGuides]));

    var main = el("main", { class: "wrap doc" }, [head]);
    var no = 0;
    parse(doc).forEach(function (s) {
      var secEl = el("section", { class: "doc-sec" + (s.cols ? " sec-cols" : "") });
      if (s.title) {
        no++;
        secEl.appendChild(el("h2", null, [el("span", { class: "sec-no", text: String(no) }), s.title]));
      }
      var body = el("div", { class: "sec-body" });
      items(s.items, body);
      secEl.appendChild(body);
      main.appendChild(secEl);
    });
    main.appendChild(
      el("nav", { class: "pager", "aria-label": "Weitere Module" }, [
        prev ? el("a", { href: "?d=" + prev.slug }, [el("small", { text: "Zurück" }), prev.title]) : el("span"),
        next ? el("a", { href: "?d=" + next.slug, class: "next" }, [el("small", { text: "Weiter" }), next.title]) : el("span"),
      ])
    );
    main.appendChild(el("p", { class: "foot", text: "© Lebenplus · Bewerbungstraining für Mitglieder der Lebenplus Community" }));
    root.replaceChildren(main);
    Array.prototype.forEach.call(root.querySelectorAll("textarea"), autosize);
    changed();
    window.scrollTo(0, 0);
  }

  // Beim Drucken alle Textfelder auf volle Höhe bringen.
  window.addEventListener("beforeprint", function () {
    Array.prototype.forEach.call(document.querySelectorAll("textarea"), autosize);
  });

  function route() {
    var m = location.search.match(/[?&]d=([^&]+)/);
    var doc = m && find(decodeURIComponent(m[1]));
    if (doc) renderDoc(doc);
    else renderIndex();
  }
  route();
})();
