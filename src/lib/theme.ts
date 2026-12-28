/**
 * Hell/Dunkel-Modus.
 *
 * Die Wahl ("light", "dark" oder "auto" = wie das Gerät) liegt im
 * localStorage des Browsers. Am <html> steht immer der tatsächlich
 * aktive Modus als data-theme="light" | "dark"; danach richten sich die
 * Farben in globals.css.
 */
export type ThemeChoice = "auto" | "light" | "dark";

export const THEME_KEY = "lp-theme";

/** Statusleisten-Farbe je Modus, passend zu --bg in globals.css. */
export const THEME_COLORS = { light: "#eef1f6", dark: "#070b14" } as const;

/**
 * Läuft vor dem ersten Zeichnen im <head>, damit die Seite nicht kurz im
 * falschen Modus aufblitzt. Folgt bei "auto" auch späteren Wechseln des Geräts.
 */
export const THEME_SCRIPT = `(function(){
  var KEY=${JSON.stringify(THEME_KEY)}, COLORS=${JSON.stringify(THEME_COLORS)};
  var mq=window.matchMedia("(prefers-color-scheme: dark)");
  function choice(){ try { return localStorage.getItem(KEY) || "auto"; } catch (e) { return "auto"; } }
  function apply(){
    var c=choice(), t=c==="auto" ? (mq.matches ? "dark" : "light") : c;
    document.documentElement.dataset.theme=t;
    document.documentElement.dataset.themeChoice=c;
    var metas=document.querySelectorAll('meta[name="theme-color"]');
    for (var i=0;i<metas.length;i++){ metas[i].removeAttribute("media"); metas[i].setAttribute("content", COLORS[t]); }
  }
  window.__lpApplyTheme=apply;
  apply();
  mq.addEventListener("change", apply);
  document.addEventListener("DOMContentLoaded", apply);
})();`;
