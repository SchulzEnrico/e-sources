/**
 * V210 (F-200 Stufe 2 – Untersuchen, Doc V210 Option B): Untersuchen-Slot rechts neben der Seite im Portal.
 * Rad „Ansicht“: Elemente · Stile · Quelltext · Konsole (U3). Nur lesen (U4): Die Seite wird nicht verändert; für
 * „Element wählen“ hört der Slot kurz auf Zeiger und Klick der Seite, für die Konsole schreibt er mit.
 * Geht nur bei Seiten vom selben Ursprung (Same-Origin); sonst Hinweis am Ort mit „Eigener Tab“ bzw. „Über Umleitung
 * laden“ für eigene lokale Seiten (U5, U7). Tastatur: Baum nach WAI-ARIA, Kante mit Pfeil links/rechts, Esc schließt.
 */
import { type KeyboardEvent, type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as I from '../workspace/inspect';
import { INSPECT_TEXT as T } from '../workspace/terms';
import { ModeWheel } from './ModeWheel';
import { FIXED_TEXT } from '../workspace/terms';
import { useNoticeTimer } from './useNoticeTimer';

type Frame = HTMLIFrameElement | null;

/** Konsole je Seite (Fenster): bleibt beim Wechsel der Ansicht erhalten. */
const LOGS = new WeakMap<Window, { list: I.ConsoleEntry[]; subs: Set<() => void> }>();
const HOOKED = '__esInspectHooked';

function hookConsole(win: Window) {
  let rec = LOGS.get(win);
  if (!rec) {
    rec = { list: [], subs: new Set() };
    LOGS.set(win, rec);
  }
  const r = rec;
  const w = win as Window & { [HOOKED]?: boolean; console: Console };
  if (w[HOOKED]) return r;
  w[HOOKED] = true;
  const add = (level: I.ConsoleLevel, args: unknown[]) => {
    r.list = I.pushEntry(r.list, level, args, Date.now());
    r.subs.forEach((f) => f());
  };
  for (const level of ['log', 'info', 'warn', 'error'] as const) {
    const orig = w.console[level];
    // nur mitschreiben – die Seite merkt nichts, die Ausgabe geht weiter an die Konsole des Browsers
    w.console[level] = function (...args: unknown[]) {
      try {
        add(level, args);
      } catch {
        /* Mitschreiben darf die Seite nie stören */
      }
      return orig.apply(this, args);
    };
  }
  win.addEventListener('error', (e) => add('error', [e.message || 'Fehler', e.filename ? `(${e.filename}:${e.lineno})` : '']));
  win.addEventListener('unhandledrejection', (e) => add('error', ['Unbehandelte Ablehnung:', (e as PromiseRejectionEvent).reason]));
  return r;
}

/** Zugriff auf das Dokument der Seite – null bei fremdem Ursprung (der Browser verweigert ihn). */
function docOf(f: Frame): Document | null {
  try {
    const d = f?.contentDocument;
    return d && d.documentElement ? d : null;
  } catch {
    return null;
  }
}

function elByKey(doc: Document, key: string): Element | null {
  const parts = key.split('.').map(Number);
  let el: Element | null = doc.documentElement;
  for (let i = 1; i < parts.length && el; i++) el = el.children[parts[i]] ?? null;
  return el;
}

function keyOf(el: Element): string | null {
  const doc = el.ownerDocument;
  const path: number[] = [];
  let cur: Element | null = el;
  while (cur && cur !== doc.documentElement) {
    const parent: Element | null = cur.parentElement;
    if (!parent) return null;
    path.unshift(Array.prototype.indexOf.call(parent.children, cur));
    cur = parent;
  }
  return cur ? ['0', ...path].join('.') : null;
}

const labelOf = (el: Element) => I.nodeLabel(el.tagName, el.id || undefined, Array.from(el.classList));

function build(el: Element, key: string, open: ReadonlySet<string>): I.InspectNode {
  const kids = el.children.length
    ? open.has(key)
      ? Array.from(el.children).map((c, i) => build(c, `${key}.${i}`, open))
      : [{ key: `${key}.…`, label: '', kids: [] }]
    : [];
  return { key, label: labelOf(el), kids };
}

/** Rechteck eines Elements der Seite in Bildschirm-Koordinaten (Zoom-Test und Gerät eingerechnet). */
function screenRect(f: HTMLIFrameElement, el: Element) {
  const fr = f.getBoundingClientRect();
  const s = f.offsetWidth ? fr.width / f.offsetWidth : 1;
  const r = el.getBoundingClientRect();
  return { left: fr.left + r.left * s, top: fr.top + r.top * s, width: r.width * s, height: r.height * s, w: Math.round(r.width), h: Math.round(r.height) };
}

export function Inspector(props: {
  name: string;
  view: I.InspectView;
  width: number;
  url?: string;
  /** das sichtbare iframe des Portals */
  frame: () => Frame;
  /** ändert sich, wenn die Seite neu lädt oder der Tab wechselt */
  pageKey: string;
  onView: (v: I.InspectView) => void;
  onWidth: (w: number) => void;
  onClose: (back: boolean) => void;
  onOwnTab?: () => void;
  /** V210 U5: Seite im aktiven Tab über die Umleitung laden */
  onPreview?: (to: string) => void;
  /** A464: ohne Seite – Schreibmarke in die Adresse dieses Portals */
  onAddress?: () => void;
}) {
  const box = useRef<HTMLElement>(null);
  const [gen, setGen] = useState(0);
  const [open, setOpen] = useState<Set<string>>(() => new Set(['0', '0.1']));
  const [sel, setSel] = useState<string | null>(null);
  const [focusKey, setFocusKey] = useState('0');
  const [hover, setHover] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [q, setQ] = useState('');
  const [srcQ, setSrcQ] = useState('');
  const [note, setNote] = useState('');
  const [said, setSaid] = useState('');
  // Öffnen am Ort ansagen (statt Meldung am Bildschirmrand)
  useEffect(() => {
    const t = window.setTimeout(() => setSaid(T.opened(props.name)), 300);
    return () => window.clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const noteT = useNoticeTimer();
  const tell = (text: string) => {
    noteT.stop();
    setNote(text);
    noteT.arm(() => setNote(''), 2);
  };

  // Seite neu geladen oder anderer Tab → neu lesen
  useEffect(() => {
    const f = props.frame();
    setGen((g) => g + 1);
    setSel(null);
    setHover(null);
    if (!f) return;
    const on = () => setGen((g) => g + 1);
    f.addEventListener('load', on);
    return () => f.removeEventListener('load', on);
  }, [props.pageKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const frame = props.frame();
  const doc = useMemo(() => docOf(frame), [frame, gen]); // eslint-disable-line react-hooks/exhaustive-deps
  const origin = typeof location !== 'undefined' ? location.origin : '';
  const isDev = !!import.meta.env?.DEV;
  const preview = isDev ? I.previewUrl(props.url, Number(location.port) || 2910) : undefined;

  // Konsole mitschreiben (ab dem Öffnen des Slots)
  const [logTick, setLogTick] = useState(0);
  const lastErrors = useRef(0);
  const win = doc?.defaultView ?? null;
  useEffect(() => {
    if (!win) return;
    let rec: ReturnType<typeof hookConsole> | undefined;
    try {
      rec = hookConsole(win);
    } catch {
      return;
    }
    const f = () => setLogTick((t) => t + 1);
    rec.subs.add(f);
    return () => {
      rec?.subs.delete(f);
    };
  }, [win]);
  const logs = win ? (LOGS.get(win)?.list ?? []) : [];
  const counts = I.consoleCounts(logs);
  useEffect(() => {
    // neue Fehler zurückhaltend ansagen (gesammelt, nicht jeder einzeln)
    const n = counts.errors - lastErrors.current;
    lastErrors.current = counts.errors;
    if (n > 0) setSaid(T.newError(n));
  }, [counts.errors, logTick]);

  // ---------------------------------------------------------------- Elemente
  const rows = useMemo(() => {
    if (!doc) return [];
    return I.treeRows([build(doc.documentElement, '0', open)], open);
  }, [doc, open, gen]); // eslint-disable-line react-hooks/exhaustive-deps
  const hits = useMemo(() => {
    if (!doc || !q.trim()) return [];
    try {
      const sel = q.trim();
      const list = /^[.#\w[\-:]/.test(sel) ? Array.from(doc.querySelectorAll(sel)) : [];
      return list.slice(0, 200).map((el) => ({ key: keyOf(el), label: labelOf(el) })).filter((h): h is { key: string; label: string } => !!h.key);
    } catch {
      return [];
    }
  }, [doc, q, gen]); // eslint-disable-line react-hooks/exhaustive-deps
  const choose = useCallback((key: string, say = true) => {
    setSel(key);
    setFocusKey(key);
    setOpen((o) => new Set([...o, ...I.ancestorsOf(key)]));
    if (say && doc) {
      const el = elByKey(doc, key);
      if (el) setSaid(T.picked(labelOf(el)));
    }
  }, [doc]);

  // Rahmen über dem Element in der Seite (Zeiger, gewähltes Element)
  const markKey = hover ?? sel;
  const mark = useMemo(() => {
    if (!doc || !frame || !markKey) return null;
    const el = elByKey(doc, markKey);
    if (!el) return null;
    return { ...screenRect(frame, el), label: labelOf(el) };
  }, [doc, frame, markKey, gen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Element wählen: Zeiger und Klick der Seite abfangen, solange gewählt wird
  useEffect(() => {
    if (!picking || !doc) return;
    const move = (e: Event) => {
      const t = e.target as Element | null;
      if (t && t.nodeType === 1) setHover(keyOf(t));
    };
    const click = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      const t = e.target as Element | null;
      const k = t && t.nodeType === 1 ? keyOf(t) : null;
      setPicking(false);
      setHover(null);
      if (k) {
        choose(k);
        if (props.view !== 'elements' && props.view !== 'styles') props.onView('elements');
      }
    };
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPicking(false);
        setHover(null);
      }
    };
    doc.addEventListener('mouseover', move, true);
    doc.addEventListener('click', click, true);
    doc.addEventListener('keydown', key, true);
    window.addEventListener('keydown', key, true);
    return () => {
      doc.removeEventListener('mouseover', move, true);
      doc.removeEventListener('click', click, true);
      doc.removeEventListener('keydown', key, true);
      window.removeEventListener('keydown', key, true);
    };
  }, [picking, doc, choose]); // eslint-disable-line react-hooks/exhaustive-deps

  const treeRef = useRef<HTMLUListElement>(null);
  const onTreeKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      choose(focusKey);
      return;
    }
    const r = I.treeKey(rows, focusKey, e.key, open);
    if (!r) return;
    e.preventDefault();
    if (r.toggle) {
      const k = r.toggle;
      setOpen((o) => {
        const n = new Set(o);
        if (n.has(k)) n.delete(k);
        else n.add(k);
        return n;
      });
    }
    setFocusKey(r.focus);
    setHover(r.focus);
  };
  useEffect(() => {
    const el = treeRef.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(focusKey)}"]`);
    if (el && treeRef.current?.contains(document.activeElement)) el.focus({ preventScroll: false });
  }, [focusKey]);

  // ---------------------------------------------------------------- Stile
  const style = useMemo(() => {
    if (!doc || !sel) return null;
    const el = elByKey(doc, sel);
    const view = doc.defaultView;
    if (!el || !view) return null;
    const cs = view.getComputedStyle(el);
    const rec: Record<string, string> = {};
    const keys = [...I.STYLE_KEYS, ...['margin', 'padding'].flatMap((p) => ['top', 'right', 'bottom', 'left'].map((s) => `${p}-${s}`)), ...['top', 'right', 'bottom', 'left'].map((s) => `border-${s}-width`)];
    for (const k of keys) rec[k] = cs.getPropertyValue(k);
    const r = el.getBoundingClientRect();
    const chain: string[] = [];
    for (let c: Element | null = el; c; c = c.parentElement) chain.push(view.getComputedStyle(c).backgroundColor);
    const fg = I.parseColor(cs.color);
    const bg = I.effectiveBackground(chain);
    const ratio = fg ? I.contrastRatio(fg, bg) : null;
    const large = I.isLargeText(parseFloat(cs.fontSize) || 16, parseInt(cs.fontWeight, 10) || 400);
    const hasText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? '').trim());
    return { label: labelOf(el), box: I.boxModel(rec, { w: r.width, h: r.height }), rows: I.styleRows(rec), fg, bg, ratio, large, hasText };
  }, [doc, sel, gen]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------------------------------------------------------------- Quelltext
  const MAX_LINES = 3000;
  const source = useMemo(() => {
    if (!doc || props.view !== 'source') return '';
    const dt = doc.doctype ? `<!DOCTYPE ${doc.doctype.name}>\n` : '';
    return dt + doc.documentElement.outerHTML;
  }, [doc, props.view, gen]); // eslint-disable-line react-hooks/exhaustive-deps
  const lines = useMemo(() => I.sourceLines(source, srcQ, MAX_LINES), [source, srcQ]);
  const copySource = () => {
    try {
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(source).then(() => tell(T.copied), () => tell(T.copyFailed));
      else tell(T.copyFailed);
    } catch {
      tell(T.copyFailed);
    }
  };

  // ---------------------------------------------------------------- Kante (Breite)
  const drag = useRef<{ x: number; w: number; total: number } | null>(null);
  const edgeDown = (e: PointerEvent<HTMLDivElement>) => {
    const sec = box.current?.parentElement;
    if (!sec) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, w: props.width, total: sec.getBoundingClientRect().width };
  };
  const edgeMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || !d.total) return;
    props.onWidth(I.clampInspectW(d.w + (d.x - e.clientX) / d.total));
  };
  const edgeKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowLeft' ? I.INSPECT_W.step : e.key === 'ArrowRight' ? -I.INSPECT_W.step : e.key === 'Home' ? 1 : e.key === 'End' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    props.onWidth(I.clampInspectW(props.width + step));
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    if (picking) {
      setPicking(false);
      setHover(null);
      return;
    }
    props.onClose(true);
  };

  const options = I.INSPECT_VIEWS.map((v) => ({ id: v, name: T.views[v], hint: T.viewHints[v] }));
  const pct = Math.round(props.width * 100);

  const body = () => {
    if (!props.url)
      return (
        <div className="insp__blocked" role="group" aria-label={T.noPage}>
          <p><strong>{T.noPage}</strong></p>
          <p>{T.noPageHow}</p>
          {props.onAddress && (
            <p className="insp__btns">
              <button type="button" onClick={props.onAddress}>{T.toAddress}</button>
            </p>
          )}
          <p className="insp__muted">{T.noPageWhich}</p>
        </div>
      );
    if (!doc) {
      if (I.sameOrigin(props.url, origin)) return <p className="insp__empty">{T.loading}</p>;
      return (
        <div className="insp__blocked" role="group" aria-label={T.blockedHead}>
          <p><strong>{T.blockedHead}</strong></p>
          {preview ? <p>{T.previewWhy}</p> : <p>{T.blockedWhy}</p>}
          <p className="insp__btns">
            {preview && props.onPreview && (
              <button type="button" onClick={() => props.onPreview?.(preview)} title={T.previewTitle(preview)}>
                {T.preview}
              </button>
            )}
            {props.onOwnTab && (
              <button type="button" onClick={props.onOwnTab}>
                {FIXED_TEXT.ownTab}
              </button>
            )}
          </p>
          {!preview && <p className="insp__muted">{T.blockedOwn}</p>}
        </div>
      );
    }
    if (props.view === 'elements') {
      const shown = q.trim() ? hits : null;
      return (
        <>
          <div className="insp__tools">
            <button type="button" aria-pressed={picking} onClick={() => { setPicking((p) => !p); setHover(null); }} title={T.pickTitle}>
              ⌖︎ {T.pick}
            </button>
            <label className="insp__search">
              <span className="sr-only">{T.searchTree}</span>
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.searchTree} />
            </label>
          </div>
          {picking && <p className="insp__note" role="status">{T.pickOn}</p>}
          {shown ? (
            <ul className="insp__hits" aria-label={T.hits(shown.length)}>
              {shown.length === 0 && <li className="insp__muted">{T.noHits}</li>}
              {shown.map((h) => (
                <li key={h.key}>
                  <button type="button" className={sel === h.key ? 'is-on' : undefined} onClick={() => { choose(h.key); setQ(''); }} onMouseEnter={() => setHover(h.key)} onMouseLeave={() => setHover(null)}>
                    {h.label}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="insp__tree" role="tree" aria-label={T.tree} ref={treeRef} onKeyDown={onTreeKey} onMouseLeave={() => setHover(null)}>
              {rows.map((r) => (
                <li
                  key={r.key}
                  role="treeitem"
                  data-key={r.key}
                  aria-level={r.depth}
                  aria-expanded={r.hasKids ? open.has(r.key) : undefined}
                  aria-selected={sel === r.key}
                  tabIndex={r.key === focusKey ? 0 : -1}
                  className={['insp__row', sel === r.key && 'is-on'].filter(Boolean).join(' ')}
                  style={{ paddingInlineStart: `${(r.depth - 1) * 12 + 4}px` }}
                  onMouseEnter={() => setHover(r.key)}
                  onFocus={() => setFocusKey(r.key)}
                  onClick={() => {
                    if (r.hasKids && sel === r.key) setOpen((o) => { const n = new Set(o); if (n.has(r.key)) n.delete(r.key); else n.add(r.key); return n; });
                    choose(r.key, false);
                  }}
                >
                  <span className="insp__twisty" aria-hidden="true">{r.hasKids ? (open.has(r.key) ? '▾︎' : '▸︎') : ''}</span>
                  {r.label}
                </li>
              ))}
            </ul>
          )}
        </>
      );
    }
    if (props.view === 'styles') {
      if (!style) return <p className="insp__empty">{T.noneChosen}</p>;
      const b = style.box;
      const four = (v: number[]) => v.map((n) => String(n).replace('.', ',')).join(' · ');
      const grade = style.ratio !== null ? I.contrastGrade(style.ratio, style.large) : null;
      return (
        <div className="insp__styles">
          <p className="insp__el"><strong>{style.label}</strong></p>
          <h4>{T.box}</h4>
          <dl className="insp__box">
            <dt>{T.margin}</dt><dd>{four(b.margin)} px</dd>
            <dt>{T.border}</dt><dd>{four(b.border)} px</dd>
            <dt>{T.padding}</dt><dd>{four(b.padding)} px</dd>
            <dt>{T.content}</dt><dd>{String(b.w).replace('.', ',')} × {String(b.h).replace('.', ',')} px</dd>
          </dl>
          {style.fg && style.ratio !== null && (
            <>
              <h4 title={T.contrastTitle}>{T.contrast}</h4>
              <p className={`insp__contrast insp__contrast--${grade === 'zu gering' ? 'bad' : 'ok'}`} title={T.contrastTitle}>
                <span className="insp__swatch" style={{ color: I.rgbText(style.fg), background: I.rgbText(style.bg) }} aria-hidden="true">Aa</span>
                <span>
                  {T.contrastText(style.ratio, grade ? T.gradeName[grade] : '', style.large)}
                  <br />
                  <span className="insp__muted">{T.fg} {I.rgbText(style.fg)} · {T.bg} {I.rgbText(style.bg)}{style.hasText ? '' : FIXED_TEXT.noOwnText}</span>
                </span>
              </p>
            </>
          )}
          <h4>{T.styles}</h4>
          <dl className="insp__css">
            {style.rows.map((r) => (
              <div key={r.key}>
                <dt>{r.key}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
          <p className="insp__muted">{T.readOnly}</p>
        </div>
      );
    }
    if (props.view === 'source') {
      const total = source.split('\n').length;
      return (
        <>
          <div className="insp__tools">
            <label className="insp__search">
              <span className="sr-only">{T.searchSource}</span>
              <input type="search" value={srcQ} onChange={(e) => setSrcQ(e.target.value)} placeholder={T.searchSource} />
            </label>
            <button type="button" onClick={copySource}>{T.copy}</button>
            <span className={note ? 'insp__note' : 'sr-only'} role="status" aria-live="polite">{note}</span>
          </div>
          <p className="insp__muted">{srcQ.trim() ? T.hits(lines.length) : T.sourceNote}{!srcQ.trim() && total > MAX_LINES ? ` ${T.cut(MAX_LINES)}` : ''}</p>
          <ol className="insp__src" tabIndex={0} aria-label={T.source}>
            {lines.map((l) => (
              <li key={l.n} value={l.n}><code>{l.text || ' '}</code></li>
            ))}
          </ol>
        </>
      );
    }
    return (
      <>
        <div className="insp__tools">
          <span className="insp__counts">{counts.errors} Fehler · {counts.warnings} {counts.warnings === 1 ? 'Warnung' : 'Warnungen'}</span>
          <button type="button" onClick={() => { const rec = win && LOGS.get(win); if (rec) { rec.list = []; lastErrors.current = 0; setLogTick((t) => t + 1); } }}>{T.clear}</button>
        </div>
        {logs.length === 0 ? (
          <p className="insp__empty">{T.consoleEmpty}</p>
        ) : (
          <ol className="insp__log" tabIndex={0} aria-label={T.console}>
            {logs.map((l, i) => (
              <li key={i} className={`insp__log--${l.level}`}>
                <span className="insp__lvl">{T.levels[l.level]}</span> <code>{l.text}</code>
              </li>
            ))}
          </ol>
        )}
      </>
    );
  };

  return (
    <aside ref={box} className="insp" style={{ width: `${pct}%` }} aria-label={T.slot(props.name)} onKeyDown={onKey}>
      <div
        className="insp__edge"
        role="separator"
        aria-orientation="vertical"
        aria-label={T.edge}
        aria-valuemin={Math.round(I.INSPECT_W.min * 100)}
        aria-valuemax={Math.round(I.INSPECT_W.max * 100)}
        aria-valuenow={pct}
        aria-valuetext={`${pct} %`}
        title={T.edgeTitle}
        tabIndex={0}
        onPointerDown={edgeDown}
        onPointerMove={edgeMove}
        onPointerUp={() => (drag.current = null)}
        onKeyDown={edgeKey}
      />
      <div className="insp__head">
        <button type="button" className="insp__close" onClick={() => props.onClose(true)} title={T.closeTitle} aria-label={T.closeTitle}>
          ✕︎
        </button>
        <strong className="insp__title" title={props.url}>{T.slot(props.name)}</strong>
        <ModeWheel label={T.wheel} options={options} value={props.view} onChange={(id) => I.isInspectView(id) && props.onView(id)} className="insp__wheel" />
      </div>
      <p className="insp__hint">{T.viewHints[props.view]}</p>
      <div className="insp__body">{body()}</div>
      <span className="sr-only" role="status" aria-live="polite">{said}</span>
      {mark && (
        <div className="insp__mark" aria-hidden="true" style={{ left: mark.left, top: mark.top, width: mark.width, height: mark.height }}>
          <span className="insp__marklbl">{mark.label} · {mark.w} × {mark.h}</span>
        </div>
      )}
    </aside>
  );
}
