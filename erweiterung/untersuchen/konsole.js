"use strict";
(() => {
  // src/workspace/inspect.ts
  function fmtValue(v, cut = 500) {
    let s;
    if (typeof v === "string") s = v;
    else if (v instanceof Error) s = `${v.name}: ${v.message}`;
    else if (v && typeof v === "object" && typeof v.name === "string" && typeof v.message === "string") s = `${v.name}: ${v.message}`;
    else if (typeof v === "function") s = `ƒ ${v.name || "anonym"}()`;
    else if (v === void 0) s = "undefined";
    else {
      try {
        s = JSON.stringify(v) ?? String(v);
      } catch {
        s = String(v);
      }
    }
    return s.length > cut ? `${s.slice(0, cut)} …` : s;
  }

  // src/workspace/inspectConsole.ts
  function hookConsole(win, add) {
    let on = true;
    const put = (level, args) => {
      if (!on) return;
      try {
        add(level, args.map((a) => fmtValue(a)).join(" "));
      } catch {
      }
    };
    const c = win.console;
    const undo = ["log", "info", "warn", "error"].map((level) => {
      const orig = c[level];
      const mine = function(...args) {
        put(level, args);
        return orig.apply(this, args);
      };
      c[level] = mine;
      return () => void (c[level] === mine && (c[level] = orig));
    });
    const err = (e) => put("error", e.message ? [e.message, ...e.filename ? [`(${e.filename}:${e.lineno})`] : []] : ["Fehler"]);
    const rej = (e) => put("error", ["Unbehandelte Ablehnung:", e.reason]);
    win.addEventListener("error", err);
    win.addEventListener("unhandledrejection", rej);
    return () => {
      on = false;
      undo.forEach((f) => f());
      win.removeEventListener("error", err);
      win.removeEventListener("unhandledrejection", rej);
    };
  }

  // src/erweiterung/schutz.ts
  var HOME = ["https://schulzenrico.github.io", "http://localhost:2910"];
  function homeOf(origins, home = HOME) {
    return origins.length === 1 && home.includes(origins[0]) ? origins[0] : null;
  }

  // src/erweiterung/konsole.ts
  if (homeOf(location.ancestorOrigins)) {
    let off = null;
    document.addEventListener("esources-konsole", (e) => {
      off?.();
      off = null;
      if (e.detail === "an") off = hookConsole(window, (level, text) => document.dispatchEvent(new CustomEvent("esources-meldung", { detail: `${level}:${text}` })));
    });
  }
})();
