/**
 * A465 (F-200, Doc A464 Weg B): der „Leser“ für den Untersuchen-Slot. Er arbeitet dort, wo die Seite ist, und spricht mit
 * dem Slot nur über Nachrichten (`Req` hin, `Ev` zurück). Es gibt ihn deshalb nur einmal, mit zwei Wegen dorthin:
 * direkt (Seite vom selben Ursprung, `inspectLink.ts`) und in der Chrome-Erweiterung (`web/src/erweiterung/leser.ts`).
 *
 * Ändern (E3 „nein“, also auch ändern): Text, Attribute, Stile, Ausblenden – nur in der Ansicht. Eigener Programmcode wird
 * nie in die Seite gebracht (`unsafeAttr`, `CODE_TAGS`).
 */
import { type ConsoleEntry, type ConsoleLevel, type InspectNode, type InspectRow, CONSOLE_MAX, STYLE_KEYS, nodeLabel, nodeMore, treeRows } from './inspect';

/** Fassung der Nachrichten: Passt sie nicht zusammen, sagt der Slot, dass die Erweiterung neu geladen werden muss. */
export const INSPECT_V = 1;
export const SOURCE_MAX = 4_000_000;
const HITS_MAX = 200;

export type Change =
  | { kind: 'text'; key: string; index: number; value: string }
  | { kind: 'attr'; key: string; name: string; value: string | null }
  | { kind: 'style'; key: string; prop: string; value: string }
  | { kind: 'hide'; key: string };

/** Warum eine Änderung nicht ging. */
export type Refusal = 'value' | 'name' | 'code' | 'gone';

export type Req =
  | { t: 'want'; view: string; open: string[]; q: string; sel: string | null }
  | { t: 'mark'; key: string | null }
  | { t: 'pick'; on: boolean }
  | { t: 'up'; key: string }
  | { t: 'change'; change: Change }
  | { t: 'undo' }
  | { t: 'reset' }
  | { t: 'clear' }
  | { t: 'stop' };

export type ElInfo = {
  key: string;
  label: string;
  cs: Record<string, string>;
  w: number;
  h: number;
  /** Hintergründe vom Element bis zur Wurzel (Kontrast) */
  chain: string[];
  hasText: boolean;
  texts: { index: number; value: string }[];
  attrs: { name: string; value: string }[];
  /** hier geänderte Eigenschaften, auch solche außerhalb von STYLE_KEYS */
  own: string[];
  hidden: boolean;
};
export type Edits = { n: number; css: string };
export type Mark = { key: string; label: string; x: number; y: number; w: number; h: number };

export type Ev =
  | { t: 'ready'; v: number; open: string[]; root: string }
  | { t: 'rows'; rows: InspectRow[] }
  | { t: 'hits'; q: string; hits: { key: string; label: string; more?: string }[] }
  | { t: 'el'; el: ElInfo | null }
  | { t: 'source'; text: string; cut: boolean }
  | { t: 'mark'; mark: Mark | null }
  | { t: 'picked'; key: string; label: string; up: string[] }
  | { t: 'pickEnd' }
  | { t: 'up'; key: string; up: string[] }
  | { t: 'edits'; edits: Edits }
  | { t: 'refused'; why: Refusal }
  | { t: 'log'; list: ConsoleEntry[] };

/** Eigenschaften mit eigenem Feld unter „Ändern“. */
export const EDIT_STYLES = [
  'color', 'background-color', 'font-size', 'font-weight', 'line-height', 'text-align', 'margin', 'padding', 'border', 'border-radius', 'width', 'height', 'display', 'opacity',
] as const;

const SIDES = ['top', 'right', 'bottom', 'left'];
const READ = [...new Set<string>([...STYLE_KEYS, ...EDIT_STYLES, ...['margin', 'padding'].flatMap((p) => SIDES.map((s) => `${p}-${s}`)), ...SIDES.map((s) => `border-${s}-width`)])];
/** In diesen Elementen wäre Text Programmcode. */
const CODE_TAGS = new Set(['script', 'noscript']);

/** Attribute und Werte, über die eigener Code in die Seite käme. */
export function unsafeAttr(tag: string, name: string, value: string): boolean {
  const n = name.toLowerCase();
  const v = [...value.toLowerCase()].filter((c) => c > ' ').join('');
  return CODE_TAGS.has(tag.toLowerCase()) || n.startsWith('on') || n === 'srcdoc' || v.includes('javascript:') || v.includes('vbscript:') || v.includes('data:text/html');
}

/** `rot !important` → Wert und Vorrang getrennt, Strichpunkt am Ende weg. */
export function splitValue(raw: string): { value: string; important: boolean } {
  const t = raw.trim().replace(/;+\s*$/, '');
  const m = /^(.*?)\s*!\s*important$/i.exec(t);
  return m ? { value: m[1].trim(), important: true } : { value: t, important: false };
}

const comment = (s: string) => s.replace(/\*\//g, '* /').replace(/\s+/g, ' ').trim().slice(0, 200);

type Edit = { el: Element; label: string; kind: Change['kind']; name: string; before: string; prio: string; now: () => string; undo: () => void };

export type Agent = { handle: (r: Req) => void; log: (level: ConsoleLevel, text: string) => void; attach: (emit: (e: Ev) => void) => void; detach: () => void };

export function createAgent(doc: Document, win: Window & typeof globalThis): Agent {
  let emit: ((e: Ev) => void) | null = null;
  let next = 1;
  const ids = new WeakMap<Element, string>();
  const els = new Map<string, WeakRef<Element>>();
  let want: Extract<Req, { t: 'want' }> | null = null;
  let markKey: string | null = null;
  let picking = false;
  const edits: Edit[] = [];
  let logs: ConsoleEntry[] = [];
  let logTimer = 0;
  let lazy = 0;
  let frame = 0;

  // Feste Kennung je Element: Baut die Seite um, bleiben Auswahl und aufgeklappte Zeilen am selben Element
  const id = (el: Element) => {
    let k = ids.get(el);
    if (!k) {
      k = `n${next++}`;
      ids.set(el, k);
      els.set(k, new WeakRef(el));
    }
    return k;
  };
  const byId = (k: string | null) => {
    const el = k ? els.get(k)?.deref() : undefined;
    return el?.isConnected ? el : null;
  };
  const label = (el: Element) => nodeLabel(el.tagName, el.id && typeof el.id === 'string' ? el.id : undefined, Array.from(el.classList));
  /** Eigener Text; bei Knöpfen, Links und Ähnlichem auch der Text darin */
  const more = (el: Element) => {
    let text = '';
    const all = /^(a|button|label|summary|option|h[1-6]|p|li|td|th)$/i.test(el.tagName);
    if (all && el.childElementCount < 20) text = (el.textContent ?? '').slice(0, 400);
    else for (const n of Array.from(el.childNodes).slice(0, 50)) if (n.nodeType === 3) text += (n.textContent ?? '').slice(0, 400);
    return nodeMore(el.tagName, (n) => el.getAttribute(n), text);
  };
  const up = (el: Element) => {
    const out: string[] = [];
    for (let c = el.parentElement; c; c = c.parentElement) out.unshift(id(c));
    return out;
  };
  const node = (el: Element, open: ReadonlySet<string>): InspectNode => {
    const key = id(el);
    const kids = el.children.length ? (open.has(key) ? Array.from(el.children).map((c) => node(c, open)) : [{ key: `${key}.…`, label: '', kids: [] }]) : [];
    return { key, label: label(el), more: more(el), kids };
  };

  const info = (el: Element): ElInfo => {
    const s = win.getComputedStyle(el);
    const cs: Record<string, string> = {};
    for (const k of READ) cs[k] = s.getPropertyValue(k);
    const mine = edits.filter((e) => e.el === el);
    const own = [...new Set(mine.filter((e) => e.kind === 'style').map((e) => e.name))];
    for (const k of own) cs[k] = s.getPropertyValue(k);
    const r = el.getBoundingClientRect();
    const chain: string[] = [];
    for (let c: Element | null = el; c; c = c.parentElement) chain.push(win.getComputedStyle(c).backgroundColor);
    const texts = CODE_TAGS.has(el.tagName.toLowerCase())
      ? []
      : Array.from(el.childNodes).flatMap((n, index) => (n.nodeType === 3 && (n.textContent ?? '').trim() ? [{ index, value: n.textContent ?? '' }] : []));
    return {
      key: id(el), label: label(el), cs, w: r.width, h: r.height, chain, hasText: texts.length > 0,
      texts: texts.slice(0, 30),
      attrs: Array.from(el.attributes).map((a) => ({ name: a.name, value: a.value })).slice(0, 60),
      own,
      hidden: mine.some((e) => e.kind === 'hide'),
    };
  };

  /** Kurzer, eindeutiger Name für das kopierte CSS. */
  const selector = (el: Element): string => {
    const one = (s: string) => {
      try {
        return doc.querySelectorAll(s).length === 1;
      } catch {
        return false;
      }
    };
    const esc = (s: string) => win.CSS.escape(s);
    let path = '';
    for (let c: Element | null = el; c; c = c.parentElement) {
      if (c.id && one(`#${esc(c.id)}`)) return `#${esc(c.id)}${path ? ` > ${path}` : ''}`;
      const tag = esc(c.localName);
      const base = tag + Array.from(c.classList).slice(0, 2).map((x) => `.${esc(x)}`).join('');
      const sibs = c.parentElement ? Array.from(c.parentElement.children).filter((x) => x.localName === c!.localName) : [];
      const own = sibs.length > 1 ? `${base}:nth-of-type(${sibs.indexOf(c) + 1})` : base;
      for (const cand of [base, own]) if (one(path ? `${cand} > ${path}` : cand)) return path ? `${cand} > ${path}` : cand;
      path = path ? `${own} > ${path}` : own;
    }
    return path;
  };

  const css = () => {
    // je Element und Eigenschaft zählt der erste Stand vorher und der letzte jetzt
    const first = new Map<Element, Map<string, Edit>>();
    for (const e of edits) {
      const m = first.get(e.el) ?? new Map<string, Edit>();
      const k = `${e.kind === 'hide' ? 'style' : e.kind}:${e.name}`;
      if (!m.has(k)) m.set(k, e);
      first.set(e.el, m);
    }
    const out: string[] = [];
    for (const [el, m] of first) {
      const rules: string[] = [];
      const notes: string[] = [];
      for (const [k, e] of m) {
        const now = e.now();
        if (k.startsWith('style:')) {
          const p = (el as HTMLElement).style.getPropertyPriority(e.name);
          if (now === e.before && p === e.prio) continue;
          rules.push(now ? `  ${e.name}: ${now}${p ? ' !important' : ''};` : `  /* ${e.name}: „${comment(e.before)}“ entfernt */`);
        } else if (now !== e.before) notes.push(`  /* ${e.kind === 'text' ? 'Text' : e.name}: „${comment(e.before)}“ → „${comment(now)}“ */`);
      }
      if (rules.length || notes.length) out.push(`${el.isConnected ? selector(el) : [...m.values()][0].label} {\n${[...rules, ...notes].join('\n')}\n}`);
    }
    return out.join('\n\n');
  };

  const send = (e: Ev) => emit?.(e);
  const sendEdits = () => send({ t: 'edits', edits: { n: edits.length, css: css() } });

  const sendMark = () => {
    const el = byId(markKey);
    if (!el) return send({ t: 'mark', mark: null });
    const r = el.getBoundingClientRect();
    send({ t: 'mark', mark: { key: markKey!, label: label(el), x: r.left, y: r.top, w: r.width, h: r.height } });
  };

  const answer = (fresh: boolean) => {
    if (!want) return;
    const sel = byId(want.sel);
    if (want.view === 'elements') {
      const q = want.q.trim();
      if (q) {
        let list: Element[] = [];
        try {
          list = /^[.#\w[\-:*]/.test(q) ? Array.from(doc.querySelectorAll(q)) : [];
        } catch {
          /* noch kein fertiger Selektor */
        }
        send({ t: 'hits', q: want.q, hits: list.slice(0, HITS_MAX).map((el) => ({ key: id(el), label: label(el), more: more(el) })) });
      }
      const open = new Set(want.open);
      send({ t: 'rows', rows: doc.documentElement ? treeRows([node(doc.documentElement, open)], open) : [] });
    }
    if (want.view === 'styles' || want.view === 'edit') send({ t: 'el', el: sel ? info(sel) : null });
    // Der Quelltext bleibt beim Lesen stehen und wird nur neu geholt, wenn der Slot ihn verlangt
    if (want.view === 'source' && fresh) {
      const dt = doc.doctype ? `<!DOCTYPE ${doc.doctype.name}>\n` : '';
      const text = dt + (doc.documentElement?.outerHTML ?? '');
      send({ t: 'source', text: text.slice(0, SOURCE_MAX), cut: text.length > SOURCE_MAX });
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

  // ------------------------------------------------------------ Element wählen
  // In Bauteilen mit Schattenbaum nennt der Browser hier das Bauteil selbst – sein Inneres zeigt der Baum nicht
  const target = (e: Event) => {
    const el = e.target as Element | null;
    return el && el.nodeType === 1 ? el : null;
  };
  const onMove = (e: Event) => {
    const el = target(e);
    markKey = el ? id(el) : null;
    sendMark();
  };
  const block = (e: Event) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const onClick = (e: Event) => {
    block(e);
    const el = target(e);
    pick(false);
    if (el) send({ t: 'picked', key: id(el), label: label(el), up: up(el) });
    else send({ t: 'pickEnd' });
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    block(e);
    pick(false);
    send({ t: 'pickEnd' });
  };
  const PRESS = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'dblclick', 'auxclick'];
  const pick = (on: boolean) => {
    if (on === picking) return;
    picking = on;
    const f = on ? 'addEventListener' : 'removeEventListener';
    win[f]('mouseover', onMove, true);
    win[f]('click', onClick, true);
    win[f]('keydown', onKey as EventListener, true);
    // Menüs öffnen oft schon beim Drücken – beim Wählen soll die Seite davon nichts merken
    for (const t of PRESS) win[f](t, block, { capture: true, passive: false } as AddEventListenerOptions);
  };

  // ------------------------------------------------------------ Ändern
  const styleOf = (el: Element) => (el as HTMLElement).style as CSSStyleDeclaration | undefined;
  const setStyle = (el: Element, prop: string, raw: string, kind: 'style' | 'hide'): Refusal | null => {
    const st = styleOf(el);
    const name = prop.trim().toLowerCase();
    if (!st || !/^-{0,2}[a-z][\w-]*$/i.test(name)) return 'name';
    const key = prop.trim().startsWith('--') ? prop.trim() : name;
    const { value, important } = splitValue(raw);
    if (!key.startsWith('--') && !win.CSS.supports(key, 'inherit')) return 'name';
    if (value && !key.startsWith('--') && !win.CSS.supports(key, value)) return 'value';
    const attr = el.getAttribute('style');
    const before = st.getPropertyValue(key);
    const prio = st.getPropertyPriority(key);
    const seen = win.getComputedStyle(el).getPropertyValue(key);
    if (!value) st.removeProperty(key);
    else {
      st.setProperty(key, value, important ? 'important' : '');
      // Setzt sich eine Regel der Seite mit !important durch, sähe man die Probe nicht
      if (!important && win.getComputedStyle(el).getPropertyValue(key) === seen) {
        st.setProperty(key, value, 'important');
        if (win.getComputedStyle(el).getPropertyValue(key) === seen) st.setProperty(key, value, '');
      }
    }
    if (st.getPropertyValue(key) === before && st.getPropertyPriority(key) === prio) return null;
    edits.push({
      el, label: label(el), kind, name: key, before, prio, now: () => st.getPropertyValue(key),
      undo: () => {
        if (before) st.setProperty(key, before, prio);
        else st.removeProperty(key);
        if (attr === null && !st.length) el.removeAttribute('style');
      },
    });
    return null;
  };

  const change = (c: Change): Refusal | null => {
    const el = byId(c.key);
    if (!el) return 'gone';
    if (c.kind === 'style') return setStyle(el, c.prop, c.value, 'style');
    if (c.kind === 'hide') {
      const at = edits.map((e) => e.el === el && e.kind === 'hide').lastIndexOf(true);
      if (at < 0) return setStyle(el, 'display', 'none !important', 'hide');
      // Wieder einblenden nimmt genau das Ausblenden zurück
      edits.splice(at, 1)[0].undo();
      return null;
    }
    if (c.kind === 'text') {
      const n = el.childNodes[c.index];
      if (!n || n.nodeType !== 3) return 'gone';
      if (CODE_TAGS.has(el.tagName.toLowerCase())) return 'code';
      const t = n as Text;
      const before = t.data;
      if (before === c.value) return null;
      t.data = c.value;
      edits.push({ el, label: label(el), kind: 'text', name: String(c.index), before, prio: '', now: () => t.data, undo: () => void (t.data = before) });
      return null;
    }
    const name = c.name.trim();
    if (!/^[^\s"'<>/=]+$/.test(name)) return 'name';
    if (unsafeAttr(el.tagName, name, c.value ?? '')) return 'code';
    const before = el.getAttribute(name);
    if (before === c.value) return null;
    const put = (v: string | null) => {
      // `style` über die Stile setzen: Das Attribut selbst sperren manche Seiten (CSP)
      if (name.toLowerCase() === 'style' && v !== null && styleOf(el)) styleOf(el)!.cssText = v;
      else if (v === null) el.removeAttribute(name);
      else el.setAttribute(name, v);
    };
    try {
      put(c.value);
    } catch {
      return 'name';
    }
    edits.push({ el, label: label(el), kind: 'attr', name, before: before ?? '', prio: '', now: () => el.getAttribute(name) ?? '', undo: () => put(before) });
    return null;
  };

  const handle = (r: Req) => {
    switch (r.t) {
      case 'want':
        want = r;
        return answer(true);
      case 'mark':
        markKey = r.key;
        return sendMark();
      case 'pick':
        return pick(r.on);
      case 'up': {
        const el = byId(r.key);
        return el ? send({ t: 'up', key: r.key, up: up(el) }) : undefined;
      }
      case 'change': {
        const why = change(r.change);
        if (why) send({ t: 'refused', why });
        answer(false);
        return sendEdits();
      }
      case 'undo':
        edits.pop()?.undo();
        answer(false);
        return sendEdits();
      case 'reset':
        while (edits.length) edits.pop()!.undo();
        answer(false);
        return sendEdits();
      case 'clear':
        logs = [];
        return send({ t: 'log', list: logs });
      case 'stop':
        return detach();
    }
  };

  const log = (level: ConsoleLevel, text: string) => {
    if (!emit) return;
    logs = [...logs, { level, text, at: Date.now() }].slice(-CONSOLE_MAX);
    // gesammelt: Manche Seiten schreiben sehr viel
    if (!logTimer)
      logTimer = win.setTimeout(() => {
        logTimer = 0;
        send({ t: 'log', list: logs });
      }, 100);
  };

  const attach = (to: (e: Ev) => void) => {
    if (emit) detach();
    emit = to;
    win.addEventListener('scroll', follow, { capture: true, passive: true });
    win.addEventListener('resize', follow);
    watch.observe(doc, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'id', 'style'] });
    const root = doc.documentElement;
    send({ t: 'ready', v: INSPECT_V, root: root ? id(root) : '', open: root ? [id(root), ...(doc.body ? [id(doc.body)] : [])] : [] });
    sendEdits();
    send({ t: 'log', list: logs });
  };
  /** Slot zu: nicht mehr lesen, nicht mehr hören. Die Änderungen bleiben in der Ansicht, bis die Seite neu lädt. */
  const detach = () => {
    pick(false);
    emit = null;
    want = null;
    markKey = null;
    watch.disconnect();
    win.removeEventListener('scroll', follow, true);
    win.removeEventListener('resize', follow);
    win.clearTimeout(lazy);
    win.clearTimeout(logTimer);
    lazy = logTimer = 0;
  };

  return { handle, log, attach, detach };
}
