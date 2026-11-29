import { TASK_STAGE_TEXT as STAGE_WORD } from '../workspace/terms';
import { useEffect, useMemo, useRef, useState, type Dispatch, type KeyboardEvent, type ReactNode } from 'react';
import type { DocFile } from '../workspace/docs';
import { sizeText } from '../workspace/docs';
import { getDoc } from '../workspace/docStore';
import { readZip, unzipEntry } from '../workspace/zipRead';
import { readDocx, type WBlock, type WordDoc, type WPara, type WRun } from '../workspace/docxRead';
import { addr, mergeAt, readXlsx, type Workbook } from '../workspace/xlsxRead';
import { saveDocx, saveXlsx, sheetNameProblem, type WordEdit } from '../workspace/docEdit';
import type { Action } from '../workspace/useWorkspace';
import { DOC_TEXT as DT } from '../workspace/terms';
import { bookCalc, cellText, showValue } from '../workspace/bookCalc';
import { MoreLine } from './MoreLine';
import { canWriteOriginal, download, saveInApp, saveOriginal, versionBlob } from './docSave';
import { ModeWheel } from './ModeWheel';
import { Icon } from './Icon';

/**
 * V189 (F-148 Stufe D1, Doc „V188 – Word und Excel im Portal“, W4–W11, W27): Dokument ansehen – Word als Blatt Papier
 * (F-232), Excel als Tabelle mit Blatt-Rad, fester Kopfzeile A, B, C und Zeilennummern, Formel der gewählten Zelle
 * unten; PDF, Bild und Text zeigt der Browser selbst. Makros laufen nie, nichts wird von außen nachgeladen; Links
 * öffnen erst auf Klick (Adresse im Tooltip).
 * V190 (D2, W23–W26): „Bearbeiten“ – in Word jeden Absatz (auch Überschrift, Listenpunkt, Tabellenzelle), in Excel
 * Zellen (Wert, Text, Datum, Formel) und Blattnamen. „Speichern“ (Strg/⌘+S) legt den neuen Stand in E-Sources ab, der
 * vorige wird Fassung (letzte 10, „Fassungen“). „Ins Original speichern“ (Chrome/Edge) bzw. „Als Datei sichern …“.
 * Meldungen stehen in der Leiste des Dokuments (am Ort).
 */
type Loaded =
  | { st: 'loading' }
  | { st: 'missing' }
  | { st: 'error'; why: string }
  | { st: 'word'; doc: WordDoc; pics: Record<string, string>; url: string }
  | { st: 'excel'; wb: Workbook; url: string }
  | { st: 'plain'; url: string; text?: string };

const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp' };
const MAX_ROWS = 1000;
const MAX_COLS = 100;
const dayTime = (iso: string) => new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Änderungen, die noch nicht gespeichert sind. */
interface Pending {
  word: Map<number, WordEdit>;
  cells: Record<string, string>;
  names: Record<number, string>;
}
const NONE: Pending = { word: new Map(), cells: {}, names: {} };
const countOf = (p: Pending) => p.word.size + Object.keys(p.cells).length + Object.keys(p.names).length;

export function DocView({ doc, onRemove, dispatch, by }: { doc: DocFile; onRemove?: () => void; dispatch?: Dispatch<Action>; by?: string }) {
  const [state, setState] = useState<Loaded>({ st: 'loading' });
  const [rev, setRev] = useState(0);
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState<Pending>(NONE);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; alert?: boolean; undo?: () => void } | null>(null);
  const [versions, setVersions] = useState(false);
  useEffect(() => {
    let alive = true;
    const urls: string[] = [];
    const make = (b: Blob) => {
      const u = URL.createObjectURL(b);
      urls.push(u);
      return u;
    };
    (async () => {
      const stored = await getDoc(doc.id);
      if (!alive) return;
      if (!stored) return setState({ st: 'missing' });
      const url = make(stored.blob);
      try {
        if (doc.kind === 'word' || doc.kind === 'excel') {
          const z = readZip(await stored.blob.arrayBuffer());
          if (doc.kind === 'word') {
            const d = await readDocx(z);
            const pics: Record<string, string> = {};
            for (const p of d.images) {
              const e = z.get(p);
              const ext = p.split('.').pop()?.toLowerCase() ?? '';
              if (e && MIME[ext]) pics[p] = make(new Blob([(await unzipEntry(e)) as BlobPart], { type: MIME[ext] }));
            }
            if (alive) setState({ st: 'word', doc: d, pics, url });
          } else {
            const wb = await readXlsx(z);
            if (alive) setState({ st: 'excel', wb, url });
          }
        } else if (doc.kind === 'text') {
          const text = (await stored.blob.slice(0, 1024 * 1024).text()) ?? '';
          if (alive) setState({ st: 'plain', url, text });
        } else if (alive) setState({ st: 'plain', url });
      } catch (e) {
        if (alive) setState({ st: 'error', why: e instanceof Error ? e.message : String(e) });
      }
    })();
    return () => {
      alive = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [doc.id, doc.kind, rev]);

  const url = 'url' in state ? state.url : undefined;
  const macros = doc.macro || (state.st === 'word' && state.doc.macros) || (state.st === 'excel' && state.wb.macros);
  const at = new Date(doc.at).toLocaleDateString('de-DE');
  const editable = !!dispatch && (state.st === 'word' || state.st === 'excel');
  const n = countOf(pending);
  const say = (text: string, extra: { alert?: boolean; undo?: () => void } = {}) => setMsg({ text, ...extra });

  const save = async () => {
    if (!dispatch || busy || !n) return;
    setBusy(true);
    try {
      const stored = await getDoc(doc.id);
      if (!stored) throw new Error(DT.missing(doc.dev));
      const bytes = new Uint8Array(await stored.blob.arrayBuffer());
      const out =
        doc.kind === 'word'
          ? await saveDocx(bytes, [...pending.word.values()])
          : await saveXlsx(
              bytes,
              Object.entries(pending.cells).map(([k, input]) => {
                const [si, a] = k.split('!');
                return { sheet: +si, a, input };
              }),
              Object.entries(pending.names).map(([si, name]) => ({ sheet: +si, name })),
              // V193 (D3): Ergebnisse der neu gerechneten Formeln gehen mit
              state.st === 'excel' && Object.keys(pending.cells).length ? bookCalc(state.wb, pending.cells, pending.names).changed : new Map(),
            );
      const r = await saveInApp(doc, out, by, dispatch);
      if (!r.ok) throw new Error(r.why);
      setPending(NONE);
      setRev((x) => x + 1);
      say(DT.saved(n, doc.kind === 'excel'));
    } catch (e) {
      say(DT.saveFailed(e instanceof Error ? e.message : String(e)), { alert: true });
    } finally {
      setBusy(false);
    }
  };
  const discard = () => {
    const was = pending;
    setPending(NONE);
    say(DT.discarded(countOf(was)), { undo: () => (setPending(was), setMsg(null)) });
  };
  const toOriginal = async () => {
    if (n) return say(DT.saveFirst, { alert: true });
    const r = await saveOriginal(doc);
    if (r.how === 'original') say(DT.toOriginalDone(doc.name));
    else if (r.how === 'download') say(DT.downloaded(doc.name));
    else if (r.why) say(DT.saveFailed(r.why), { alert: true });
  };
  const restore = async (v: { at: string }) => {
    if (!dispatch) return;
    const blob = await versionBlob(doc, v.at);
    if (!blob) return say(DT.versionGone, { alert: true });
    const r = await saveInApp(doc, blob, by, dispatch);
    if (!r.ok) return say(DT.saveFailed(r.why), { alert: true });
    setPending(NONE);
    setRev((x) => x + 1);
    say(DT.restored(dayTime(v.at)));
  };
  const getVersion = async (v: { at: string }) => {
    const blob = await versionBlob(doc, v.at);
    if (!blob) return say(DT.versionGone, { alert: true });
    const dot = doc.name.lastIndexOf('.');
    download(blob, dot > 0 ? `${doc.name.slice(0, dot)} (Fassung ${v.at.slice(0, 10)})${doc.name.slice(dot)}` : doc.name);
  };
  const onKey = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 's' && editing) {
      e.preventDefault();
      void save();
    }
  };
  const ver = [...(doc.ver ?? [])].reverse();

  return (
    <div className={`docv${editing ? ' is-editing' : ''}`} onKeyDown={onKey}>
      <div className="docv__bar">
        <Icon name="doc" size={16} />
        <span className="docv__name">{doc.name}</span>
        <span className="docv__meta">{DT.meta(DT.kinds[doc.kind] ?? '', sizeText(doc.size), at, doc.dev)}{doc.saved ? ` · ${DT.savedAt(dayTime(doc.saved), doc.savedBy)}` : ''}</span>
        <span className="grow" />
        {editable && (
          <button type="button" className="help__run" aria-pressed={editing} title={DT.editHint(doc.kind)} onClick={() => (setEditing(!editing), say(editing ? DT.editOff : DT.editOn(doc.kind)))}>
            <Icon name="pen" size={13} className="icon icon--inline" /> {DT.edit}
          </button>
        )}
        {editable && editing && (
          <>
            <button type="button" className="help__run" disabled={!n || busy} title={DT.saveHint} onClick={() => void save()}>
              <Icon name="check" size={13} className="icon icon--inline" /> {DT.save(n)}
            </button>
            <button type="button" className="help__run" disabled={!n || busy} title={DT.discardHint} onClick={discard}>
              {DT.discard}
            </button>
          </>
        )}
        {editable && (
          <button type="button" className="help__run" title={canWriteOriginal() ? DT.toOriginalHint : DT.asFileHint} onClick={() => void toOriginal()}>
            <Icon name="download" size={13} className="icon icon--inline" /> {canWriteOriginal() ? DT.toOriginal : DT.asFile}
          </button>
        )}
        {editable && (doc.ver?.length ?? 0) > 0 && (
          <button type="button" className="help__run" aria-expanded={versions} title={DT.versionsHint} onClick={() => setVersions(!versions)}>
            {DT.versions(doc.ver!.length)}
          </button>
        )}
        {url && (
          <a className="help__run docv__dl" href={url} download={doc.name} title={DT.downloadHint}>
            <Icon name="download" size={13} className="icon icon--inline" /> {DT.download(doc.kind)}
          </a>
        )}
        {onRemove && (
          <button type="button" className="help__run" title={DT.removeHint} onClick={onRemove}>
            <Icon name="trash" size={13} className="icon icon--inline" /> {DT.remove}
          </button>
        )}
      </div>
      {msg && (
        <p className="docv__msg" role={msg.alert ? 'alert' : 'status'}>
          {msg.text}
          {msg.undo && (
            <button type="button" className="note__undo" onClick={msg.undo}>
              {DT.undo}
            </button>
          )}
          <button type="button" className="sheet__msgx" aria-label={DT.close} onClick={() => setMsg(null)}>
            <Icon name="close" size={11} />
          </button>
        </p>
      )}
      {versions && ver.length > 0 && (
        <ul className="docv__vers" aria-label={DT.versionsList}>
          {ver.map((v) => (
            <li key={v.at}>
              <span>{DT.versionLine(dayTime(v.at), v.by, sizeText(v.size))}</span>
              <button type="button" className="help__run" title={DT.restoreHint} onClick={() => void restore(v)}>
                {DT.restore}
              </button>
              <button type="button" className="help__run" title={DT.versionDlHint} onClick={() => void getVersion(v)}>
                {DT.versionDl}
              </button>
            </li>
          ))}
        </ul>
      )}
      {macros && (
        <p className="docv__note" role="note">
          {DT.macros}
        </p>
      )}
      {editing && <p className="docv__note">{doc.kind === 'excel' ? DT.editExcel : DT.editWord}</p>}
      <div className="docv__body">
        {state.st === 'loading' ? (
          <p className="docv__note" role="status">
            {DT.loading}
          </p>
        ) : state.st === 'missing' ? (
          <p className="docv__note" role="status">
            {DT.missing(doc.dev)}
          </p>
        ) : state.st === 'error' ? (
          <p className="docv__note" role="alert">
            {DT.broken(state.why)}
          </p>
        ) : state.st === 'word' ? (
          <WordSheet
            d={state.doc}
            pics={state.pics}
            edit={
              editing
                ? {
                    get: (p) => pending.word.get(p.src![0])?.text,
                    set: (p, text) =>
                      setPending((x) => {
                        const word = new Map(x.word);
                        if (text === p.ed) word.delete(p.src![0]);
                        else word.set(p.src![0], { s: p.src![0], e: p.src![1], old: p.ed ?? '', text });
                        return { ...x, word };
                      }),
                  }
                : undefined
            }
          />
        ) : state.st === 'excel' ? (
          <ExcelBook wb={state.wb} editing={editing} pending={pending} setPending={setPending} say={say} />
        ) : doc.kind === 'pdf' ? (
          <iframe className="docv__frame" src={state.url} title={DT.dialog(doc.name)} />
        ) : doc.kind === 'image' ? (
          <img className="docv__img" src={state.url} alt={doc.name} />
        ) : doc.kind === 'text' ? (
          <pre className="docv__text" tabIndex={0}>{state.text}</pre>
        ) : (
          <p className="docv__note">{doc.kind === 'old' ? DT.old : DT.other}</p>
        )}
      </div>
    </div>
  );
}

// ---------- Word ----------

interface WordEditing {
  get: (p: WPara) => string | undefined;
  set: (p: WPara, text: string) => void;
}

function runs(rs: WRun[], pics: Record<string, string>): ReactNode[] {
  return rs.map((r, i) => {
    if ('br' in r) return <br key={i} />;
    if ('img' in r) return pics[r.img] ? <img key={i} className="docw__img" src={pics[r.img]} alt={r.alt ?? DT.image} /> : null;
    let n: ReactNode = r.t;
    if (r.b) n = <strong>{n}</strong>;
    if (r.i) n = <em>{n}</em>;
    if (r.u) n = <u>{n}</u>;
    if (r.href && /^https?:|^mailto:/i.test(r.href))
      n = (
        <a href={r.href} target="_blank" rel="noopener noreferrer" title={DT.link(r.href)}>
          {n}
        </a>
      );
    return <span key={i}>{n}</span>;
  });
}

/** Absatz im Bearbeiten: ein Eingabefeld mit dem Text (Format bleibt in der Datei); Enter springt weiter, Esc nimmt zurück. */
function ParaInput({ p, edit, label }: { p: WPara; edit: WordEditing; label: string }) {
  const value = edit.get(p) ?? p.ed ?? '';
  const changed = edit.get(p) !== undefined;
  const jump = (el: HTMLElement, dir: 1 | -1) => {
    const all = Array.from(el.closest('.docw')?.querySelectorAll<HTMLTextAreaElement>('textarea.docw__ed') ?? []);
    all[all.indexOf(el as HTMLTextAreaElement) + dir]?.focus();
  };
  return (
    <textarea
      className={`docw__ed${p.level ? ` docw__ed--h${Math.min(5, p.level + 1)}` : ''}${changed ? ' is-changed' : ''}`}
      value={value}
      rows={Math.max(1, Math.ceil(value.length / 90))}
      aria-label={label}
      spellCheck
      onChange={(e) => edit.set(p, e.target.value.replace(/[\r\n]+/g, ' '))}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.altKey) (e.preventDefault(), jump(e.currentTarget, e.shiftKey ? -1 : 1));
        else if (e.key === 'Escape' && changed) (e.preventDefault(), e.stopPropagation(), edit.set(p, p.ed ?? ''));
      }}
    />
  );
}

function paraBody(p: WPara, pics: Record<string, string>, edit: WordEditing | undefined, label: string): ReactNode {
  if (edit && p.src && !p.fixed) return <ParaInput p={p} edit={edit} label={label} />;
  return p.runs.length ? runs(p.runs, pics) : ' ';
}

function blocks(bs: WBlock[], pics: Record<string, string>, edit?: WordEditing): ReactNode[] {
  const out: ReactNode[] = [];
  let i = 0;
  while (i < bs.length) {
    const b = bs[i];
    if (b.k === 'p' && b.list) {
      // aufeinanderfolgende Listenpunkte gleicher Art und Tiefe zu einer Liste
      const items: ReactNode[] = [];
      const kind = b.list.ordered;
      const start = i;
      while (i < bs.length && bs[i].k === 'p' && (bs[i] as typeof b).list?.ordered === kind) {
        const p = bs[i] as typeof b;
        items.push(
          <li key={i} style={p.list!.depth ? { marginLeft: `${p.list!.depth * 1.5}em` } : undefined}>
            {paraBody(p, pics, edit, DT.listItem)}
          </li>,
        );
        i++;
      }
      out.push(kind ? <ol key={`l${start}`}>{items}</ol> : <ul key={`l${start}`}>{items}</ul>);
      continue;
    }
    if (b.k === 'p') {
      const style = b.align ? { textAlign: b.align } : undefined;
      const kids = paraBody(b, pics, edit, b.level ? DT.heading(b.level) : DT.paragraph);
      const L = b.level ? Math.min(6, b.level + 1) : 0;
      out.push(
        L === 2 ? <h2 key={i} style={style}>{kids}</h2> : L === 3 ? <h3 key={i} style={style}>{kids}</h3> : L === 4 ? <h4 key={i} style={style}>{kids}</h4> : L >= 5 ? <h5 key={i} style={style}>{kids}</h5> : edit && b.src && !b.fixed ? <div key={i} className="docw__p" style={style}>{kids}</div> : <p key={i} style={style}>{kids}</p>,
      );
    } else {
      const head = b.rows.filter((r) => r.head);
      const body = b.rows.filter((r) => !r.head);
      out.push(
        <div key={i} className="docw__tablewrap">
          <table className="docw__table">
            {head.length > 0 && (
              <thead>
                {head.map((r, ri) => (
                  <tr key={ri}>{r.cells.map((c, ci) => <th key={ci} scope="col">{blocks(c, pics, edit)}</th>)}</tr>
                ))}
              </thead>
            )}
            <tbody>
              {body.map((r, ri) => (
                <tr key={ri}>{r.cells.map((c, ci) => <td key={ci}>{blocks(c, pics, edit)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    }
    i++;
  }
  return out;
}

function WordSheet({ d, pics, edit }: { d: WordDoc; pics: Record<string, string>; edit?: WordEditing }) {
  return (
    <article className="docw" tabIndex={0}>
      {d.header && (
        <p className="docw__hf" aria-label={DT.header}>
          {d.header}
        </p>
      )}
      {blocks(d.blocks, pics, edit)}
      {d.footer && (
        <p className="docw__hf docw__hf--foot" aria-label={DT.footer}>
          {d.footer}
        </p>
      )}
    </article>
  );
}

// ---------- Excel ----------

function ExcelBook({ wb, editing, pending, setPending, say }: { wb: Workbook; editing: boolean; pending: Pending; setPending: (f: (p: Pending) => Pending) => void; say: (t: string, x?: { alert?: boolean }) => void }) {
  const first = Math.max(0, wb.sheets.findIndex((s) => !s.hidden));
  const [si, setSi] = useState(first);
  const s = wb.sheets[si] ?? wb.sheets[0];
  const [sel, setSel] = useState({ r: 1, c: 1 });
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameErr, setRenameErr] = useState('');
  const grid = useRef<HTMLTableElement>(null);
  const fx = useRef<HTMLInputElement>(null);
  // im Bearbeiten zwei Zeilen und Spalten Platz für Neues
  const rows = Math.min(Math.max(s?.rows ?? 0, editing ? Math.max(sel.r, 1) + 2 : 0), MAX_ROWS);
  const cols = Math.min(Math.max(s?.cols ?? 0, editing ? Math.max(sel.c, 1) + 2 : 0), MAX_COLS);
  useEffect(() => setSel({ r: 1, c: 1 }), [si]);
  const key = (r: number, c: number) => `${si}!${addr(r, c)}`;
  const cur = s?.cells[addr(sel.r, sel.c)];
  // V193 (D3): Formeln deutsch in der Formelzeile, Werte mit den Eingaben neu gerechnet
  const curText = pending.cells[key(sel.r, sel.c)] ?? cellText(cur);
  const calc = useMemo(() => (Object.keys(pending.cells).length ? bookCalc(wb, pending.cells, pending.names) : null), [wb, pending.cells, pending.names]);
  const nameOf = (i: number) => pending.names[i] ?? wb.sheets[i].name;
  const options = useMemo(() => wb.sheets.map((x, i) => ({ id: String(i), name: x.hidden ? DT.hiddenSheet(pending.names[i] ?? x.name) : (pending.names[i] ?? x.name), icon: 'table' as const, hint: DT.sheetHint })), [wb, pending.names]);
  const go = (r: number, c: number) => {
    const maxR = editing ? MAX_ROWS : rows || 1;
    const maxC = editing ? MAX_COLS : cols || 1;
    const next = { r: Math.max(1, Math.min(maxR, r)), c: Math.max(1, Math.min(maxC, c)) };
    setSel(next);
    requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>(`[data-a="${addr(next.r, next.c)}"]`)?.focus());
  };
  const setCell = (r: number, c: number, text: string) =>
    setPending((p) => {
      const cells = { ...p.cells };
      const was = cellText(s.cells[addr(r, c)]);
      if (text === was) delete cells[key(r, c)];
      else cells[key(r, c)] = text;
      return { ...p, cells };
    });
  const startEdit = (ch?: string) => {
    if (!editing) return;
    requestAnimationFrame(() => {
      const el = fx.current;
      if (!el) return;
      el.focus();
      if (ch !== undefined) setCell(sel.r, sel.c, ch);
    });
  };
  const onKey = (e: KeyboardEvent) => {
    const k = e.key;
    const ctrl = e.ctrlKey || e.metaKey;
    const map: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], PageUp: [-20, 0], PageDown: [20, 0] };
    if (map[k]) {
      e.preventDefault();
      go(sel.r + map[k][0], sel.c + map[k][1]);
    } else if (k === 'Home') {
      e.preventDefault();
      go(ctrl ? 1 : sel.r, 1);
    } else if (k === 'End') {
      e.preventDefault();
      go(ctrl ? rows : sel.r, cols);
    } else if (editing && (k === 'Enter' || k === 'F2')) {
      e.preventDefault();
      startEdit();
    } else if (editing && (k === 'Delete' || k === 'Backspace')) {
      e.preventDefault();
      setCell(sel.r, sel.c, '');
    } else if (editing && k.length === 1 && !ctrl && !e.altKey) {
      e.preventDefault();
      startEdit(k);
    }
  };
  const fxKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      go(sel.r + (e.key === 'Enter' ? (e.shiftKey ? -1 : 1) : 0), sel.c + (e.key === 'Tab' ? (e.shiftKey ? -1 : 1) : 0));
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setCell(sel.r, sel.c, cellText(s.cells[addr(sel.r, sel.c)]));
      go(sel.r, sel.c);
    }
  };
  const applyRename = () => {
    if (renaming === null) return;
    const bad = sheetNameProblem(renaming, wb.sheets.map((_, i) => nameOf(i)).filter((_, i) => i !== si));
    if (bad) return setRenameErr(bad);
    setPending((p) => {
      const names = { ...p.names };
      if (renaming.trim() === wb.sheets[si].name) delete names[si];
      else names[si] = renaming.trim();
      return { ...p, names };
    });
    say(DT.renamed(renaming.trim()));
    setRenaming(null);
    setRenameErr('');
  };
  if (!s) return <p className="docv__note">{DT.empty}</p>;
  const colLetters = Array.from({ length: cols }, (_, i) => addr(1, i + 1).replace(/\d+$/, ''));
  return (
    <div className="docx">
      {(wb.sheets.length > 1 || editing) && (
        <div className="docx__sheets">
          <span className="menu__wheel-cap" aria-hidden="true">{DT.sheet}</span>
          {wb.sheets.length > 1 ? <ModeWheel label={DT.sheet} value={String(si)} onChange={(id) => setSi(+id)} options={options} /> : <span className="docx__sheetname">{nameOf(si)}</span>}
          {editing &&
            (renaming === null ? (
              <button type="button" className="help__run" title={DT.renameHint} onClick={() => (setRenaming(nameOf(si)), setRenameErr(''))}>
                {DT.rename}
              </button>
            ) : (
              <span className="docx__rename">
                <input
                  autoFocus
                  value={renaming}
                  maxLength={31}
                  aria-label={DT.renameLabel}
                  aria-invalid={!!renameErr}
                  onChange={(e) => (setRenaming(e.target.value), setRenameErr(''))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.preventDefault(), applyRename());
                    else if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), setRenaming(null));
                  }}
                />
                <button type="button" className="help__run" onClick={applyRename}>
                  {DT.renameOk}
                </button>
                {renameErr && (
                  <span className="docx__err" role="alert">
                    {renameErr}
                  </span>
                )}
              </span>
            ))}
        </div>
      )}
      {rows === 0 ? (
        <p className="docv__note">{DT.empty}</p>
      ) : (
        <>
          <div className="docx__wrap">
            <table className="docx__grid" ref={grid} aria-label={DT.grid(nameOf(si))} onKeyDown={onKey}>
              <thead>
                <tr>
                  <th className="docx__corner" aria-hidden="true" />
                  {colLetters.map((L, i) => (
                    <th key={L} scope="col" style={s.colW[i + 1] ? { minWidth: `${Math.min(60, s.colW[i + 1]) * 0.6}em` } : undefined}>
                      {L}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: rows }, (_, ri) => {
                  const r = ri + 1;
                  return (
                    <tr key={r}>
                      <th scope="row" className="docx__rowhead">
                        {r}
                      </th>
                      {Array.from({ length: cols }, (_, ci) => {
                        const c = ci + 1;
                        const m = mergeAt(s, r, c);
                        if (m.hidden) return null;
                        const a = addr(r, c);
                        const cell = s.cells[a];
                        const ed = pending.cells[key(r, c)];
                        const on = sel.r === r && sel.c === c;
                        const k = key(r, c);
                        const val = calc?.values.get(k);
                        const re = val !== undefined && ed === undefined && calc!.changed.has(k);
                        const shown = val !== undefined ? showValue(val, cell, !!wb.d1904) : calc?.unknown.has(k) ? DT.inExcel : (ed ?? cell?.v);
                        const isNum = val !== undefined ? typeof val === 'number' : !!cell?.num && ed === undefined;
                        return (
                          <td
                            key={a}
                            data-a={a}
                            tabIndex={on ? 0 : -1}
                            rowSpan={m.rowSpan}
                            colSpan={m.colSpan}
                            className={`${isNum ? 'is-num' : ''}${(val !== undefined ? typeof val === 'object' && val !== null : cell?.err) ? ' is-err' : ''}${on ? ' is-sel' : ''}${ed !== undefined ? ' is-edit' : ''}${re ? ' is-calc' : ''}${calc?.unknown.has(k) ? ' is-later' : ''}`}
                            title={re ? DT.calced : undefined}
                            aria-label={DT.cell(a, shown ?? '', ed === undefined && cell?.f ? cellText(cell).slice(1) : ed?.startsWith('=') ? ed.slice(1) : undefined) + (ed !== undefined ? `, ${DT.changed}` : re ? `, ${DT.calced}` : '')}
                            onClick={() => go(r, c)}
                            onDoubleClick={() => (go(r, c), startEdit())}
                          >
                            {shown}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="docx__fx" aria-label={DT.formula} aria-live={editing ? undefined : 'polite'}>
            <span className="docx__fxaddr">{addr(sel.r, sel.c)}</span>
            {editing ? (
              <input ref={fx} className="docx__fxin" value={curText} aria-label={DT.cellInput(addr(sel.r, sel.c))} title={DT.cellInputHint} onChange={(e) => setCell(sel.r, sel.c, e.target.value)} onKeyDown={fxKey} />
            ) : (
              <span className="docx__fxval">{curText}</span>
            )}
          </p>
          {calc && calc.changed.size - Object.keys(pending.cells).filter((k) => calc.changed.has(k)).length > 0 && (
            <p className="docv__note docx__calcnote" role="status">
              {DT.calcNote(calc.changed.size - Object.keys(pending.cells).filter((k) => calc.changed.has(k)).length)}
            </p>
          )}
          {calc && calc.unknown.size > 0 && <p className="docv__note">{DT.unknownFx(calc.unknown.size)}</p>}
          {editing && <MoreLine store="docFx" className="docv__note">{DT.fxHelp}</MoreLine>}
          {(s.rows > rows || s.cols > cols) && <p className="docv__note">{DT.cut(rows, cols)}</p>}
        </>
      )}
    </div>
  );
}

/** Dokument groß über dem Desk (modal, Esc schließt) – D1; ab D2 auch als Tab und als Reiter im Pad. */
export function DocDialog({ doc, onClose, onRemove, dispatch, by, onStage }: { doc: DocFile; onClose: () => void; onRemove?: () => void; dispatch?: Dispatch<Action>; by?: string; onStage?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className="docdlg" aria-label={DT.dialog(doc.name)} onClose={onClose}>
      <button type="button" className="docdlg__x" onClick={() => ref.current?.close()} title={DT.closeHint} aria-label={DT.close}>
        <Icon name="close" size={14} />
      </button>
      {/* V192 (F-250 L6): im Task Desk direkt auf die Main Stage */}
      {onStage && (
        <button type="button" className="docdlg__stage" onClick={() => (ref.current?.close(), onStage())} title={STAGE_WORD.btnHint}>
          <Icon name="spotlight" size={14} /> {STAGE_WORD.on}
        </button>
      )}
      <DocView doc={doc} onRemove={onRemove} dispatch={dispatch} by={by} />
    </dialog>
  );
}
