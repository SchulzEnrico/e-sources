"use strict";
(() => {
  // src/workspace/inspect.ts
  function nodeLabel(tag, id, classes) {
    const cls = (classes ?? []).filter(Boolean);
    const more = cls.length > 3 ? "…" : "";
    return `${tag.toLowerCase()}${id ? `#${id}` : ""}${cls.slice(0, 3).map((c) => `.${c}`).join("")}${more}`;
  }
  var oneLine = (s, max = 60) => {
    const t = (s ?? "").replace(/\s+/g, " ").trim();
    return t.length > max ? `${t.slice(0, max - 1)}…` : t;
  };
  var fileOf = (u) => u.startsWith("data:") ? "" : u.split(/[?#]/)[0].replace(/\/+$/, "").split("/").pop() || u;
  function nodeMore(tag, attr, text) {
    const a = (...names) => names.map(attr).find((x) => !!x?.trim()) ?? "";
    switch (tag.toLowerCase()) {
      case "meta": {
        const name = a("name", "property", "http-equiv", "itemprop");
        return oneLine(name ? `${name}: ${a("content")}` : a("charset", "content"));
      }
      case "link":
        return oneLine([a("rel"), fileOf(a("href"))].filter(Boolean).join(": "));
      case "script":
        return oneLine(fileOf(a("src")) || a("type") || text);
      case "style":
        return oneLine(text);
      case "img":
      case "source":
      case "video":
      case "audio":
        return oneLine(a("alt", "aria-label") || fileOf(a("src", "srcset")));
      case "iframe":
        return oneLine(a("title", "name", "src"));
      case "input":
      case "textarea":
      case "select":
        return oneLine([attr("type"), a("aria-label", "placeholder", "name")].filter(Boolean).join(": "));
      default:
        return oneLine(text) || oneLine(a("aria-label", "title", "alt", "role"));
    }
  }
  function treeRows(nodes, open, depth = 1, parent, out = []) {
    for (const n of nodes) {
      out.push({ key: n.key, label: n.label, depth, hasKids: n.kids.length > 0, ...n.more ? { more: n.more } : {}, ...parent ? { parent } : {} });
      if (n.kids.length && open.has(n.key)) treeRows(n.kids, open, depth + 1, n.key, out);
    }
    return out;
  }
  var STYLE_KEYS = [
    "display",
    "position",
    "box-sizing",
    "width",
    "height",
    "flex-direction",
    "grid-template-columns",
    "gap",
    "font-family",
    "font-size",
    "font-weight",
    "line-height",
    "letter-spacing",
    "text-align",
    "color",
    "background-color",
    "opacity",
    "border-radius",
    "z-index",
    "overflow"
  ];
  var CONSOLE_MAX = 300;

  // src/workspace/inspectAgent.ts
  var INSPECT_V = 1;
  var SOURCE_MAX = 4e6;
  var HITS_MAX = 200;
  var EDIT_STYLES = [
    "color",
    "background-color",
    "font-size",
    "font-weight",
    "line-height",
    "text-align",
    "margin",
    "padding",
    "border",
    "border-radius",
    "width",
    "height",
    "display",
    "opacity"
  ];
  var SIDES = ["top", "right", "bottom", "left"];
  var READ = [.../* @__PURE__ */ new Set([...STYLE_KEYS, ...EDIT_STYLES, ...["margin", "padding"].flatMap((p) => SIDES.map((s) => `${p}-${s}`)), ...SIDES.map((s) => `border-${s}-width`)])];
  var CODE_TAGS = /* @__PURE__ */ new Set(["script", "noscript"]);
  function unsafeAttr(tag, name, value) {
    const n = name.toLowerCase();
    const v = [...value.toLowerCase()].filter((c) => c > " ").join("");
    return CODE_TAGS.has(tag.toLowerCase()) || n.startsWith("on") || n === "srcdoc" || v.includes("javascript:") || v.includes("vbscript:") || v.includes("data:text/html");
  }
  function splitValue(raw) {
    const t = raw.trim().replace(/;+\s*$/, "");
    const m = /^(.*?)\s*!\s*important$/i.exec(t);
    return m ? { value: m[1].trim(), important: true } : { value: t, important: false };
  }
  var comment = (s) => s.replace(/\*\//g, "* /").replace(/\s+/g, " ").trim().slice(0, 200);
  function createAgent(doc, win) {
    let emit = null;
    let next = 1;
    const ids = /* @__PURE__ */ new WeakMap();
    const els = /* @__PURE__ */ new Map();
    let want = null;
    let markKey = null;
    let picking = false;
    const edits = [];
    let logs = [];
    let logTimer = 0;
    let lazy = 0;
    let frame = 0;
    const id = (el) => {
      let k = ids.get(el);
      if (!k) {
        k = `n${next++}`;
        ids.set(el, k);
        els.set(k, new WeakRef(el));
      }
      return k;
    };
    const byId = (k) => {
      const el = k ? els.get(k)?.deref() : void 0;
      return el?.isConnected ? el : null;
    };
    const label = (el) => nodeLabel(el.tagName, el.id && typeof el.id === "string" ? el.id : void 0, Array.from(el.classList));
    const more = (el) => {
      let text = "";
      const all = /^(a|button|label|summary|option|h[1-6]|p|li|td|th)$/i.test(el.tagName);
      if (all && el.childElementCount < 20) text = (el.textContent ?? "").slice(0, 400);
      else for (const n of Array.from(el.childNodes).slice(0, 50)) if (n.nodeType === 3) text += (n.textContent ?? "").slice(0, 400);
      return nodeMore(el.tagName, (n) => el.getAttribute(n), text);
    };
    const up = (el) => {
      const out = [];
      for (let c = el.parentElement; c; c = c.parentElement) out.unshift(id(c));
      return out;
    };
    const node = (el, open) => {
      const key = id(el);
      const kids = el.children.length ? open.has(key) ? Array.from(el.children).map((c) => node(c, open)) : [{ key: `${key}.…`, label: "", kids: [] }] : [];
      return { key, label: label(el), more: more(el), kids };
    };
    const info = (el) => {
      const s = win.getComputedStyle(el);
      const cs = {};
      for (const k of READ) cs[k] = s.getPropertyValue(k);
      const mine = edits.filter((e) => e.el === el);
      const own = [...new Set(mine.filter((e) => e.kind === "style").map((e) => e.name))];
      for (const k of own) cs[k] = s.getPropertyValue(k);
      const r = el.getBoundingClientRect();
      const chain = [];
      for (let c = el; c; c = c.parentElement) chain.push(win.getComputedStyle(c).backgroundColor);
      const texts = CODE_TAGS.has(el.tagName.toLowerCase()) ? [] : Array.from(el.childNodes).flatMap((n, index) => n.nodeType === 3 && (n.textContent ?? "").trim() ? [{ index, value: n.textContent ?? "" }] : []);
      return {
        key: id(el),
        label: label(el),
        cs,
        w: r.width,
        h: r.height,
        chain,
        hasText: texts.length > 0,
        texts: texts.slice(0, 30),
        attrs: Array.from(el.attributes).map((a) => ({ name: a.name, value: a.value })).slice(0, 60),
        own,
        hidden: mine.some((e) => e.kind === "hide")
      };
    };
    const selector = (el) => {
      const one = (s) => {
        try {
          return doc.querySelectorAll(s).length === 1;
        } catch {
          return false;
        }
      };
      const esc = (s) => win.CSS.escape(s);
      let path = "";
      for (let c = el; c; c = c.parentElement) {
        if (c.id && one(`#${esc(c.id)}`)) return `#${esc(c.id)}${path ? ` > ${path}` : ""}`;
        const tag = esc(c.localName);
        const base = tag + Array.from(c.classList).slice(0, 2).map((x) => `.${esc(x)}`).join("");
        const sibs = c.parentElement ? Array.from(c.parentElement.children).filter((x) => x.localName === c.localName) : [];
        const own = sibs.length > 1 ? `${base}:nth-of-type(${sibs.indexOf(c) + 1})` : base;
        for (const cand of [base, own]) if (one(path ? `${cand} > ${path}` : cand)) return path ? `${cand} > ${path}` : cand;
        path = path ? `${own} > ${path}` : own;
      }
      return path;
    };
    const css = () => {
      const first = /* @__PURE__ */ new Map();
      for (const e of edits) {
        const m = first.get(e.el) ?? /* @__PURE__ */ new Map();
        const k = `${e.kind === "hide" ? "style" : e.kind}:${e.name}`;
        if (!m.has(k)) m.set(k, e);
        first.set(e.el, m);
      }
      const out = [];
      for (const [el, m] of first) {
        const rules = [];
        const notes = [];
        for (const [k, e] of m) {
          const now = e.now();
          if (k.startsWith("style:")) {
            const p = el.style.getPropertyPriority(e.name);
            if (now === e.before && p === e.prio) continue;
            rules.push(now ? `  ${e.name}: ${now}${p ? " !important" : ""};` : `  /* ${e.name}: „${comment(e.before)}“ entfernt */`);
          } else if (now !== e.before) notes.push(`  /* ${e.kind === "text" ? "Text" : e.name}: „${comment(e.before)}“ → „${comment(now)}“ */`);
        }
        if (rules.length || notes.length) out.push(`${el.isConnected ? selector(el) : [...m.values()][0].label} {
${[...rules, ...notes].join("\n")}
}`);
      }
      return out.join("\n\n");
    };
    const send = (e) => emit?.(e);
    const sendEdits = () => send({ t: "edits", edits: { n: edits.length, css: css() } });
    const sendMark = () => {
      const el = byId(markKey);
      if (!el) return send({ t: "mark", mark: null });
      const r = el.getBoundingClientRect();
      send({ t: "mark", mark: { key: markKey, label: label(el), x: r.left, y: r.top, w: r.width, h: r.height } });
    };
    const answer = (fresh) => {
      if (!want) return;
      const sel = byId(want.sel);
      if (want.view === "elements") {
        const q = want.q.trim();
        if (q) {
          let list = [];
          try {
            list = /^[.#\w[\-:*]/.test(q) ? Array.from(doc.querySelectorAll(q)) : [];
          } catch {
          }
          send({ t: "hits", q: want.q, hits: list.slice(0, HITS_MAX).map((el) => ({ key: id(el), label: label(el), more: more(el) })) });
        }
        const open = new Set(want.open);
        send({ t: "rows", rows: doc.documentElement ? treeRows([node(doc.documentElement, open)], open) : [] });
      }
      if (want.view === "styles" || want.view === "edit") send({ t: "el", el: sel ? info(sel) : null });
      if (want.view === "source" && fresh) {
        const dt = doc.doctype ? `<!DOCTYPE ${doc.doctype.name}>
` : "";
        const text = dt + (doc.documentElement?.outerHTML ?? "");
        send({ t: "source", text: text.slice(0, SOURCE_MAX), cut: text.length > SOURCE_MAX });
      }
      if (markKey) sendMark();
    };
    const later = () => {
      if (lazy) return;
      lazy = win.setTimeout(() => {
        lazy = 0;
        answer(false);
      }, 600);
    };
    const follow = () => {
      if (!markKey || frame) return;
      frame = win.requestAnimationFrame(() => {
        frame = 0;
        sendMark();
      });
    };
    const watch = new win.MutationObserver(later);
    const target = (e) => {
      const el = e.target;
      return el && el.nodeType === 1 ? el : null;
    };
    const onMove = (e) => {
      const el = target(e);
      markKey = el ? id(el) : null;
      sendMark();
    };
    const block = (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const onClick = (e) => {
      block(e);
      const el = target(e);
      pick(false);
      if (el) send({ t: "picked", key: id(el), label: label(el), up: up(el) });
      else send({ t: "pickEnd" });
    };
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      block(e);
      pick(false);
      send({ t: "pickEnd" });
    };
    const PRESS = ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "dblclick", "auxclick"];
    const pick = (on) => {
      if (on === picking) return;
      picking = on;
      const f = on ? "addEventListener" : "removeEventListener";
      win[f]("mouseover", onMove, true);
      win[f]("click", onClick, true);
      win[f]("keydown", onKey, true);
      for (const t of PRESS) win[f](t, block, { capture: true, passive: false });
    };
    const styleOf = (el) => el.style;
    const setStyle = (el, prop, raw, kind) => {
      const st = styleOf(el);
      const name = prop.trim().toLowerCase();
      if (!st || !/^-{0,2}[a-z][\w-]*$/i.test(name)) return "name";
      const key = prop.trim().startsWith("--") ? prop.trim() : name;
      const { value, important } = splitValue(raw);
      if (!key.startsWith("--") && !win.CSS.supports(key, "inherit")) return "name";
      if (value && !key.startsWith("--") && !win.CSS.supports(key, value)) return "value";
      const attr = el.getAttribute("style");
      const before = st.getPropertyValue(key);
      const prio = st.getPropertyPriority(key);
      const seen = win.getComputedStyle(el).getPropertyValue(key);
      if (!value) st.removeProperty(key);
      else {
        st.setProperty(key, value, important ? "important" : "");
        if (!important && win.getComputedStyle(el).getPropertyValue(key) === seen) {
          st.setProperty(key, value, "important");
          if (win.getComputedStyle(el).getPropertyValue(key) === seen) st.setProperty(key, value, "");
        }
      }
      if (st.getPropertyValue(key) === before && st.getPropertyPriority(key) === prio) return null;
      edits.push({
        el,
        label: label(el),
        kind,
        name: key,
        before,
        prio,
        now: () => st.getPropertyValue(key),
        undo: () => {
          if (before) st.setProperty(key, before, prio);
          else st.removeProperty(key);
          if (attr === null && !st.length) el.removeAttribute("style");
        }
      });
      return null;
    };
    const change = (c) => {
      const el = byId(c.key);
      if (!el) return "gone";
      if (c.kind === "style") return setStyle(el, c.prop, c.value, "style");
      if (c.kind === "hide") {
        const at = edits.map((e) => e.el === el && e.kind === "hide").lastIndexOf(true);
        if (at < 0) return setStyle(el, "display", "none !important", "hide");
        edits.splice(at, 1)[0].undo();
        return null;
      }
      if (c.kind === "text") {
        const n = el.childNodes[c.index];
        if (!n || n.nodeType !== 3) return "gone";
        if (CODE_TAGS.has(el.tagName.toLowerCase())) return "code";
        const t = n;
        const before2 = t.data;
        if (before2 === c.value) return null;
        t.data = c.value;
        edits.push({ el, label: label(el), kind: "text", name: String(c.index), before: before2, prio: "", now: () => t.data, undo: () => void (t.data = before2) });
        return null;
      }
      const name = c.name.trim();
      if (!/^[^\s"'<>/=]+$/.test(name)) return "name";
      if (unsafeAttr(el.tagName, name, c.value ?? "")) return "code";
      const before = el.getAttribute(name);
      if (before === c.value) return null;
      const put = (v) => {
        if (name.toLowerCase() === "style" && v !== null && styleOf(el)) styleOf(el).cssText = v;
        else if (v === null) el.removeAttribute(name);
        else el.setAttribute(name, v);
      };
      try {
        put(c.value);
      } catch {
        return "name";
      }
      edits.push({ el, label: label(el), kind: "attr", name, before: before ?? "", prio: "", now: () => el.getAttribute(name) ?? "", undo: () => put(before) });
      return null;
    };
    const handle = (r) => {
      switch (r.t) {
        case "want":
          want = r;
          return answer(true);
        case "mark":
          markKey = r.key;
          return sendMark();
        case "pick":
          return pick(r.on);
        case "up": {
          const el = byId(r.key);
          return el ? send({ t: "up", key: r.key, up: up(el) }) : void 0;
        }
        case "change": {
          const why = change(r.change);
          if (why) send({ t: "refused", why });
          answer(false);
          return sendEdits();
        }
        case "undo":
          edits.pop()?.undo();
          answer(false);
          return sendEdits();
        case "reset":
          while (edits.length) edits.pop().undo();
          answer(false);
          return sendEdits();
        case "clear":
          logs = [];
          return send({ t: "log", list: logs });
        case "stop":
          return detach();
      }
    };
    const log = (level, text) => {
      if (!emit) return;
      logs = [...logs, { level, text, at: Date.now() }].slice(-CONSOLE_MAX);
      if (!logTimer)
        logTimer = win.setTimeout(() => {
          logTimer = 0;
          send({ t: "log", list: logs });
        }, 100);
    };
    const attach = (to) => {
      if (emit) detach();
      emit = to;
      win.addEventListener("scroll", follow, { capture: true, passive: true });
      win.addEventListener("resize", follow);
      watch.observe(doc, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "id", "style"] });
      const root = doc.documentElement;
      send({ t: "ready", v: INSPECT_V, root: root ? id(root) : "", open: root ? [id(root), ...doc.body ? [id(doc.body)] : []] : [] });
      sendEdits();
      send({ t: "log", list: logs });
    };
    const detach = () => {
      pick(false);
      emit = null;
      want = null;
      markKey = null;
      watch.disconnect();
      win.removeEventListener("scroll", follow, true);
      win.removeEventListener("resize", follow);
      win.clearTimeout(lazy);
      win.clearTimeout(logTimer);
      lazy = logTimer = 0;
    };
    return { handle, log, attach, detach };
  }

  // src/workspace/inspectLinkNames.ts
  var HELLO = "esources-untersuchen";
  var HERE = "esources-untersuchen-da";

  // src/erweiterung/schutz.ts
  var HOME = ["https://schulzenrico.github.io", "http://localhost:2910"];
  function homeOf(origins, home2 = HOME) {
    return origins.length === 1 && home2.includes(origins[0]) ? origins[0] : null;
  }

  // src/erweiterung/leser.ts
  var home = homeOf(location.ancestorOrigins);
  if (home) {
    const agent = createAgent(document, window);
    let port = null;
    const stop = () => {
      agent.detach();
      document.dispatchEvent(new CustomEvent("esources-konsole", { detail: "aus" }));
      port?.close();
      port = null;
    };
    document.addEventListener("esources-meldung", (e) => {
      const d = e.detail;
      if (!port || typeof d !== "string") return;
      const at = d.indexOf(":");
      const level = d.slice(0, at);
      if (["log", "info", "warn", "error"].includes(level)) agent.log(level, d.slice(at + 1));
    });
    window.addEventListener(
      "message",
      (e) => {
        if (e.source !== window.parent || e.origin !== home || e.data?.es !== HELLO || !e.ports[0]) return;
        e.stopImmediatePropagation();
        if (port) stop();
        const p = e.ports[0];
        port = p;
        p.onmessage = (m) => {
          if (port !== p) return;
          const r = m.data;
          if (r?.t === "stop") stop();
          else agent.handle(r);
        };
        document.dispatchEvent(new CustomEvent("esources-konsole", { detail: "an" }));
        agent.attach((ev) => p.postMessage(ev));
      },
      true
    );
    window.parent.postMessage({ es: HERE }, home);
  }
})();
