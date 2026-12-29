/*
 * Lebenplus-Design für die Tools unter /tools/…
 *
 * Die Tools sind eigenständige HTML-Seiten mit eigenen Farben (meist
 * Tailwind, hell). Dieses Skript übernimmt die Darstellung, die in der App
 * gewählt ist (localStorage lp-style / lp-theme, gleiche Herkunft), und
 * färbt die Seite passend um:
 *   - Community: Gold statt Blau, Schriften Inter und Bricolage Grotesque,
 *     Hell = Creme, Dunkel = warmes Schwarz.
 *   - Klassisch: Hell = Originalfarben, Dunkel = dunkles Blau-Grau.
 * Es liest dafür die berechneten Farben jedes Elements und setzt passende
 * Werte inline. Ausserdem baut es unten links die Leiste mit
 * „Zurück zum Chat“ und der Darstellungs-Auswahl.
 */
(function () {
  "use strict";
  if (window.__lpToolTheme) return;
  window.__lpToolTheme = true;

  var d = document.documentElement;
  var DEFAULT_STYLE = "community";
  var DEFAULT_THEME = { community: "dark", klassisch: "auto" };

  function read(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }
  var style = read("lp-style");
  if (style !== "community" && style !== "klassisch") style = DEFAULT_STYLE;
  var choice = read("lp-theme");
  if (choice !== "light" && choice !== "dark" && choice !== "auto") choice = DEFAULT_THEME[style];
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var theme = choice === "auto" ? (mq && mq.matches ? "dark" : "light") : choice;

  var community = style === "community";
  var dark = theme === "dark";
  // Seiten mit <html data-lp-native> bringen ihr Lebenplus-Design selbst mit
  // (CSS über data-lp-style/data-lp-theme): dann nur Leiste und Logo, kein Umfärben.
  var native = d.hasAttribute("data-lp-native");
  var active = !native && (community || dark); // Klassisch + Hell = Original
  d.setAttribute("data-lp-style", style);
  d.setAttribute("data-lp-theme", theme);

  var P = community
    ? dark
      ? {
          bg: "#0c0b09", surface: "#1b1813", surface2: "#232019", track: "#2e2a22", section: "#15130f",
          text: "#f6efe0", text2: "#ddd3bf", muted: "#b5ab97", faint: "#8a8170",
          border: "rgba(236, 214, 160, 0.14)", borderBrand: "rgba(203, 166, 92, 0.45)",
          gold: "#cba65c", goldText: "#dcbc72", soft: "rgba(203, 166, 92, 0.14)", onGold: "#1a1305",
          stops: ["#a97c34", "#cba65c", "#f0dca0"],
        }
      : {
          bg: "#f7efdf", surface: "#fffaf0", surface2: "#f1e6cf", track: "#e4d5b5", section: "#0c0b09",
          text: "#1a160f", text2: "#3a3326", muted: "#5f5646", faint: "#8a806e",
          border: "rgba(138, 99, 38, 0.2)", borderBrand: "rgba(169, 124, 52, 0.55)",
          gold: "#b88d43", goldText: "#8a6326", soft: "rgba(203, 166, 92, 0.18)", onGold: "#1a1305",
          stops: ["#a97c34", "#cba65c", "#f0dca0"],
        }
    : {
        bg: "#070b14", surface: "#0f1626", surface2: "#162036", track: "#24304a", section: "#0b1220",
        text: "#e7ecf5", text2: "#cdd5e3", muted: "#9aa6bb", faint: "#76829a",
        border: "rgba(148, 163, 184, 0.2)", borderBrand: null,
        gold: null, goldText: null, soft: null, onGold: null, stops: null,
      };

  // ---------- Grundgerüst, das sofort gilt (gegen Aufblitzen) ----------
  var css = [
    "@font-face{font-family:'LP Inter';font-style:normal;font-weight:100 900;font-display:swap;src:url(/lp/fonts/inter-latin.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}",
    "@font-face{font-family:'LP Inter';font-style:normal;font-weight:100 900;font-display:swap;src:url(/lp/fonts/inter-latin-ext.woff2) format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF}",
    "@font-face{font-family:'LP Bricolage';font-style:normal;font-weight:200 800;font-display:swap;src:url(/lp/fonts/bricolage-latin.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}",
    "@font-face{font-family:'LP Bricolage';font-style:normal;font-weight:200 800;font-display:swap;src:url(/lp/fonts/bricolage-latin-ext.woff2) format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF}",
    // Leiste unten links
    "#lp-bar{position:fixed;left:12px;bottom:12px;z-index:2147483647;display:flex;gap:6px;align-items:center;font:600 14px/1.2 'LP Inter',system-ui,sans-serif}",
    "#lp-bar a,#lp-bar button{all:unset;box-sizing:border-box;cursor:pointer;height:36px;display:inline-flex;align-items:center;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.25)}",
    "#lp-bar a{padding:0 14px}",
    "#lp-bar .lp-ic{width:36px;justify-content:center}",
    "#lp-bar a:focus-visible,#lp-bar button:focus-visible{outline:2px solid #cba65c;outline-offset:2px}",
    "#lp-menu{position:fixed;left:12px;bottom:56px;z-index:2147483647;width:236px;padding:10px;border-radius:16px;font:500 13px/1.2 'LP Inter',system-ui,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.35)}",
    "#lp-menu[hidden]{display:none}",
    "#lp-menu p{all:unset;display:block;margin:4px 4px 6px;font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;opacity:.65}",
    "#lp-menu .lp-seg{display:flex;gap:2px;padding:3px;border-radius:10px;margin-bottom:8px}",
    "#lp-menu .lp-seg button{all:unset;flex:1;text-align:center;padding:7px 4px;border-radius:8px;cursor:pointer}",
    "#lp-menu .lp-seg button:focus-visible{outline:2px solid #cba65c}",
  ];
  // Logo-Leiste oben, wie die Navigation auf lebenplus-community.ch
  var BAND = 52;
  var bandLook = {
    bg: community ? (dark ? "#0c0b09" : "#f7efdf") : dark ? "#070b14" : "#ffffff",
    line: community ? (dark ? "rgba(236,214,160,.14)" : "rgba(138,99,38,.18)") : dark ? "rgba(148,163,184,.2)" : "#e2e8f0",
  };
  css.push(
    "#lp-brand{position:absolute;left:0;right:0;height:" + BAND + "px;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:" + bandLook.bg + ";border-bottom:1px solid " + bandLook.line + ";box-sizing:border-box}",
    "#lp-brand a{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:12px;padding:6px 10px;border-radius:12px}",
    "#lp-brand a:focus-visible{outline:2px solid #cba65c;outline-offset:2px}",
    "#lp-brand .lp-mark{width:30px;height:30px;border-radius:9px;display:block}",
    "#lp-brand .lp-word{height:15px;width:auto;display:block}",
    !dark ? "#lp-brand .lp-word{filter:brightness(.72) saturate(1.3)}" : "",
    "html body{margin-top:" + BAND + "px!important}"
  );
  var barLook = community
    ? {
        back: "background:linear-gradient(135deg,#f0dca0,#cba65c 48%,#a97c34);color:#1a1305",
        ic: dark ? "background:#1b1813;color:#f0dca0;border:1px solid rgba(236,214,160,.26)" : "background:#fffaf0;color:#8a6326;border:1px solid rgba(138,99,38,.3)",
        menu: dark ? "background:#1b1813;color:#f6efe0;border:1px solid rgba(236,214,160,.18)" : "background:#fffaf0;color:#1a160f;border:1px solid rgba(138,99,38,.22)",
        seg: dark ? "background:#0c0b09" : "background:#f1e6cf",
        on: dark ? "background:#2c271e;color:#f0dca0" : "background:#fff;color:#8a6326;box-shadow:0 1px 2px rgba(0,0,0,.12)",
      }
    : {
        back: "background:#2563eb;color:#fff",
        ic: dark ? "background:#0f1626;color:#cdd5e3;border:1px solid rgba(148,163,184,.3)" : "background:#fff;color:#334155;border:1px solid #cbd5e1",
        menu: dark ? "background:#0f1626;color:#e7ecf5;border:1px solid rgba(148,163,184,.25)" : "background:#fff;color:#0f172a;border:1px solid #e2e8f0",
        seg: dark ? "background:#070b14" : "background:#f1f5f9",
        on: dark ? "background:#1e2a44;color:#fff" : "background:#fff;color:#1d4ed8;box-shadow:0 1px 2px rgba(0,0,0,.12)",
      };
  css.push("#lp-bar a{" + barLook.back + "}", "#lp-bar .lp-ic{" + barLook.ic + "}", "#lp-menu{" + barLook.menu + "}");
  css.push("#lp-menu .lp-seg{" + barLook.seg + "}", "#lp-menu .lp-seg button[aria-pressed=true]{" + barLook.on + "}");

  if (active) {
    css.push(
      "html{background:" + P.bg + "!important;" + (dark ? "color-scheme:dark" : "color-scheme:light") + "}",
      "html.lp-pending body{visibility:hidden!important}",
      "html.lp-computing *,html.lp-computing *::before,html.lp-computing *::after{transition:none!important}",
      "::placeholder{color:" + P.faint + "!important;opacity:1!important}",
      "[data-lp-gold]:hover{filter:brightness(1.06)}",
      "::selection{background:" + (community ? "rgba(203,166,92,.35)" : "rgba(96,165,250,.35)") + "}"
    );
  }
  if (community) {
    var notIcon = ":not(i):not([class*='fa-']):not([class*='icon']):not([class*='material']):not(code):not(pre):not(kbd)";
    css.push(
      "body,body *" + notIcon + "{font-family:'LP Inter',ui-sans-serif,system-ui,sans-serif!important}",
      "input,progress,meter{accent-color:" + P.gold + "}",
      "input[type=range]::-webkit-slider-thumb{background:" + P.gold + "!important;border-color:" + P.gold + "!important}",
      "input[type=range]::-moz-range-thumb{background:" + P.gold + "!important;border-color:" + P.gold + "!important}",
      "h1" + notIcon + ",h2" + notIcon + ",h3" + notIcon + "{font-family:'LP Bricolage','LP Inter',ui-sans-serif,system-ui,sans-serif!important;letter-spacing:-.01em}"
    );
  }
  var sheet = document.createElement("style");
  sheet.id = "lp-tool-theme";
  sheet.textContent = css.join("\n");
  (document.head || d).appendChild(sheet);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    (document.head || d).appendChild(meta);
  }
  if (active) meta.setAttribute("content", P.bg);
  if (active) {
    d.classList.add("lp-pending");
    // Falls etwas schiefgeht: Seite nie unsichtbar lassen.
    setTimeout(function () { d.classList.remove("lp-pending"); }, 1500);
  }

  // ---------- Farben lesen und umrechnen ----------
  var cache = Object.create(null);
  var probe = null;
  function parse(str) {
    if (!str || str === "none" || str === "transparent") return null;
    if (cache[str] !== undefined) return cache[str];
    var m = str.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/);
    var c = null;
    if (m) {
      var a = m[4] === undefined ? 1 : m[4].indexOf("%") > 0 ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
      c = { r: +m[1], g: +m[2], b: +m[3], a: a };
    } else if (/^(oklch|oklab|lab|lch|color|hsl|hwb|#)/.test(str)) {
      try {
        if (!probe) {
          var cv = document.createElement("canvas");
          cv.width = cv.height = 1;
          probe = cv.getContext("2d", { willReadFrequently: true });
        }
        probe.clearRect(0, 0, 1, 1);
        probe.fillStyle = "#000";
        probe.fillStyle = str;
        probe.fillRect(0, 0, 1, 1);
        var px = probe.getImageData(0, 0, 1, 1).data;
        c = { r: px[0], g: px[1], b: px[2], a: px[3] / 255 };
      } catch (e) {
        c = null;
      }
    }
    cache[str] = c;
    return c;
  }
  function info(c) {
    var r = c.r / 255, g = c.g / 255, b = c.b / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var l = (max + min) / 2, ch = max - min, h = 0;
    if (ch) {
      if (max === r) h = ((g - b) / ch) % 6;
      else if (max === g) h = (b - r) / ch + 2;
      else h = (r - g) / ch + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    var s = ch ? ch / (1 - Math.abs(2 * l - 1)) : 0;
    return { h: h, s: s, l: l, c: ch, a: c.a };
  }
  // Blau, Himmelblau, Indigo, Violett: die bisherigen Markenfarben der Tools.
  function brand(i) {
    return community && i.c >= 0.12 && i.h >= 185 && i.h <= 290;
  }
  function hsl(h, s, l, a) {
    return "hsla(" + Math.round(h) + ", " + Math.round(s * 100) + "%, " + Math.round(l * 100) + "%, " + (a === undefined ? 1 : +a.toFixed(3)) + ")";
  }
  function withAlpha(color, a) {
    if (a >= 0.999) return color;
    var c = parse(color);
    if (!c) return color;
    return "rgba(" + c.r + ", " + c.g + ", " + c.b + ", " + +(c.a * a).toFixed(3) + ")";
  }

  // Hintergrund: gibt [Farbe, Art] zurück oder null (unverändert lassen).
  function mapBg(c) {
    var i = info(c);
    if (i.a < 0.01) return null;
    var neutral = i.c < 0.12;
    if (neutral && i.a < 0.4) return null; // Glas-Effekte (bg-white/10, bg-black/5)
    if (neutral) {
      if (i.l >= 0.9) {
        var v = i.l >= 0.995 ? P.surface : i.l >= 0.955 ? P.bg : P.surface2;
        return [withAlpha(v, i.a), "surface"];
      }
      if (i.l >= 0.6) return [withAlpha(P.track, i.a), "surface"];
      if (i.l < 0.25) return dark || community ? [withAlpha(P.section, i.a), "section"] : null;
      return null;
    }
    if (i.l >= 0.86) {
      // helle Tönung (bg-blue-50 …)
      if (brand(i)) return [P.soft, "surface"];
      if (dark) return [hsl(i.h, Math.min(i.s, 0.45), community ? 0.13 : 0.15, i.a), "surface"];
      return null;
    }
    if (brand(i)) {
      if (i.l < 0.3) return [withAlpha(P.section, i.a), "section"];
      return [withAlpha(P.gold, i.a), "gold"];
    }
    if (dark && i.l < 0.25) return [withAlpha(P.section, i.a), "section"];
    return null;
  }

  function mapText(c, under) {
    var i = info(c);
    if (i.a < 0.01) return null;
    if (under === "gold") return i.l > 0.6 ? P.onGold : null;
    var neutral = i.c < 0.15;
    if (neutral) {
      if (dark) {
        if (under === "section" || under === "keep") return null;
        if (i.l < 0.3) return withAlpha(P.text, i.a);
        if (i.l < 0.42) return withAlpha(P.text2, i.a);
        if (i.l < 0.55) return withAlpha(P.muted, i.a);
        if (i.l < 0.8) return withAlpha(P.faint, i.a);
        return null;
      }
      // Community hell: warme statt kalte Grautöne
      if (under === "section") return null;
      if (i.l < 0.3) return withAlpha(P.text, i.a);
      if (i.l < 0.45) return withAlpha(P.text2, i.a);
      if (i.l < 0.62) return withAlpha(P.muted, i.a);
      if (i.l < 0.8) return withAlpha(P.faint, i.a);
      return null;
    }
    if (brand(i)) {
      if (under === "section") return i.l > 0.6 ? "#f0dca0" : P.gold;
      return i.l > 0.82 && !dark ? "#f0dca0" : withAlpha(P.goldText, i.a);
    }
    if (dark && under !== "section" && under !== "keep" && i.l < 0.62) return hsl(i.h, Math.min(i.s, 0.85), 0.7, i.a);
    return null;
  }

  function mapBorder(c) {
    var i = info(c);
    if (i.a < 0.01) return null;
    if (i.c < 0.12) {
      if (i.l >= 0.6) return P.border;
      return null;
    }
    if (brand(i)) return P.borderBrand;
    if (dark && i.l >= 0.75) return hsl(i.h, Math.min(i.s, 0.5), 0.3, 0.6);
    return null;
  }

  var COLOR_RE = /rgba?\([^)]*\)|oklch\([^)]*\)|oklab\([^)]*\)/g;
  function mapGradient(str, el) {
    var gold = false, changed = false;
    var out = str.replace(COLOR_RE, function (tok) {
      var c = parse(tok);
      if (!c) return tok;
      var i = info(c);
      if (brand(i)) {
        gold = true;
        changed = true;
        var s = i.l < 0.4 ? P.stops[0] : i.l < 0.7 ? P.stops[1] : P.stops[2];
        return withAlpha(s, i.a);
      }
      var m = mapBg(c);
      if (m) {
        changed = true;
        return m[0];
      }
      return tok;
    });
    if (!changed) return null;
    if (gold && el) el.setAttribute("data-lp-gold", "");
    return [out, gold];
  }

  // Ein Verlauf zählt nur als Fläche (Text darauf bleibt), wenn er deckend ist.
  function solidGradient(str) {
    var toks = str.match(COLOR_RE) || [];
    if (!toks.length) return false;
    for (var i = 0; i < toks.length; i++) {
      var c = parse(toks[i]);
      if (!c || c.a < 0.6) return false;
    }
    return true;
  }

  function mapShadow(str) {
    var changed = false;
    var out = str.replace(COLOR_RE, function (tok) {
      var c = parse(tok);
      if (!c) return tok;
      var i = info(c);
      if (i.a >= 0.5 && i.c < 0.12 && i.l >= 0.8) {
        changed = true;
        return P.border;
      }
      if (i.a >= 0.3 && brand(i)) {
        changed = true;
        return P.borderBrand;
      }
      return tok;
    });
    return changed ? out : null;
  }

  // ---------- Anwenden ----------
  var store = new WeakMap(); // Element -> { props: {name: [oldValue, oldPriority]}, kind }
  var SIDES = ["top", "right", "bottom", "left"];

  function set(el, rec, prop, value) {
    if (!(prop in rec.props)) rec.props[prop] = [el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)];
    el.style.setProperty(prop, value, "important");
  }
  function restore(el) {
    var rec = store.get(el);
    if (!rec) return;
    for (var p in rec.props) {
      var o = rec.props[p];
      if (o[0]) el.style.setProperty(p, o[0], o[1]);
      else el.style.removeProperty(p);
    }
    if (el.hasAttribute && el.hasAttribute("data-lp-gold")) el.removeAttribute("data-lp-gold");
    store.delete(el);
  }
  function skip(el) {
    return el.id === "lp-bar" || el.id === "lp-menu" || el.id === "lp-brand" || el.tagName === "IMG" || el.tagName === "VIDEO" || el.tagName === "CANVAS" || el.tagName === "IFRAME";
  }

  function paint(el, under, parentColor, parentFill, parentStroke) {
    var cs = getComputedStyle(el);
    var rec = { props: {}, kind: under };
    var svg = el instanceof SVGElement;

    if (!svg) {
      var bg = parse(cs.backgroundColor);
      if (bg) {
        var mb = mapBg(bg);
        if (mb) {
          set(el, rec, "background-color", mb[0]);
          if (bg.a >= 0.5) rec.kind = mb[1];
          if (mb[1] === "gold") el.setAttribute("data-lp-gold", "");
        } else if (bg.a >= 0.5) {
          rec.kind = "keep"; // farbige Fläche, Text darauf bleibt
        }
      }
      var bi = cs.backgroundImage;
      if (bi && bi !== "none" && bi.indexOf("gradient") >= 0) {
        var solid = solidGradient(bi);
        var mg = mapGradient(bi, solid ? el : null);
        if (mg) {
          set(el, rec, "background-image", mg[0]);
          if (mg[1] && solid && cs.webkitBackgroundClip !== "text" && cs.backgroundClip !== "text") rec.kind = "gold";
        } else if (cs.backgroundClip !== "text" && cs.webkitBackgroundClip !== "text" && solid) {
          rec.kind = "keep";
        }
      }
      for (var k = 0; k < 4; k++) {
        var side = SIDES[k];
        if (parseFloat(cs["border-" + side + "-width"] || cs.getPropertyValue("border-" + side + "-width")) > 0) {
          var bc = parse(cs.getPropertyValue("border-" + side + "-color"));
          var mbc = bc && mapBorder(bc);
          if (mbc) set(el, rec, "border-" + side + "-color", mbc);
        }
      }
      var sh = cs.boxShadow;
      if (sh && sh !== "none") {
        var ms = mapShadow(sh);
        if (ms) set(el, rec, "box-shadow", ms);
      }
      if (parseFloat(cs.outlineWidth) > 0 && cs.outlineStyle !== "none") {
        var oc = parse(cs.outlineColor);
        var mo = oc && mapBorder(oc);
        if (mo) set(el, rec, "outline-color", mo);
      }
    }

    // Text: nur setzen, wenn nicht einfach vom Elternelement geerbt.
    var col = cs.color;
    if (col !== parentColor || rec.kind !== under) {
      var tc = parse(col);
      var mt = tc && mapText(tc, rec.kind);
      if (mt) set(el, rec, "color", mt);
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        var cc = parse(cs.caretColor);
        if (cc && mapText(cc, rec.kind)) set(el, rec, "caret-color", mapText(cc, rec.kind));
      }
    }
    if (svg) {
      var f = cs.fill, s = cs.stroke;
      if (f !== parentFill && f && f.indexOf("url(") < 0) {
        var fc = parse(f);
        if (fc) {
          var fi = info(fc);
          var mf = fi.l >= 0.9 && fi.c < 0.12 ? (mapBg(fc) || [null])[0] : mapText(fc, rec.kind) || (brand(fi) ? P.gold : null);
          if (mf) set(el, rec, "fill", mf);
        }
      }
      if (s !== parentStroke && s && s !== "none" && s.indexOf("url(") < 0) {
        var sc = parse(s);
        if (sc) {
          var si = info(sc);
          var mst = si.l >= 0.8 && si.c < 0.12 ? P.border : mapText(sc, rec.kind) || (brand(si) ? P.gold : null);
          if (mst) set(el, rec, "stroke", mst);
        }
      }
    }
    store.set(el, rec);
    return rec.kind;
  }

  function walk(el, under, parentColor, parentFill, parentStroke) {
    if (el.nodeType !== 1 || skip(el)) return;
    var tag = el.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "LINK" || tag === "META" || tag === "NOSCRIPT" || tag === "TEMPLATE") return;
    var kind = paint(el, under, parentColor, parentFill, parentStroke);
    var cs = getComputedStyle(el);
    var color = cs.color, fill = cs.fill, stroke = cs.stroke;
    for (var c = el.firstElementChild; c; c = c.nextElementSibling) walk(c, kind, color, fill, stroke);
  }
  function restoreTree(el) {
    if (el.nodeType !== 1) return;
    restore(el);
    var all = el.getElementsByTagName("*");
    for (var i = 0; i < all.length; i++) restore(all[i]);
  }
  function context(el) {
    var p = el.parentElement;
    var under = "surface";
    for (var a = p; a; a = a.parentElement) {
      var r = store.get(a);
      if (r) {
        under = r.kind;
        break;
      }
    }
    var pc = p ? getComputedStyle(p) : null;
    return [under, pc ? pc.color : "", pc ? pc.fill : "", pc ? pc.stroke : ""];
  }

  var observer = null;
  function guard(fn) {
    if (observer) observer.disconnect();
    d.classList.add("lp-computing");
    try {
      fn();
    } catch (e) {
      if (window.console) console.warn("lp-tool-theme", e);
    }
    d.classList.remove("lp-computing");
    if (observer) {
      observer.takeRecords();
      observe();
    }
  }
  function repaint(roots) {
    guard(function () {
      for (var i = 0; i < roots.length; i++) {
        var r = roots[i];
        if (!r.isConnected) continue;
        restoreTree(r);
      }
      for (var j = 0; j < roots.length; j++) {
        var el = roots[j];
        if (!el.isConnected) continue;
        var ctx = context(el);
        walk(el, ctx[0], ctx[1], ctx[2], ctx[3]);
      }
      charts();
    });
  }
  function full() {
    if (document.body) repaint([document.body]);
    d.classList.remove("lp-pending");
  }

  // ---------- Diagramme (Chart.js) ----------
  var seenCharts = typeof WeakSet === "function" ? new WeakSet() : null;
  function chartColor(v) {
    if (typeof v !== "string") return v;
    var c = parse(v);
    if (!c) return v;
    var i = info(c);
    if (brand(i)) return withAlpha(i.l > 0.75 ? P.stops[2] : i.l < 0.4 ? P.stops[0] : P.gold, i.a);
    return v;
  }
  function charts() {
    var Chart = window.Chart;
    if (!Chart || !Chart.instances || !seenCharts) return;
    var inst = Chart.instances;
    Object.keys(inst).forEach(function (k) {
      var ch = inst[k];
      if (!ch || seenCharts.has(ch)) return;
      seenCharts.add(ch);
      try {
        var o = ch.options || {};
        if (dark || community) {
          var grid = dark ? (community ? "rgba(236,214,160,.10)" : "rgba(148,163,184,.15)") : "rgba(138,99,38,.12)";
          Object.keys(o.scales || {}).forEach(function (s) {
            var sc = o.scales[s];
            if (sc.ticks) sc.ticks.color = P.muted;
            if (sc.grid) sc.grid.color = grid;
            if (sc.title) sc.title.color = P.muted;
          });
          if (o.plugins && o.plugins.legend && o.plugins.legend.labels) o.plugins.legend.labels.color = P.text2;
          if (o.plugins && o.plugins.title) o.plugins.title.color = P.text;
        }
        if (community && ch.data && ch.data.datasets) {
          ch.data.datasets.forEach(function (ds) {
            ["backgroundColor", "borderColor", "pointBackgroundColor", "hoverBackgroundColor"].forEach(function (p) {
              if (Array.isArray(ds[p])) ds[p] = ds[p].map(chartColor);
              else if (typeof ds[p] === "string") ds[p] = chartColor(ds[p]);
            });
          });
        }
        if (dark && ch.data && ch.data.datasets) {
          ch.data.datasets.forEach(function (ds) {
            // Ränder zwischen Torten-Stücken: weiss -> Hintergrund
            if (ds.borderColor === "#fff" || ds.borderColor === "#ffffff" || ds.borderColor === "white") ds.borderColor = P.surface;
          });
        }
        ch.update("none");
      } catch (e) {
        /* Diagramm bleibt wie es ist */
      }
    });
  }
  if (active) {
    // Standardfarben für Diagramme, die später entstehen
    var setChartDefaults = function () {
      var Chart = window.Chart;
      if (!Chart || !Chart.defaults || Chart.__lpDefaults) return;
      Chart.__lpDefaults = true;
      if (dark) {
        Chart.defaults.color = P.muted;
        Chart.defaults.borderColor = community ? "rgba(236,214,160,.10)" : "rgba(148,163,184,.15)";
      }
    };
    document.addEventListener("readystatechange", setChartDefaults);
  }

  // ---------- Änderungen der Seite verfolgen ----------
  var queue = [], fullPending = false, scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      if (fullPending) {
        fullPending = false;
        queue = [];
        full();
        return;
      }
      var roots = queue.filter(function (el, i) {
        if (queue.indexOf(el) !== i) return false;
        for (var a = el.parentElement; a; a = a.parentElement) if (queue.indexOf(a) >= 0) return false;
        return true;
      });
      queue = [];
      if (roots.length) repaint(roots);
    });
  }
  function onMutations(list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      var t = m.target;
      if (t.closest && (t.closest("#lp-bar") || t.closest("#lp-menu") || t.closest("#lp-brand"))) continue;
      if (t === document.head || (t.parentNode === document.head) || (t.closest && t.closest("head"))) {
        fullPending = true; // neue Stilregeln (z. B. Tailwind)
        continue;
      }
      if (m.type === "attributes" && m.attributeName === "style" && t.dataset && t.dataset.lpTop !== undefined) continue; // nur unser Verschieben
      if (m.type === "childList") {
        for (var j = 0; j < m.addedNodes.length; j++) if (m.addedNodes[j].nodeType === 1) queue.push(m.addedNodes[j]);
      } else if (t.nodeType === 1 && t !== d) {
        queue.push(t);
      }
    }
    if (queue.length || fullPending) schedule();
  }
  function observe() {
    observer.observe(d, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style", "open", "hidden", "disabled", "checked", "selected", "aria-selected", "aria-pressed", "aria-expanded", "data-active", "data-state"], characterData: true });
  }

  // ---------- Leiste: Zurück + Darstellung ----------
  function bar() {
    if (document.getElementById("lp-bar")) return;
    var wrap = document.createElement("div");
    wrap.id = "lp-bar";
    wrap.innerHTML =
      '<a href="/">← Zurück zum Chat</a>' +
      '<button type="button" class="lp-ic" aria-label="Darstellung" aria-haspopup="dialog" aria-expanded="false">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>' +
      "</button>";
    var menu = document.createElement("div");
    menu.id = "lp-menu";
    menu.setAttribute("role", "dialog");
    menu.setAttribute("aria-label", "Darstellung");
    menu.hidden = true;
    function seg(title, key, cur, opts) {
      var h = "<p>" + title + '</p><div class="lp-seg" role="group" aria-label="' + title + '">';
      opts.forEach(function (o) {
        h += '<button type="button" data-k="' + key + '" data-v="' + o[0] + '" aria-pressed="' + (o[0] === cur) + '">' + o[1] + "</button>";
      });
      return h + "</div>";
    }
    menu.innerHTML =
      seg("Design", "lp-style", style, [["community", "Community"], ["klassisch", "Klassisch"]]) +
      seg("Modus", "lp-theme", choice, [["light", "Hell"], ["dark", "Dunkel"], ["auto", "Automatisch"]]);
    document.body.appendChild(menu);
    document.body.appendChild(wrap);
    var btn = wrap.querySelector("button");
    function toggle(open) {
      menu.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
    }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      toggle(menu.hidden);
    });
    document.addEventListener("click", function (e) {
      if (!menu.hidden && !menu.contains(e.target)) toggle(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !menu.hidden) {
        toggle(false);
        btn.focus();
      }
    });
    menu.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-k]");
      if (!b) return;
      var k = b.getAttribute("data-k"), v = b.getAttribute("data-v");
      try {
        if (k === "lp-style") {
          if (v === DEFAULT_STYLE) localStorage.removeItem(k);
          else localStorage.setItem(k, v);
          // Wie in der App: beim Wechsel des Designs dessen Standard-Modus nehmen,
          // ausser man hat selbst einen Modus gewählt.
        } else {
          localStorage.setItem(k, v);
        }
      } catch (err) {
        /* privater Modus: dann gilt es nur bis zum Neuladen nicht */
      }
      location.reload();
    });
  }

  // ---------- Logo oben ----------
  function brandBand() {
    if (document.getElementById("lp-brand")) return;
    var band = document.createElement("div");
    band.id = "lp-brand";
    band.innerHTML =
      '<a href="/" aria-label="Lebenplus, zurück zum Chat">' +
      '<img class="lp-mark" src="/brand/mark.svg" alt="" width="30" height="30">' +
      '<img class="lp-word" src="/brand/wordmark.png" alt="Lebenplus" width="117" height="15">' +
      "</a>";
    document.body.appendChild(band);
    // Steht der body selbst relativ, bezieht sich „absolute“ auf ihn (er ist um BAND verschoben).
    var positioned = getComputedStyle(document.body).position !== "static";
    band.style.top = positioned ? -BAND + "px" : "0px";

    // Fest oben angeheftete Kopfzeilen der Tools unter die Logo-Leiste schieben,
    // bis man weiterscrollt.
    var fixedTop = [];
    function collect() {
      fixedTop = [];
      var all = document.body.getElementsByTagName("*");
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (el.id === "lp-brand" || el.id === "lp-bar" || el.id === "lp-menu") continue;
        var cs = getComputedStyle(el);
        if (cs.position === "fixed" && (parseFloat(el.dataset.lpTop || cs.top) || 0) === 0 && cs.top !== "auto" && cs.bottom !== "0px") {
          if (!el.dataset.lpTop) el.dataset.lpTop = cs.top;
          fixedTop.push(el);
        }
      }
      shift();
    }
    function shift() {
      var off = Math.max(0, BAND - (window.scrollY || 0));
      for (var i = 0; i < fixedTop.length; i++) fixedTop[i].style.setProperty("top", off + "px", "important");
    }
    window.addEventListener("scroll", shift, { passive: true });
    collect();
    window.addEventListener("load", collect);
    setTimeout(collect, 600);
  }

  function start() {
    brandBand();
    bar();
    if (!active) return;
    if (window.Chart && !window.Chart.__lpDefaults && window.Chart.defaults && dark) {
      window.Chart.defaults.color = P.muted;
    }
    full();
    observer = new MutationObserver(onMutations);
    observe();
    // Tailwind (CDN) und Diagramme bauen teils erst nach dem Laden fertig.
    window.addEventListener("load", function () {
      fullPending = true;
      schedule();
    });
    setTimeout(function () {
      fullPending = true;
      schedule();
    }, 400);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      requestAnimationFrame(start);
    });
  } else {
    requestAnimationFrame(start);
  }
  if (mq && choice === "auto" && mq.addEventListener) {
    mq.addEventListener("change", function () {
      location.reload();
    });
  }
})();
