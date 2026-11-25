/*
 * Runs before the first paint (a blocking script in index.html, kept as a file
 * so the Content-Security-Policy can refuse inline scripts), so a dark choice
 * never flashes light. src/shared/theme/theme.ts takes over once the app loads and must
 * agree with this: key "cpsdesk.theme", values light | dark | system.
 */
/* global window, document, localStorage */
(function () {
  var choice = null;
  try {
    choice = localStorage.getItem("cpsdesk.theme");
  } catch {
    // Storage blocked: follow the device.
  }
  var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  var dark = choice === "dark" || (choice !== "light" && prefersDark);
  document.documentElement.classList.toggle("dark", dark);
})();
