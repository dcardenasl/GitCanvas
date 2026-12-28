// Renderer error capture for end-to-end runs. Installed by Tauri as an
// initialization script, so it runs at the start of every document, including
// after a reload. Messages are kept in `sessionStorage` and read back on each
// start, so a reload does not lose what was captured before it.
(function () {
  var KEY = "__gitcanvasE2EErrors";
  var LIMIT = 50;
  var errors = [];
  try {
    var stored = JSON.parse(window.sessionStorage.getItem(KEY) || "[]");
    if (Array.isArray(stored)) {
      errors = stored.slice(0, LIMIT).map(String);
    }
  } catch {
    errors = [];
  }
  window.__gitcanvasE2EErrors = errors;

  function record(message) {
    if (errors.length >= LIMIT) return;
    errors.push(String(message));
    try {
      window.sessionStorage.setItem(KEY, JSON.stringify(errors));
    } catch {
      // Storage can be unavailable; the in-memory list still holds the message.
    }
  }

  window.addEventListener("error", function (event) {
    record(event.message);
  });
  window.addEventListener("unhandledrejection", function (event) {
    record(event.reason);
  });
  ["error", "warn"].forEach(function (level) {
    var original = console[level];
    console[level] = function () {
      record(Array.prototype.map.call(arguments, String).join(" "));
      return original.apply(console, arguments);
    };
  });
})();
