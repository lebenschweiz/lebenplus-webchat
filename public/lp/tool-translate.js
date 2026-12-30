/*
 * Automatische Übersetzung der Tools ins Englische bzw. Russische (wenn die
 * App so eingestellt ist, Cookie lp_lang=en/ru; Zielsprache in data-lang). Wird von src/lib/tools.ts nur dann in
 * die Tool-Seite eingebunden.
 *
 * Die Tools sind statische deutsche Seiten; statt jede Seite von Hand zu
 * übersetzen, übersetzt Google Translate (Website-Übersetzer) sie im Browser.
 * Der Cookie googtrans=/de/<sprache> startet die Übersetzung sofort, ohne Auswahl.
 * Googles eigene Leiste oben wird ausgeblendet.
 */
(function () {
  var script = document.currentScript;
  var target = (script && script.getAttribute("data-lang")) || "ru";
  var value = "/de/" + target;
  // Für diese Seite und die ganze Domain setzen, sonst greift er nicht überall.
  document.cookie = "googtrans=" + value + "; path=/";
  var host = location.hostname;
  if (host.indexOf(".") > 0 && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    document.cookie = "googtrans=" + value + "; path=/; domain=." + host.split(".").slice(-2).join(".");
  }

  var style = document.createElement("style");
  style.textContent =
    "iframe.skiptranslate,.goog-te-banner-frame,#goog-gt-tt,.goog-te-balloon-frame,#google_translate_element{display:none!important}" +
    "body{top:0!important}" +
    ".goog-text-highlight{background:none!important;box-shadow:none!important}";
  document.head.appendChild(style);

  window.lpTranslateInit = function () {
    /* global google */
    new google.translate.TranslateElement({ pageLanguage: "de", includedLanguages: target, autoDisplay: false }, "google_translate_element");
  };

  function mount() {
    var el = document.createElement("div");
    el.id = "google_translate_element";
    document.body.appendChild(el);
    var s = document.createElement("script");
    s.src = "https://translate.google.com/translate_a/element.js?cb=lpTranslateInit";
    s.async = true;
    document.body.appendChild(s);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
