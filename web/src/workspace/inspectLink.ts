/**
 * A465 (F-200): Verbindung zwischen Untersuchen-Slot und Seite. Seiten vom selben Ursprung liest E-Sources direkt, fremde
 * über die Chrome-Erweiterung: Der Slot schickt dem Rahmen einen eigenen Kanal (MessagePort), nur die Erweiterung hebt ihn
 * auf. Was darüber kommt, gilt trotzdem als fremd (ohne Erweiterung könnte die Seite selbst antworten): `cleanEv` prüft es.
 */
import { type ConsoleEntry, type ConsoleLevel, CONSOLE_MAX, type InspectRow } from './inspect';
import { type Agent, type Ev, type Refusal, type Req, SOURCE_MAX, createAgent } from './inspectAgent';
import { hookConsole } from './inspectConsole';
import { HELLO } from './inspectLinkNames';

export type Link = { how: 'direct' | 'ext'; send: (r: Req) => void; close: () => void };

const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const arr = (v: unknown, max: number): Record<string, unknown>[] => (Array.isArray(v) ? v.slice(0, max).filter((x): x is Record<string, unknown> => !!x && typeof x === 'object') : []);
const strs = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max).filter((x): x is string => typeof x === 'string').map((x) => x.slice(0, 200)) : []);
const LEVELS: readonly string[] = ['log', 'info', 'warn', 'error'];
const WHY: readonly string[] = ['value', 'name', 'code', 'gone'];

/** Antwort prüfen und auf das Erwartete zurechtschneiden; Unbekanntes fällt weg. */
export function cleanEv(raw: unknown): Ev | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const obj = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, unknown>) : null);
  switch (o.t) {
    case 'ready':
      return { t: 'ready', v: num(o.v), root: str(o.root, 40), open: strs(o.open, 5) };
    case 'rows':
      return {
        t: 'rows',
        rows: arr(o.rows, 20000).map((r): InspectRow => ({ key: str(r.key, 40), label: str(r.label, 300), depth: Math.max(1, Math.min(500, num(r.depth))), hasKids: r.hasKids === true, ...(r.more ? { more: str(r.more, 120) } : {}), ...(typeof r.parent === 'string' ? { parent: str(r.parent, 40) } : {}) })),
      };
    case 'hits':
      return { t: 'hits', q: str(o.q), hits: arr(o.hits, 200).map((h) => ({ key: str(h.key, 40), label: str(h.label, 300), ...(h.more ? { more: str(h.more, 120) } : {}) })) };
    case 'el': {
      const e = obj(o.el);
      if (!e) return { t: 'el', el: null };
      const cs: Record<string, string> = {};
      for (const [k, v] of Object.entries(obj(e.cs) ?? {}).slice(0, 200)) cs[k.slice(0, 80)] = str(v);
      return {
        t: 'el',
        el: {
          key: str(e.key, 40), label: str(e.label, 300), cs, w: num(e.w), h: num(e.h), chain: strs(e.chain, 500), hasText: e.hasText === true,
          texts: arr(e.texts, 30).map((x) => ({ index: num(x.index), value: str(x.value, 100000) })),
          attrs: arr(e.attrs, 60).map((x) => ({ name: str(x.name, 200), value: str(x.value, 100000) })),
          own: strs(e.own, 100), hidden: e.hidden === true,
        },
      };
    }
    case 'source':
      return { t: 'source', text: str(o.text, SOURCE_MAX), cut: o.cut === true };
    case 'mark': {
      const m = obj(o.mark);
      return { t: 'mark', mark: m ? { key: str(m.key, 40), label: str(m.label, 300), x: num(m.x), y: num(m.y), w: num(m.w), h: num(m.h) } : null };
    }
    case 'picked':
      return { t: 'picked', key: str(o.key, 40), label: str(o.label, 300), up: strs(o.up, 500) };
    case 'up':
      return { t: 'up', key: str(o.key, 40), up: strs(o.up, 500) };
    case 'pickEnd':
      return { t: 'pickEnd' };
    case 'edits': {
      const e = obj(o.edits);
      return { t: 'edits', edits: { n: num(e?.n), css: str(e?.css, 200000) } };
    }
    case 'refused':
      return WHY.includes(o.why as string) ? { t: 'refused', why: o.why as Refusal } : null;
    case 'log':
      return { t: 'log', list: arr(o.list, CONSOLE_MAX).filter((l) => LEVELS.includes(l.level as string)).map((l): ConsoleEntry => ({ level: l.level as ConsoleLevel, text: str(l.text, 5000), at: num(l.at) })) };
    default:
      return null;
  }
}

/** Zugriff auf das Dokument der Seite – null bei fremdem Ursprung (der Browser verweigert ihn). */
export function docOf(f: HTMLIFrameElement | null): Document | null {
  try {
    const d = f?.contentDocument;
    return d && d.documentElement ? d : null;
  } catch {
    return null;
  }
}

/** Ein Leser je Seite: Änderungen und Konsole bleiben, wenn der Slot zu- und wieder aufgeht. */
const agents = new WeakMap<Document, Agent>();

export function linkDirect(doc: Document, on: (e: Ev) => void): Link | null {
  const win = doc.defaultView;
  if (!win) return null;
  const a = agents.get(doc) ?? createAgent(doc, win);
  agents.set(doc, a);
  const off = hookConsole(win, a.log);
  a.attach(on);
  return {
    how: 'direct',
    send: a.handle,
    close: () => {
      off();
      a.detach();
    },
  };
}

/** Kanal zur Erweiterung in diesem Rahmen; `on` meldet sich mit „ready“, sobald sie antwortet. */
export function linkExt(frame: HTMLIFrameElement, on: (e: Ev) => void): Link | null {
  const to = frame.contentWindow;
  if (!to) return null;
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = (e) => {
    const ev = cleanEv(e.data);
    if (ev) on(ev);
  };
  // `*`: Im Portal kann inzwischen eine andere Adresse offen sein; die Nachricht enthält nichts außer dem Kanal
  to.postMessage({ es: HELLO }, '*', [port2]);
  return {
    how: 'ext',
    send: (r) => port1.postMessage(r),
    close: () => {
      port1.postMessage({ t: 'stop' } satisfies Req);
      port1.onmessage = null;
      // erst nach dem Abschicken von „stop“ zumachen
      window.setTimeout(() => port1.close(), 200);
    },
  };
}
