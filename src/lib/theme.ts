/**
 * Darstellung: Design (Community oder Klassisch) und Modus (Hell, Dunkel, Automatisch).
 *
 * Die Wahl liegt im localStorage des Browsers. Am <html> stehen immer die
 * tatsächlich aktiven Werte als data-style="community" | "klassisch" und
 * data-theme="light" | "dark"; danach richten sich die Farben in globals.css.
 *
 * Dazu data-bg="foto" | "ohne" für das Schweiz-Hintergrundfoto.
 *
 * Standard ist das Community-Design (wie lebenplus-community.ch) in Dunkel, mit Foto.
 */
export type ThemeChoice = "auto" | "light" | "dark";
export type StyleChoice = "community" | "klassisch";
/** Hintergrund: Schweiz-Foto (Standard) oder schlicht ohne Bild. */
export type BgChoice = "foto" | "ohne";

export const THEME_KEY = "lp-theme";
export const STYLE_KEY = "lp-style";
export const BG_KEY = "lp-bg";
export const DEFAULT_STYLE: StyleChoice = "community";
export const DEFAULT_BG: BgChoice = "foto";
/** Modus, solange niemand gewählt hat, je Design. */
export const DEFAULT_THEME: Record<StyleChoice, ThemeChoice> = { community: "dark", klassisch: "auto" };

/** Statusleisten-Farbe je Design und Modus, passend zu --bg in globals.css. */
export const THEME_COLORS: Record<StyleChoice, { light: string; dark: string }> = {
  community: { light: "#f7efdf", dark: "#0c0b09" },
  klassisch: { light: "#eef1f6", dark: "#070b14" },
};

/**
 * Läuft vor dem ersten Zeichnen im <head>, damit die Seite nicht kurz im
 * falschen Design aufblitzt. Folgt bei "auto" auch späteren Wechseln des Geräts.
 */
export const THEME_SCRIPT = `(function(){
  var TK=${JSON.stringify(THEME_KEY)}, SK=${JSON.stringify(STYLE_KEY)}, DS=${JSON.stringify(DEFAULT_STYLE)};
  var BK=${JSON.stringify(BG_KEY)}, DB=${JSON.stringify(DEFAULT_BG)};
  var DT=${JSON.stringify(DEFAULT_THEME)}, COLORS=${JSON.stringify(THEME_COLORS)};
  var mq=window.matchMedia("(prefers-color-scheme: dark)");
  function read(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }
  function apply(){
    var s=read(SK); if (!COLORS[s]) s=DS;
    var c=read(TK) || DT[s], t=c==="auto" ? (mq.matches ? "dark" : "light") : c;
    var d=document.documentElement.dataset;
    d.style=s; d.theme=t; d.themeChoice=c;
    d.bg=read(BK)==="ohne" ? "ohne" : DB;
    var metas=document.querySelectorAll('meta[name="theme-color"]');
    for (var i=0;i<metas.length;i++){ metas[i].removeAttribute("media"); metas[i].setAttribute("content", COLORS[s][t]); }
  }
  window.__lpApplyTheme=apply;
  apply();
  mq.addEventListener("change", apply);
  document.addEventListener("DOMContentLoaded", apply);
})();`;
