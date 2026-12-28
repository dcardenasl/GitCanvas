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

  // The WebDriver plugin throws this inside the page when a command uses a
  // detached element. It is the driver's own error, not the application's.
  var DRIVER_STALE_ERROR = "Error: stale element reference";

  window.addEventListener("error", function (event) {
    if (event.message === DRIVER_STALE_ERROR) return;
    record(event.message);
  });
  window.addEventListener("unhandledrejection", function (event) {
    record(event.reason);
  });
  // Tauri sends every command as a `fetch` to `ipc://localhost/<command>`
  // (`http://ipc.localhost/<command>` on Windows). A serialization failure
  // there reads only "JSON error: ..." and names no command, so the wrapper
  // records the command with it. A response failed when it is not `ok` or
  // carries `Tauri-Response: error`. Only failed responses carrying that text
  // are recorded: expected application errors are not. The response is read from
  // a clone, so the caller still gets the original untouched.
  var IPC_URL = /^(?:ipc:\/\/localhost|https?:\/\/ipc\.localhost)\/([^/?#]+)/;
  var originalFetch = window.fetch;
  if (typeof originalFetch === "function") {
    window.fetch = function (input) {
      var result = originalFetch.apply(this, arguments);
      try {
        var url = typeof input === "string" ? input : input && input.url;
        var match = IPC_URL.exec(String(url));
        if (match) {
          var command = match[1];
          result.then(
            function (response) {
              if (!response || typeof response.clone !== "function") return;
              // Tauri answers a failed command with status 200 and the
              // `Tauri-Response: error` header, so `ok` alone is not enough.
              var tauriError =
                response.headers &&
                typeof response.headers.get === "function" &&
                response.headers.get("Tauri-Response") === "error";
              if (response.ok && !tauriError) return;
              response
                .clone()
                .text()
                .then(function (text) {
                  if (text.indexOf("JSON error") !== -1) {
                    record("IPC " + command + " failed: " + text);
                  }
                })
                .catch(function () {
                  // An unreadable body is simply not recorded.
                });
            },
            function () {
              // A rejected fetch is the caller's to handle.
            },
          );
        }
      } catch {
        // Capturing must never break the call itself.
      }
      return result;
    };
  }

  // On Windows, `tauri-plugin-wdio-webdriver` returns its results through
  // `window.chrome.webview.postMessage` with `"error": null`. Tauri reads that
  // message as IPC, fails to find the expected `u32` and calls `console.error`
  // with this text. It is the driver's own noise, not the application's, so it
  // is ignored, compared whole, only when `window.chrome.webview` exists.
  var DRIVER_IPC_NOISE =
    /^JSON error: invalid type: null, expected u32 at line 1 column \d+$/;

  function isDriverNoise(message) {
    return (
      DRIVER_IPC_NOISE.test(message) &&
      !!(window.chrome && window.chrome.webview)
    );
  }

  ["error", "warn"].forEach(function (level) {
    var original = console[level];
    console[level] = function () {
      var message = Array.prototype.map.call(arguments, String).join(" ");
      if (!(level === "error" && isDriverNoise(message))) record(message);
      return original.apply(console, arguments);
    };
  });
})();
