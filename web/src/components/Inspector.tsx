/**
 * V210 (F-200 Stufe 2 – Untersuchen, Doc V210 Option B): Untersuchen-Slot rechts neben der Seite im Portal.
 * Rad „Ansicht“: Elemente · Stile · Ändern · Quelltext · Konsole (U3, „Ändern“ seit A465).
 * A465 (Doc A464 Weg B): Der Slot sieht die Seite nicht selbst an, er fragt den Leser (`inspectAgent.ts`) – bei Seiten vom
 * selben Ursprung direkt, bei fremden über die Chrome-Erweiterung (`inspectLink.ts`). Fehlt sie, steht hier die Anleitung.
 * Tastatur: Baum nach WAI-ARIA, Kante mit Pfeil links/rechts, Esc schließt.
 */
import { type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { type Tok, highlight, labelToks } from '../workspace/highlight';
import * as I from '../workspace/inspect';
import { type Change, type Edits, type ElInfo, type Ev, type Mark, EDIT_STYLES, INSPECT_V } from '../workspace/inspectAgent';
import { type Link, docOf, linkDirect, linkExt } from '../workspace/inspectLink';
import { HERE } from '../workspace/inspectLinkNames';
import { INSPECT_TEXT as T } from '../workspace/terms';
import { ModeWheel } from './ModeWheel';
import { FIXED_TEXT, WEB_PAGE_TEXT } from '../workspace/terms';
import { focusQuiet } from './Tooltip';
import { useNoticeTimer } from './useNoticeTimer';

type Frame = HTMLIFrameElement | null;

/** Eingefärbter Code (A466) – immer als Text, Farben (#rrggbb) mit einem Farbfeld davor. */
function Code({ toks }: { toks: readonly Tok[] }) {
  return (
    <>
      {toks.map((x, i) =>
        x.k ? (
          <span key={i} className={`hl-${x.k}`}>
            {x.k === 'col' && <i className="hl-dot" style={{ background: x.t }} aria-hidden="true" />}
            {x.t}
          </span>
        ) : (
          x.t
        ),
      )}
    </>
  );
}
/** `wait` = Verbindung läuft, `none` = fremde Seite ohne Antwort, `old` = Erweiterung passt nicht zu dieser Fassung */
type State = 'wait' | 'ready' | 'none' | 'old';

/** Hat die Erweiterung in diesem Fenster schon einmal geantwortet? Dann liegt es an der Seite, nicht an der Erweiterung. */
let extSeen = false;
/** So lange wartet der Slot auf die Erweiterung, bevor er die Anleitung zeigt. */
const EXT_WAIT = 1500;

/** Rechteck aus der Seite in Bildschirm-Koordinaten (Zoom-Test und Gerät eingerechnet). */
function screenRect(f: HTMLIFrameElement, m: Mark) {
  const fr = f.getBoundingClientRect();
  const s = f.offsetWidth ? fr.width / f.offsetWidth : 1;
  // Was aus dem Portal herausragt, wird abgeschnitten – sonst läge der Rahmen über den Nachbarn
  const l = Math.max(fr.left, fr.left + m.x * s);
  const t = Math.max(fr.top, fr.top + m.y * s);
  const r = Math.min(fr.right, fr.left + (m.x + m.w) * s);
  const b = Math.min(fr.bottom, fr.top + (m.y + m.h) * s);
  // Ohne Fläche (z. B. `meta` im Kopf der Seite) gibt es nichts zu umranden; der Slot sagt es in Worten
  return r < l || b < t || (!m.w && !m.h) ? null : { left: l, top: t, width: r - l, height: b - t, w: Math.round(m.w), h: Math.round(m.h), label: m.label, at: I.markLabelAt(t - fr.top, fr.bottom - b), space: { '--mark-l': `${l - fr.left}px`, '--mark-r': `${fr.right - l}px` } as CSSProperties };
}

/** Ein Feld unter „Ändern“: Enter oder Verlassen übernimmt, Esc nimmt die Eingabe zurück. */
function EditField({ name, label, value, area, own, onSet }: { name: string; label?: string; value: string; area?: boolean; own?: boolean; onSet: (v: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  // Neuer Stand aus der Seite (auch nach Rückgängig oder Ablehnung): Entwurf verwerfen
  useEffect(() => setDraft(null), [value]);
  const done = () => {
    if (draft !== null && draft !== value) onSet(draft);
    setDraft(null);
  };
  const shared = {
    value: draft ?? value,
    onBlur: done,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !(area && e.shiftKey)) {
        e.preventDefault();
        done();
      } else if (e.key === 'Escape' && draft !== null && draft !== value) {
        e.stopPropagation();
        setDraft(null);
      }
    },
  };
  return (
    <label className={own ? 'insp__field is-own' : 'insp__field'}>
      <span>{label ?? name}{own && <span className="sr-only"> {T.changed}</span>}</span>
      {area ? (
        <textarea rows={Math.min(5, Math.max(1, Math.ceil((draft ?? value).length / 40)))} {...shared} onChange={(e) => setDraft(e.target.value)} />
      ) : (
        <input type="text" spellCheck={false} autoCapitalize="off" autoComplete="off" {...shared} onChange={(e) => setDraft(e.target.value)} />
      )}
    </label>
  );
}

/** Neue Eigenschaft oder neues Attribut: Name und Wert, dann „Setzen“. */
function EditNew({ what, onSet }: { what: string; onSet: (name: string, value: string) => void }) {
  const [n, setN] = useState('');
  const [v, setV] = useState('');
  const first = useRef<HTMLInputElement>(null);
  return (
    <form
      className="insp__new"
      onSubmit={(e) => {
        e.preventDefault();
        if (!n.trim()) return;
        onSet(n, v);
        setN('');
        setV('');
        // „Setzen“ sperrt sich danach selbst (Lehre 375)
        first.current?.focus();
      }}
    >
      <input ref={first} type="text" value={n} onChange={(e) => setN(e.target.value)} placeholder={what} aria-label={what} spellCheck={false} autoCapitalize="off" autoComplete="off" />
      <input type="text" value={v} onChange={(e) => setV(e.target.value)} placeholder={T.value} aria-label={T.valueOf(what)} spellCheck={false} autoCapitalize="off" autoComplete="off" />
      <button type="submit" disabled={!n.trim()}>{T.set}</button>
    </form>
  );
}

export function Inspector(props: {
  name: string;
  view: I.InspectView;
  /** A467: Ort – `inside` im Portal (Breite, Kante, X), sonst füllt es den eigenen Slot bzw. das Fenster */
  at: 'slot' | 'inside' | 'float';
  /** A467: Rad „Ort“ und der Hinweis dazu */
  place?: ReactNode;
  placeNote?: ReactNode;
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
  /** A479 (F-80): fremde Seite in der Desktop-App – sie hat ihre eigenen Entwicklerwerkzeuge */
  onTools?: () => void;
  /** A464: ohne Seite – Schreibmarke in die Adresse dieses Portals */
  onAddress?: () => void;
}) {
  const box = useRef<HTMLElement>(null);
  const [gen, setGen] = useState(0);
  const [state, setState] = useState<State>('wait');
  const [link, setLink] = useState<Link | null>(null);
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [sel, setSel] = useState<string | null>(null);
  const [selName, setSelName] = useState('');
  const [focusKey, setFocusKey] = useState('');
  /** Dorthin rollt der Baum, sobald er die Zeile zeigt */
  const seek = useRef<string | null>(null);
  const [rows, setRows] = useState<I.InspectRow[]>([]);
  const [found, setFound] = useState<{ q: string; hits: { key: string; label: string; more?: string }[] }>({ q: '', hits: [] });
  const [el, setEl] = useState<ElInfo | null>(null);
  const [src, setSrc] = useState<{ text: string; cut: boolean }>({ text: '', cut: false });
  const [edits, setEdits] = useState<Edits>({ n: 0, css: '' });
  const [logs, setLogs] = useState<I.ConsoleEntry[]>([]);
  const [pageMark, setPageMark] = useState<Mark | null>(null);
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

  // A466 (Lehre 375): Bevor der Inhalt wechselt, geht ein Fokus darin auf das Rad „Ansicht“ – sonst landet er im
  // Adressfeld, und ein zweites Enter lädt die Seite neu
  const toWheel = () => {
    if (box.current?.querySelector('.insp__body')?.contains(document.activeElement)) focusQuiet(box.current.querySelector<HTMLElement>('.insp__wheel[role="slider"], .insp__wheel [role="slider"]'));
  };
  /** „Erneut versuchen“: Anleitung und Knopf bleiben stehen, bis eine Antwort da ist */
  const again = useRef(false);
  const retryNow = () => {
    again.current = true;
    noteT.stop();
    setNote(T.trying);
    setGen((g) => g + 1);
  };

  const isDev = !!import.meta.env?.DEV;
  const preview = isDev ? I.previewUrl(props.url, Number(location.port) || 2910) : undefined;

  const choose = useCallback((key: string, say: string) => {
    setSel(key);
    setSelName(say);
    setFocusKey(key);
    setSaid(T.picked(say));
  }, []);
  const view = useRef(props.view);
  view.current = props.view;
  const onEv = (e: Ev) => {
    switch (e.t) {
      case 'rows':
        return setRows(e.rows);
      case 'hits':
        return setFound(e);
      case 'el':
        return setEl(e.el);
      case 'source':
        return setSrc(e);
      case 'mark':
        return setPageMark(e.mark);
      case 'edits':
        return setEdits(e.edits);
      case 'log':
        return setLogs(e.list);
      case 'refused':
        return tell(T.refused[e.why]);
      case 'up':
        return setOpen((o) => new Set([...o, ...e.up]));
      case 'pickEnd':
        setPicking(false);
        return setHover(null);
      case 'picked':
        setPicking(false);
        setHover(null);
        setOpen((o) => new Set([...o, ...e.up]));
        seek.current = e.key;
        choose(e.key, e.label);
        if (view.current === 'source' || view.current === 'console') props.onView('elements');
    }
  };
  const evRef = useRef(onEv);
  evRef.current = onEv;

  // Verbindung zur Seite: neu bei anderem Tab, neuer Adresse, nach dem Laden und wenn sich die Erweiterung meldet
  useEffect(() => {
    const f = props.frame();
    if (!f) return;
    // Meldet sich die Erweiterung, steht die Verbindung schon vor dem `load` derselben Seite – dann nicht noch einmal
    let early = false;
    const again = () => setGen((g) => g + 1);
    const on = () => {
      if (!early) again();
      early = false;
    };
    const here = (e: MessageEvent) => {
      if (e.source !== f.contentWindow || (e.data as { es?: unknown } | null)?.es !== HERE) return;
      early = true;
      again();
    };
    f.addEventListener('load', on);
    window.addEventListener('message', here);
    return () => {
      f.removeEventListener('load', on);
      window.removeEventListener('message', here);
    };
  }, [props.pageKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const manual = again.current;
    again.current = false;
    if (!manual) {
      toWheel();
      setState('wait');
      setNote('');
    }
    setLink(null);
    setSel(null);
    setHover(null);
    setPicking(false);
    setEl(null);
    setPageMark(null);
    const f = props.frame();
    if (!f || !props.url) return;
    let live: Link | null = null;
    let up = false;
    const doc = docOf(f);
    const on = (e: Ev) => {
      if (e.t !== 'ready') return up ? evRef.current(e) : undefined;
      up = true;
      if (!doc) extSeen = true;
      toWheel();
      setNote('');
      if (e.v !== INSPECT_V) return setState('old');
      setOpen(new Set(e.open));
      setFocusKey(e.root);
      setState('ready');
    };
    // Leere Startseite des Rahmens: Die eigentliche Seite lädt noch, danach meldet sich `load`
    if (doc) live = doc.URL === 'about:blank' ? null : linkDirect(doc, on);
    else live = linkExt(f, on);
    setLink(live);
    const t = window.setTimeout(() => {
      if (up || doc) return;
      setState('none');
      if (manual) tell(T.tryFailed);
    }, EXT_WAIT);
    return () => {
      window.clearTimeout(t);
      live?.close();
    };
  }, [props.pageKey, gen]); // eslint-disable-line react-hooks/exhaustive-deps
  const ready = state === 'ready' && !!link;
  const send = (r: Parameters<Link['send']>[0]) => link?.send(r);

  // Was der Slot gerade zeigt, holt er sich – und bekommt es von selbst neu, wenn die Seite sich ändert
  const openKey = [...open].join(' ');
  useEffect(() => {
    if (ready) link.send({ t: 'want', view: props.view, open: [...open], q, sel });
  }, [ready, link, props.view, openKey, q, sel]); // eslint-disable-line react-hooks/exhaustive-deps
  // A466: Mit dem Baum verschwindet auch die Zeile unter dem Zeiger, ohne dass sie „verlassen“ wird
  useEffect(() => {
    setHover(null);
    // zurück im Baum: gewählte Zeile wieder zeigen
    if (props.view === 'elements') seek.current = seek.current ?? sel;
  }, [props.view]); // eslint-disable-line react-hooks/exhaustive-deps
  const markKey = hover ?? sel;
  useEffect(() => {
    if (ready && !picking) link.send({ t: 'mark', key: markKey });
  }, [ready, link, markKey, picking]);
  useEffect(() => {
    if (!ready || !picking) return;
    link.send({ t: 'pick', on: true });
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      setPicking(false);
      setHover(null);
    };
    window.addEventListener('keydown', key, true);
    return () => {
      link.send({ t: 'pick', on: false });
      window.removeEventListener('keydown', key, true);
    };
  }, [ready, link, picking]);

  const lastErrors = useRef(0);
  const counts = I.consoleCounts(logs);
  useEffect(() => {
    // neue Fehler zurückhaltend ansagen (gesammelt, nicht jeder einzeln)
    const n = counts.errors - lastErrors.current;
    lastErrors.current = counts.errors;
    if (n > 0) setSaid(T.newError(n));
  }, [counts.errors]);

  // Rahmen über dem Element in der Seite (Zeiger, gewähltes Element)
  const frame = props.frame();
  const mark = ready && frame && pageMark ? screenRect(frame, pageMark) : null;

  // Hat die Seite die Zeile mit dem Fokus entfernt, bleibt der Baum trotzdem mit Tab erreichbar
  const tabKey = rows.some((r) => r.key === focusKey) ? focusKey : rows[0]?.key;
  const treeRef = useRef<HTMLUListElement>(null);
  const takeHit = (h: { key: string; label: string }) => {
    seek.current = h.key;
    setHover(null);
    send({ t: 'up', key: h.key });
    flushSync(() => {
      choose(h.key, h.label);
      setQ('');
    });
    treeRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true });
  };
  useEffect(() => {
    const k = seek.current;
    const row = k && treeRef.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(k)}"]`);
    if (!row) return;
    seek.current = null;
    // Nach „Element wählen“ liegt der Fokus in der Seite – von dort holt ihn die Zeile, sonst bleibt er, wo er ist
    const a = document.activeElement;
    if (treeRef.current?.contains(a) || a === props.frame()) row.focus();
    else row.scrollIntoView({ block: 'nearest' });
  }, [rows, q, props.view]); // eslint-disable-line react-hooks/exhaustive-deps
  const onTreeKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      // zweites Enter nach einem Treffer: Er ist schon gewählt, der Fokus ist noch unterwegs
      if (seek.current) return;
      const r = rows.find((x) => x.key === focusKey);
      if (r) choose(r.key, r.label);
      return;
    }
    seek.current = null;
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
    if (!el) return null;
    const { cs } = el;
    const fg = I.parseColor(cs.color);
    const bg = I.effectiveBackground(el.chain);
    const large = I.isLargeText(parseFloat(cs['font-size']) || 16, parseInt(cs['font-weight'], 10) || 400);
    return { box: I.boxModel(cs, el), rows: I.styleRows(cs), fg, bg, ratio: fg ? I.contrastRatio(fg, bg) : null, large };
  }, [el]);

  // ---------------------------------------------------------------- Quelltext
  const MAX_LINES = 3000;
  const source = src.text;
  const colored = useMemo(() => highlight(source), [source]);
  const lines = useMemo(() => I.sourceLines(source, srcQ, MAX_LINES), [source, srcQ]);
  const copy = (text: string, ok: string) => {
    try {
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => tell(ok), () => tell(T.copyFailed));
      else tell(T.copyFailed);
    } catch {
      tell(T.copyFailed);
    }
  };
  const change = (c: Change) => send({ t: 'change', change: c });

  const go = (v: I.InspectView) => {
    toWheel();
    props.onView(v);
  };
  /** „Ändern …“ verschwindet mit der Ansicht „Stile“: Fokus gleich ins erste Feld */
  const toEdit = () => {
    flushSync(() => props.onView('edit'));
    focusQuiet(box.current?.querySelector<HTMLElement>('.insp__field :is(input, textarea)') ?? null);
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
  const inside = props.at === 'inside';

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
    if (props.onTools)
      return (
        <div className="insp__blocked" role="group" aria-label={WEB_PAGE_TEXT.inspectHead}>
          <p><strong>{WEB_PAGE_TEXT.inspectHead}</strong></p>
          <p>{WEB_PAGE_TEXT.inspectWhy}</p>
          <p className="insp__btns">
            <button type="button" onClick={props.onTools}>{WEB_PAGE_TEXT.inspect}</button>
          </p>
        </div>
      );
    if (state === 'old')
      return (
        <div className="insp__blocked" role="group" aria-label={T.oldHead}>
          <p><strong>{T.oldHead}</strong></p>
          <p>{T.oldHow}</p>
        </div>
      );
    if (!ready) {
      if (state === 'wait') return <p className="insp__empty">{T.loading}</p>;
      const own = props.onOwnTab && (
        <button type="button" onClick={props.onOwnTab}>
          {FIXED_TEXT.ownTab}
        </button>
      );
      if (preview)
        return (
          <div className="insp__blocked" role="group" aria-label={T.blockedHead}>
            <p><strong>{T.blockedHead}</strong></p>
            <p>{T.previewWhy}</p>
            <p className="insp__btns">
              {props.onPreview && (
                <button type="button" onClick={() => props.onPreview?.(preview)} title={T.previewTitle(preview)}>
                  {T.preview}
                </button>
              )}
              {own}
            </p>
          </div>
        );
      const retry = <button type="button" onClick={retryNow}>{T.retry}</button>;
      const tried = <p className={note ? 'insp__note' : 'sr-only'} role="status">{note}</p>;
      if (extSeen)
        return (
          <div className="insp__blocked" role="group" aria-label={T.silentHead}>
            <p><strong>{T.silentHead}</strong></p>
            <p>{T.silentWhy}</p>
            <p className="insp__btns">{retry}{own}</p>
            {tried}
          </div>
        );
      return (
        <div className="insp__blocked" role="group" aria-label={T.extHead}>
          <p><strong>{T.extHead}</strong></p>
          <p>{T.extWhy}</p>
          <ol className="insp__steps">
            {T.extSteps.map((x) => <li key={x}>{x}</li>)}
          </ol>
          <p>{T.extSafe}</p>
          <p className="insp__btns">{retry}{own}</p>
          {tried}
          <p className="insp__muted">{T.blockedOwn}</p>
        </div>
      );
    }
    if (props.view === 'elements') {
      const shown = q.trim() ? (found.q === q ? found.hits : []) : null;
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
          <div className="insp__chosen">
            <p className={picking ? 'insp__note' : 'insp__muted'} role="status">
              {picking ? T.pickOn : !sel ? T.chooseHow : pageMark && pageMark.key === sel && !pageMark.w && !pageMark.h ? T.unseen(selName) : T.picked(selName)}
            </p>
            <p className="insp__btns">
              <button type="button" aria-disabled={!sel || undefined} title={T.viewHints.styles} onClick={() => sel && go('styles')}>{T.views.styles}</button>
              <button type="button" aria-disabled={!sel || undefined} title={T.viewHints.edit} onClick={() => sel && go('edit')}>{T.views.edit}</button>
            </p>
          </div>
          {shown ? (
            <ul className="insp__hits" aria-label={T.hits(shown.length)}>
              {shown.length === 0 && found.q === q && <li className="insp__muted">{T.noHits}</li>}
              {shown.map((h) => (
                <li key={h.key}>
                  <button type="button" className={sel === h.key ? 'is-on' : undefined} onClick={() => takeHit(h)} onMouseEnter={() => setHover(h.key)} onMouseLeave={() => setHover(null)}>
                    <Code toks={labelToks(h.label)} />{h.more && <span className="insp__more"> {h.more}</span>}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="insp__tree" role="tree" aria-label={T.tree} ref={treeRef} onKeyDown={onTreeKey} onMouseLeave={() => setHover(null)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHover(null)}>
              {rows.map((r) => (
                <li
                  key={r.key}
                  role="treeitem"
                  data-key={r.key}
                  aria-level={r.depth}
                  aria-expanded={r.hasKids ? open.has(r.key) : undefined}
                  aria-selected={sel === r.key}
                  tabIndex={r.key === tabKey ? 0 : -1}
                  className={['insp__row', sel === r.key && 'is-on'].filter(Boolean).join(' ')}
                  style={{ paddingInlineStart: `${(r.depth - 1) * 12 + 4}px` }}
                  onMouseEnter={() => setHover(r.key)}
                  onFocus={() => !seek.current && setFocusKey(r.key)}
                  onClick={() => {
                    if (r.hasKids && sel === r.key) setOpen((o) => { const n = new Set(o); if (n.has(r.key)) n.delete(r.key); else n.add(r.key); return n; });
                    choose(r.key, r.label);
                  }}
                >
                  <span className="insp__twisty" aria-hidden="true">{r.hasKids ? (open.has(r.key) ? '▾︎' : '▸︎') : ''}</span>
                  <span className="insp__name"><Code toks={labelToks(r.label)} /></span>{r.more && <span className="insp__more">{r.more}</span>}
                </li>
              ))}
            </ul>
          )}
        </>
      );
    }
    if (props.view === 'styles') {
      if (!style || !el) return <p className="insp__empty">{T.noneChosen}</p>;
      const b = style.box;
      const four = (v: number[]) => v.map((n) => String(n).replace('.', ',')).join(' · ');
      const grade = style.ratio !== null ? I.contrastGrade(style.ratio, style.large) : null;
      return (
        <div className="insp__styles">
          <p className="insp__el"><strong>{el.label}</strong></p>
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
                  <span className="insp__muted">{T.fg} {I.rgbText(style.fg)} · {T.bg} {I.rgbText(style.bg)}{el.hasText ? '' : FIXED_TEXT.noOwnText}</span>
                </span>
              </p>
            </>
          )}
          <h4>{T.styles}</h4>
          <dl className="insp__css">
            {style.rows.map((r) => (
              <div key={r.key}>
                <dt className="hl-prop">{r.key}</dt>
                <dd>{highlight(r.value, 'css-value').map((toks, i) => <Code key={i} toks={toks} />)}</dd>
              </div>
            ))}
          </dl>
          <p className="insp__btns"><button type="button" onClick={toEdit}>{T.toEdit}</button></p>
        </div>
      );
    }
    if (props.view === 'edit') {
      const props2 = el ? [...EDIT_STYLES, ...el.own.filter((k) => !(EDIT_STYLES as readonly string[]).includes(k))] : [];
      return (
        <div className="insp__styles insp__edit">
          <div className="insp__top">
          <div className="insp__tools">
            <button type="button" aria-pressed={picking} onClick={() => { setPicking((p) => !p); setHover(null); }} title={T.pickTitle}>⌖︎ {T.pick}</button>
            <button type="button" aria-disabled={!edits.n || undefined} onClick={() => (edits.n ? send({ t: 'undo' }) : tell(T.noEdits))}>{T.undo}</button>
            <button type="button" aria-disabled={!edits.n || undefined} onClick={() => (edits.n ? send({ t: 'reset' }) : tell(T.noEdits))}>{T.reset}</button>
            <button type="button" aria-disabled={!edits.css || undefined} onClick={() => (edits.css ? copy(edits.css, T.cssCopied) : tell(T.noEdits))} title={T.copyCssTitle}>{T.copyCss}</button>
          </div>
          <p className={note ? 'insp__note' : 'insp__muted'} role="status">{note || (picking ? T.pickOn : T.editCount(edits.n))}</p>
          </div>
          {!el ? (
            <p className="insp__empty">{T.noneChosen}</p>
          ) : (
            // `key`: anderes Element = neue Felder, damit kein Entwurf mitwandert
            <div key={el.key}>
              <p className="insp__el"><strong>{el.label}</strong></p>
              <p className="insp__btns">
                <button type="button" aria-pressed={el.hidden} onClick={() => change({ kind: 'hide', key: el.key })}>{T.hide}</button>
              </p>
              {el.texts.length > 0 && (
                <>
                  <h4>{T.text}</h4>
                  {el.texts.map((x, i) => (
                    <EditField key={x.index} name={T.textNo(i + 1, el.texts.length)} value={x.value} area onSet={(value) => change({ kind: 'text', key: el.key, index: x.index, value })} />
                  ))}
                </>
              )}
              <h4>{T.views.styles}</h4>
              {props2.map((k) => (
                <EditField key={k} name={k} value={el.cs[k] ?? ''} own={el.own.includes(k)} onSet={(value) => change({ kind: 'style', key: el.key, prop: k, value })} />
              ))}
              <EditNew what={T.newProp} onSet={(prop, value) => change({ kind: 'style', key: el.key, prop, value })} />
              <h4>{T.attrs}</h4>
              {el.attrs.map((a) => (
                <EditField key={a.name} name={a.name} value={a.value} onSet={(value) => change({ kind: 'attr', key: el.key, name: a.name, value })} />
              ))}
              <EditNew what={T.newAttr} onSet={(name, value) => change({ kind: 'attr', key: el.key, name, value })} />
            </div>
          )}
          <p className="insp__muted">{T.editOnly}</p>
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
            <button type="button" onClick={() => copy(source, T.copied)}>{T.copy}</button>
            <span className={note ? 'insp__note' : 'sr-only'} role="status" aria-live="polite">{note}</span>
          </div>
          <p className="insp__muted">{srcQ.trim() ? T.hits(lines.length) : T.sourceNote}{!srcQ.trim() && (total > MAX_LINES || src.cut) ? ` ${T.cut(Math.min(total, MAX_LINES))}` : ''}</p>
          <ol className="insp__src" tabIndex={0} aria-label={T.source}>
            {lines.map((l) => (
              <li key={l.n} value={l.n}><code>{l.text ? <Code toks={colored[l.n - 1] ?? [{ t: l.text }]} /> : ' '}</code></li>
            ))}
          </ol>
        </>
      );
    }
    return (
      <>
        <div className="insp__tools">
          <span className="insp__counts">{T.counts(counts.errors, counts.warnings)}</span>
          <button type="button" onClick={() => send({ t: 'clear' })}>{T.clear}</button>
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
    <aside ref={box} className={`insp insp--${props.at}`} style={inside ? { width: `${pct}%` } : undefined} aria-label={T.slot(props.name)} onKeyDown={onKey}>
      {inside && <div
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
      />}
      <div className="insp__head">
        {inside && (
          <button type="button" className="insp__close" onClick={() => props.onClose(true)} title={T.closeTitle} aria-label={T.closeTitle}>
            ✕︎
          </button>
        )}
        {/* im Fenster steht der Name schon in dessen Kopf */}
        {props.at !== 'float' && <strong className="insp__title" title={props.url}>{T.slot(props.name)}</strong>}
        <span className="insp__pick">
          <span className="insp__lbl" aria-hidden="true">{T.wheelWord}</span>
          <ModeWheel label={T.wheel} options={options} value={props.view} onChange={(id) => I.isInspectView(id) && props.onView(id)} className="insp__wheel" />
        </span>
        {props.place}
      </div>
      {props.placeNote}
      <p className="insp__hint">{T.viewHints[props.view]}</p>
      <div className="insp__body">{body()}</div>
      <span className="sr-only" role="status" aria-live="polite">{said}</span>
      {mark && (
        <div className={props.view === 'edit' ? 'insp__mark is-edit' : 'insp__mark'} aria-hidden="true" style={{ left: mark.left, top: mark.top, width: mark.width, height: mark.height, ...mark.space }}>
          <span className={`insp__marklbl is-${mark.at}`}><span className="insp__markname">{mark.label}</span><span> · {mark.w} × {mark.h}</span></span>
        </div>
      )}
    </aside>
  );
}
