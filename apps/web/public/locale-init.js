/*
 * Runs before the first paint, like theme-init.js, so the empty page already
 * has the visitor's language and direction. src/shared/i18n/i18n.ts takes over
 * once the app loads and must agree with this: key "cpsdesk.locale", then the
 * browser's own languages. locale-init.test.ts holds the two together.
 */
/* global document, localStorage, navigator */
(function () {
  var offered = ["en", "ar", "fr", "de", "es", "it"];
  var wanted = navigator.languages || [navigator.language];
  try {
    wanted = [localStorage.getItem("cpsdesk.locale")].concat(wanted);
  } catch {
    // Storage blocked: follow the browser.
  }
  for (var i = 0; i < wanted.length; i++) {
    var language = String(wanted[i]).toLowerCase().split("-")[0];
    if (offered.indexOf(language) === -1) continue;
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    return;
  }
})();
