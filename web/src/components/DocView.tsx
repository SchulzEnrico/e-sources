import { uiLocale } from '../workspace/lang';
import { TASK_STAGE_TEXT as STAGE_WORD } from '../workspace/terms';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type Dispatch, type KeyboardEvent, type ReactNode } from 'react';
import type { DocFile } from '../workspace/docs';
import { docNewName, iworkApp, iworkPreview, sizeText } from '../workspace/docs';
import * as SW from '../workspace/sheetWindow';
import { getDoc } from '../workspace/docStore';
import { readZip, unzipEntry, zipText, type ZipEntry } from '../workspace/zipRead';
import { docxMain, readDocx, type WBlock, type WordDoc, type WPara, type WRun } from '../workspace/docxRead';
import { addr, colName, formatNumber, readXlsx, type Workbook } from '../workspace/xlsxRead';
import { editParagraph, parseInput, saveDocx, saveXlsx, sheetNameProblem, shiftXlsx, type NewPic, type WordEdit } from '../workspace/docEdit';
import { formatRange, previewRuns, rangeHas, IMAGE_MIME, PARA_ALIGNS, type ParaAlign, type ParaFmt, type RunProp } from '../workspace/docFormat';
import { CELL_ALIGNS, FILL_COLORS, NUM_FORMATS, numFormatOf, type CellAlign, type CellFmt } from '../workspace/xlsxEdit';
import type { Action } from '../workspace/useWorkspace';
import { DOC_TEXT as DT } from '../workspace/terms';
import { bookCalc, cellText, showValue } from '../workspace/bookCalc';
import { isDateFormula, toFileFormula } from '../workspace/formula';
// V204: weitere Excel-Funktionen (Formula.js) anmelden
import '../workspace/excelExtra';
import { MoreLine } from './MoreLine';
import { canWriteOriginal, download, saveInApp, saveOriginal, versionBlob } from './docSave';
import { ModeWheel } from './ModeWheel';
import { Icon } from './Icon';
import { DocKindIcon } from './DocLook';
import { focusUndo } from './keepFocus';
import { HEIC_ACCEPT, isHeicFile, readableImage } from '../workspace/heic';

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
  | { st: 'word'; doc: WordDoc; pics: Record<string, string>; url: string; xml: string }
  | { st: 'excel'; wb: Workbook; url: string }
  | { st: 'plain'; url: string; text?: string }
  // V314: Pages/Numbers/Keynote – Vorschau aus der Datei (Bild oder PDF), `view` fehlt = keine Vorschau drin
  | { st: 'iwork'; url: string; view?: string; pdf?: boolean };

const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp' };
// V315 (Übergabe V314 (c)): Excels eigene Grenzen; gezeichnet wird nur das sichtbare Fenster (sheetWindow.ts)
const MAX_ROWS = SW.SHEET_MAX_ROWS;
const MAX_COLS = SW.SHEET_MAX_COLS;
const dayTime = (iso: string) => new Date(iso).toLocaleString(uiLocale(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** V194 (D3): neuer Absatz im Bearbeiten – Text oder Bild (mit Vorschau-Adresse). */
type NewView = { k: 'p'; text: string } | { k: 'img'; pic: NewPic; url: string };
/** Änderungen, die noch nicht gespeichert sind. */
interface Pending {
  word: Map<number, WordEdit>;
  /** V194 (D3): neue Absätze nach dem Absatz mit diesem Anfang */
  ins: Map<number, { e: number; paras: NewView[] }>;
  /** V194 (D3): gelöschte Absätze */
  del: Map<number, { e: number; old: string }>;
  /** V194 (D3): ersetzte Bilder, Schlüssel „Absatzanfang:n“ */
  pics: Map<string, { s: number; e: number; nth: number; pic: NewPic; url: string }>;
  cells: Record<string, string>;
  names: Record<number, string>;
  /** V194 (D3): Format je Zelle „Blatt!A1“ */
  fmt: Record<string, CellFmt>;
}
const NONE: Pending = { word: new Map(), ins: new Map(), del: new Map(), pics: new Map(), cells: {}, names: {}, fmt: {} };
const countOf = (p: Pending) =>
  p.word.size + [...p.ins.values()].reduce((n, x) => n + x.paras.length, 0) + p.del.size + p.pics.size + Object.keys(p.cells).length + Object.keys(p.names).length + Object.keys(p.fmt).length;
/** V194 (D3): Absatz nach allen Schritten (Text, Format) – für Vorschau und Umschalten. */
const pieceOf = (xml: string, p: WPara, ed?: WordEdit): string => {
  let x = p.src ? xml.slice(p.src[0], p.src[1]) : '';
  for (const st of ed?.steps ?? (ed ? [{ text: ed.text }] : [])) x = 'text' in st ? editParagraph(x, st.text) : 'para' in st ? x : formatRange(x, st);
  return x;
};
/** V204: Absatz mit dem noch nicht gespeicherten Absatzformat (Überschrift, Ausrichtung) – für Anzeige und Werkzeuge. */
const lookOf = (p: WPara, ed?: WordEdit): WPara => {
  let q = p;
  for (const st of ed?.steps ?? []) {
    if (!('para' in st)) continue;
    const { level, align } = st.para;
    q = { ...q };
    if (level !== undefined) {
      if (level) q.level = level;
      else delete q.level;
    }
    if (align !== undefined) {
      if (align === 'left') delete q.align;
      else q.align = align;
    }
  }
  return q;
};
const PROP_KEY: Record<string, RunProp> = { b: 'b', i: 'i', u: 'u' };
/** V194 (D3): Bild aus einer Datei – Bytes, Endung, Größe. */
async function picOf(input: File): Promise<NewPic & { url: string }> {
  const file = await readableImage(input); // V331: HEIC (iPhone) wird zuerst JPEG
  const ext = (/\.([a-z0-9]+)$/i.exec(file.name)?.[1] ?? file.type.split('/')[1] ?? '').toLowerCase();
  if (!IMAGE_MIME[ext]) throw new Error(DT.picKind);
  if (file.size > 10 * 1024 * 1024) throw new Error(DT.picBig);
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  await img.decode();
  return { bytes: new Uint8Array(await file.arrayBuffer()), ext, w: img.naturalWidth || 1, h: img.naturalHeight || 1, name: file.name, url };
}

/** V196: Dateiname, der nur an sinnvollen Stellen umbricht – nach „_“, „-“, „.“ und Leerzeichen sowie vor der
 *  Endung, nie mitten im Wort („V195_Test.do cx“ im schmalen Portal-Tab). Die Endung bleibt zusammen. */
export function FileName({ name }: { name: string }) {
  const dot = name.lastIndexOf('.');
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : '';
  const parts = stem.match(/[^_\-. ]*[_\-. ]?/g)?.filter(Boolean) ?? [stem];
  return (
    <>
      {parts.map((t, i) => (
        <span key={i}>
          {i > 0 && <wbr />}
          {t}
        </span>
      ))}
      {ext && (
        <>
          <wbr />
          <span className="fname__ext">{ext}</span>
        </>
      )}
    </>
  );
}

/** `inTab` (V196): im Portal-Tab steht der Name schon im Tab-Kopf – hier nicht noch einmal. */
/** `startEditing` (F-258, V235): ein eben angelegtes leeres Dokument öffnet gleich im Bearbeiten. */
export function DocView({ doc, onRemove, dispatch, by, inTab, startEditing }: { doc: DocFile; onRemove?: () => void; dispatch?: Dispatch<Action>; by?: string; inTab?: boolean; startEditing?: boolean }) {
  const [state, setState] = useState<Loaded>({ st: 'loading' });
  const [rev, setRev] = useState(0);
  const [editing, setEditing] = useState(!!startEditing && !!dispatch);
  const [pending, setPending] = useState<Pending>(NONE);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; alert?: boolean; undo?: () => void } | null>(null);
  const [versions, setVersions] = useState(false);
  // V194 (D3): Stelle im Word-Bearbeiten und Bild-Auswahl
  const [mark, setMarkState] = useState<Mark | null>(null);
  const picIn = useRef<HTMLInputElement>(null);
  const picFor = useRef<{ p: WPara; nth?: number; at: number } | null>(null);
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
      // V331: Ein HEIC-Dokument (iPhone-Foto) zeigt Chrome nur als JPEG – das Original bleibt gespeichert, wie es ist
      const heic = doc.kind === 'image' && isHeicFile({ type: stored.blob.type, name: doc.name });
      const url = make(heic ? await readableImage(new File([stored.blob], doc.name, { type: stored.blob.type })) : stored.blob);
      if (!alive) return;
      try {
        if (doc.kind === 'word' || doc.kind === 'excel') {
          const z = readZip(await stored.blob.arrayBuffer());
          if (doc.kind === 'word') {
            const d = await readDocx(z);
            const xml = (await zipText(z, docxMain((await zipText(z, '[Content_Types].xml')) ?? ''))) ?? '';
            const pics: Record<string, string> = {};
            for (const p of d.images) {
              const e = z.get(p);
              const ext = p.split('.').pop()?.toLowerCase() ?? '';
              if (e && MIME[ext]) pics[p] = make(new Blob([(await unzipEntry(e)) as BlobPart], { type: MIME[ext] }));
            }
            if (alive) setState({ st: 'word', doc: d, pics, url, xml });
          } else {
            const wb = await readXlsx(z);
            if (alive) setState({ st: 'excel', wb, url });
          }
        } else if (doc.kind === 'iwork') {
          // V314 (Prüfpunkt 10): Vorschau aus der iWork-Datei; ein Paket-Ordner (ältere Ablage) ist kein ZIP → ohne Vorschau
          let pick: { name: string; pdf: boolean } | null = null;
          let z: Map<string, ZipEntry> | null = null;
          try {
            z = readZip(await stored.blob.arrayBuffer());
            pick = iworkPreview(z.keys());
          } catch {
            pick = null;
          }
          const e = pick && z ? z.get(pick.name) : undefined;
          if (pick && e) {
            const view = make(new Blob([(await unzipEntry(e)) as BlobPart], { type: pick.pdf ? 'application/pdf' : pick.name.endsWith('.png') ? 'image/png' : 'image/jpeg' }));
            if (alive) setState({ st: 'iwork', url, view, pdf: pick.pdf });
          } else if (alive) setState({ st: 'iwork', url });
        } else if (doc.kind === 'text') {
          // V314 (Prüfpunkt 10 „ohne Einschränkung“): der ganze Text, nicht nur das erste MB
          const text = (await stored.blob.text()) ?? '';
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
  const at = new Date(doc.at).toLocaleDateString(uiLocale());
  const editable = !!dispatch && (state.st === 'word' || state.st === 'excel');
  const n = countOf(pending);
  const say = (text: string, extra: { alert?: boolean; undo?: () => void } = {}) => setMsg({ text, ...extra });
  // V272 (F-267): Umbenennen
  const [naming, setNaming] = useState<string | null>(null);
  const [nameErr, setNameErr] = useState('');
  const applyName = () => {
    if (naming === null || !dispatch) return;
    const r = docNewName(doc.name, naming);
    if ('err' in r) return setNameErr(DT.docRenameErr[r.err]);
    setNaming(null);
    if (r.name === doc.name) return;
    const before = doc.name;
    dispatch({ type: 'docRename', id: doc.id, name: r.name });
    say(DT.docRenamed(r.name), { undo: () => (dispatch({ type: 'docRename', id: doc.id, name: before }), setMsg(null)) });
  };

  /** Neuer Inhalt aus den ungespeicherten Änderungen (V194, D3: auch Format, Absätze, Bilder). */
  const build = (bytes: Uint8Array): Promise<Uint8Array> =>
    doc.kind === 'word'
      ? saveDocx(bytes, [...pending.word.values()], {
          ins: [...pending.ins.entries()].map(([s, x]) => ({ s, e: x.e, paras: x.paras.map((np) => (np.k === 'p' ? np : { k: 'img' as const, pic: np.pic })) })),
          del: [...pending.del.entries()].map(([s, x]) => ({ s, e: x.e, old: x.old })),
          pics: [...pending.pics.values()].map(({ s, e, nth, pic }) => ({ s, e, nth, pic })),
        })
      : saveXlsx(
          bytes,
          Object.entries(pending.cells).map(([k, input]) => {
            const [si, a] = k.split('!');
            return { sheet: +si, a, input };
          }),
          Object.entries(pending.names).map(([si, name]) => ({ sheet: +si, name })),
          // V193 (D3): Ergebnisse der neu gerechneten Formeln gehen mit
          state.st === 'excel' && Object.keys(pending.cells).length ? bookCalc(state.wb, pending.cells, pending.names).changed : new Map(),
          Object.entries(pending.fmt).map(([k, f]) => {
            const [si, a] = k.split('!');
            return { sheet: +si, a, ...f };
          }),
        );
  const save = async () => {
    if (!dispatch || busy || !n) return;
    setBusy(true);
    try {
      const stored = await getDoc(doc.id);
      if (!stored) throw new Error(DT.missing(doc.dev));
      const out = await build(new Uint8Array(await stored.blob.arrayBuffer()));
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
  /**
   * V194 (D3): Zeilen/Spalten einfügen bzw. löschen – geschieht sofort (mit allem Ungespeicherten) als neue Fassung,
   * weil sich danach alle Adressen verschieben; „Rückgängig“ am Ort holt den Stand davor zurück.
   */
  const shift = async (sheet: number, axis: 'row' | 'col', at: number, k: number) => {
    if (!dispatch || busy) return;
    setBusy(true);
    try {
      const stored = await getDoc(doc.id);
      if (!stored) throw new Error(DT.missing(doc.dev));
      let bytes = new Uint8Array(await stored.blob.arrayBuffer());
      const had = n;
      if (had) bytes = await build(bytes);
      const out = await shiftXlsx(bytes, sheet, axis, at, k);
      const r = await saveInApp(doc, out, by, dispatch);
      if (!r.ok) throw new Error(r.why);
      setPending(NONE);
      setRev((x) => x + 1);
      const end = at + Math.abs(k) - 1;
      const was = pending;
      // Rückgängig: Stand davor zurück und die mitgespeicherten Änderungen wieder als ungespeichert
      say(DT.shifted(axis === 'row' ? DT.rows(at, end) : DT.cols(colName(at), colName(end)), k > 0, had), { undo: () => (setMsg(null), void restore({ at: r.at }).then(() => setPending(was))) });
    } catch (e) {
      say(DT.shiftFailed(e instanceof Error ? e.message : String(e)), { alert: true });
    } finally {
      setBusy(false);
    }
  };
  const discard = (e?: { currentTarget: Element }) => {
    const was = pending;
    setPending(NONE);
    say(DT.discarded(countOf(was)), { undo: () => (setPending(was), setMsg(null)) });
    focusUndo(e?.currentTarget); // V281: „Verwerfen“ sperrt sich – Fokus gleich auf „Rückgängig“ (Regel wie in Notizen)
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

  // V194 (D3): Word – Text, Format, Absätze und Bilder im Bearbeiten
  const xml = state.st === 'word' ? state.xml : '';
  const startOf = (p: WPara) => p.src![0];
  const wordEdit: WordEditing | undefined =
    editing && state.st === 'word'
      ? {
          pending,
          text: (p) => pending.word.get(startOf(p))?.text ?? p.ed ?? '',
          changed: (p) => pending.word.has(startOf(p)),
          hasFmt: (p) => !!pending.word.get(startOf(p))?.steps?.some((st) => !('text' in st)),
          piece: (p) => pieceOf(xml, p, pending.word.get(startOf(p))),
          set: (p, text) =>
            setPending((x) => {
              const word = new Map(x.word);
              const s0 = startOf(p);
              const steps = [...(word.get(s0)?.steps ?? [])];
              const last = steps[steps.length - 1];
              if (last && 'text' in last) steps[steps.length - 1] = { text };
              else steps.push({ text });
              if (text === p.ed && steps.every((st) => 'text' in st)) word.delete(s0);
              else word.set(s0, { s: s0, e: p.src![1], old: p.ed ?? '', text, steps });
              return { ...x, word };
            }),
          reset: (p) =>
            setPending((x) => {
              const word = new Map(x.word);
              word.delete(startOf(p));
              return { ...x, word };
            }),
          look: (p) => lookOf(p, pending.word.get(startOf(p))),
          para: (p, f) => {
            setPending((x) => {
              const word = new Map(x.word);
              const s0 = startOf(p);
              const cur = word.get(s0);
              const steps = [...(cur?.steps ?? []), { para: f }];
              word.set(s0, { s: s0, e: p.src![1], old: p.ed ?? '', text: cur?.text ?? p.ed ?? '', steps });
              return { ...x, word };
            });
            say(f.level !== undefined ? DT.levelSet(f.level) : DT.paraAlignSet(DT.paraAlignName[f.align ?? 'left']));
          },
          mark,
          setMark: (m) => setMarkState((o) => (o && o.p === m.p && o.from === m.from && o.to === m.to && o.pic === m.pic && o.ins === m.ins ? o : m)),
          fmt: (p, from, to, prop) => {
            const on = !rangeHas(pieceOf(xml, p, pending.word.get(startOf(p))), from, to, prop);
            setPending((x) => {
              const word = new Map(x.word);
              const s0 = startOf(p);
              const cur = word.get(s0);
              const steps = [...(cur?.steps ?? []), { from, to, prop, on }];
              word.set(s0, { s: s0, e: p.src![1], old: p.ed ?? '', text: cur?.text ?? p.ed ?? '', steps });
              return { ...x, word };
            });
            say(DT.fmtDone(prop, on, from === to));
          },
          insertAfter: (p, at) => {
            const s0 = startOf(p);
            setPending((x) => {
              const ins = new Map(x.ins);
              const paras = [...(ins.get(s0)?.paras ?? [])];
              paras.splice(at, 0, { k: 'p', text: '' });
              ins.set(s0, { e: p.src![1], paras });
              return { ...x, ins };
            });
            focusIns(`${s0}-${at}`);
          },
          setIns: (p, i, text) =>
            setPending((x) => {
              const ins = new Map(x.ins);
              const cur = ins.get(startOf(p));
              if (!cur) return x;
              ins.set(startOf(p), { ...cur, paras: cur.paras.map((np, k) => (k === i && np.k === 'p' ? { k: 'p', text } : np)) });
              return { ...x, ins };
            }),
          dropIns: (p, i) => {
            const s0 = startOf(p);
            setPending((x) => {
              const ins = new Map(x.ins);
              const cur = ins.get(s0);
              if (!cur) return x;
              const paras = cur.paras.filter((_, k) => k !== i);
              if (paras.length) ins.set(s0, { ...cur, paras });
              else ins.delete(s0);
              return { ...x, ins };
            });
            setMarkState({ p, from: 0, to: 0, ...(i > 0 ? { ins: i - 1 } : {}) });
            focusIns(`${s0}-${i - 1}`);
            say(DT.paraGone);
          },
          remove: (p) => {
            setPending((x) => {
              const del = new Map(x.del);
              del.set(startOf(p), { e: p.src![1], old: p.ed ?? '' });
              return { ...x, del };
            });
            say(DT.paraRemoved, { undo: () => (setPending((x) => { const del = new Map(x.del); del.delete(startOf(p)); return { ...x, del }; }), setMsg(null)) });
          },
          restore: (p) =>
            setPending((x) => {
              const del = new Map(x.del);
              del.delete(startOf(p));
              return { ...x, del };
            }),
          pickPic: (p, nth) => {
            picFor.current = { p, ...(nth !== undefined ? { nth } : {}), at: mark && mark.p === p && mark.ins !== undefined ? mark.ins + 1 : 0 };
            picIn.current?.click();
          },
          picUrl: (p, nth) => pending.pics.get(`${startOf(p)}:${nth}`)?.url,
        }
      : undefined;
  const onPicFile = async (files: FileList | null) => {
    const file = files?.[0];
    const t = picFor.current;
    if (picIn.current) picIn.current.value = '';
    if (!file || !t) return;
    try {
      const { url, ...pic } = await picOf(file);
      const s0 = startOf(t.p);
      if (t.nth !== undefined) {
        const nth = t.nth;
        setPending((x) => {
          const pics = new Map(x.pics);
          pics.set(`${s0}:${nth}`, { s: s0, e: t.p.src![1], nth, pic, url });
          return { ...x, pics };
        });
        say(DT.picReplaced(file.name));
      } else {
        setPending((x) => {
          const ins = new Map(x.ins);
          const paras = [...(ins.get(s0)?.paras ?? [])];
          paras.splice(t.at, 0, { k: 'img', pic, url });
          ins.set(s0, { e: t.p.src![1], paras });
          return { ...x, ins };
        });
        focusIns(`${s0}-${t.at}`);
        say(DT.picAdded(file.name));
      }
    } catch (e) {
      say(e instanceof Error ? e.message : String(e), { alert: true });
    }
  };

  // F-258 (V235): neues leeres Dokument – Fokus gleich in den ersten Absatz bzw. auf Zelle A1
  const box = useRef<HTMLDivElement>(null);
  const loaded = state.st === 'word' || state.st === 'excel';
  useEffect(() => {
    if (!startEditing || !loaded) return;
    const t = window.setTimeout(() => box.current?.querySelector<HTMLElement>('.docw textarea, .docx__grid [tabindex="0"]')?.focus(), 50);
    return () => window.clearTimeout(t);
  }, [startEditing, loaded]);

  return (
    <div ref={box} className={`docv${editing ? ' is-editing' : ''}`} onKeyDown={onKey}>
      <div className="docv__bar">
        <DocKindIcon kind={doc.kind} size={18} />
        {naming !== null ? (
          // V272 (F-267): Dokument umbenennen – am Ort, Endung bleibt, Enter übernimmt, Esc bricht ab
          <span className="docv__rename">
            <input
              autoFocus
              value={naming}
              aria-label={DT.docRenameLabel}
              aria-invalid={!!nameErr}
              onFocus={(e) => e.currentTarget.setSelectionRange(0, Math.max(0, naming.lastIndexOf('.')) || naming.length)}
              onChange={(e) => (setNaming(e.target.value), setNameErr(''))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.preventDefault(), applyName());
                else if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), setNaming(null), setNameErr(''));
              }}
            />
            <button type="button" className="help__run" onClick={applyName}>
              {DT.renameOk}
            </button>
            <button type="button" className="help__run" onClick={() => (setNaming(null), setNameErr(''))}>
              {DT.docRenameCancel}
            </button>
            {nameErr && (
              <span className="docx__err" role="alert">
                {nameErr}
              </span>
            )}
          </span>
        ) : !inTab && dispatch ? (
          <button type="button" className="docv__name docv__namebtn" title={DT.docRenameHint} aria-label={`${doc.name} – ${DT.docRename}`} onClick={() => setNaming(doc.name)}>
            <span>
              <FileName name={doc.name} />
            </span>
            <Icon name="pen" size={11} className="icon icon--inline docv__pen" />
          </button>
        ) : inTab && dispatch ? (
          <button type="button" className="help__run" title={DT.docRenameHint} onClick={() => setNaming(doc.name)}>
            <Icon name="pen" size={13} className="icon icon--inline" /> {DT.docRename}
          </button>
        ) : (
          !inTab && (
            <span className="docv__name">
              <FileName name={doc.name} />
            </span>
          )
        )}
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
            <button type="button" className="help__run" disabled={!n || busy} title={DT.discardHint} onClick={(e) => discard(e)}>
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
      {editing && (
        <MoreLine store={doc.kind === 'excel' ? 'docEditExcel' : 'docEditWord'} className="docv__note">
          {doc.kind === 'excel' ? DT.editExcel : DT.editWord}
        </MoreLine>
      )}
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
          <>
            {wordEdit && <WordTools edit={wordEdit} />}
            <WordSheet d={state.doc} pics={state.pics} edit={wordEdit} />
            <input ref={picIn} type="file" accept={`image/png,image/jpeg,image/gif,${HEIC_ACCEPT}`} hidden tabIndex={-1} aria-hidden="true" onChange={(e) => void onPicFile(e.target.files)} />
          </>
        ) : state.st === 'excel' ? (
          <ExcelBook wb={state.wb} editing={editing} pending={pending} setPending={setPending} say={say} onShift={dispatch ? (si, axis, at, k) => void shift(si, axis, at, k) : undefined} busy={busy} />
        ) : state.st === 'iwork' ? (
          <>
            <p className="docv__note">{state.view ? DT.iwork(iworkApp(doc.name)) : DT.iworkNone(iworkApp(doc.name))}</p>
            {state.view && (state.pdf ? <iframe className="docv__frame" src={state.view} aria-label={DT.dialog(doc.name)} /> : <img className="docv__img" src={state.view} alt={doc.name} />)}
          </>
        ) : doc.kind === 'pdf' ? (
          <iframe className="docv__frame" src={state.url} aria-label={DT.dialog(doc.name)} />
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

/** V194 (D3): Stelle im Bearbeiten – Absatz, markierter Bereich; `pic` = Bild Nr. n, `ins` = neuer Absatz Nr. n dahinter. */
interface Mark {
  p: WPara;
  from: number;
  to: number;
  pic?: number;
  ins?: number;
}
interface WordEditing {
  pending: Pending;
  text: (p: WPara) => string;
  changed: (p: WPara) => boolean;
  hasFmt: (p: WPara) => boolean;
  piece: (p: WPara) => string;
  set: (p: WPara, text: string) => void;
  reset: (p: WPara) => void;
  mark: Mark | null;
  setMark: (m: Mark) => void;
  fmt: (p: WPara, from: number, to: number, prop: RunProp) => void;
  /** V204: Absatz mit ungespeichertem Absatzformat; Absatzformat setzen */
  look: (p: WPara) => WPara;
  para: (p: WPara, f: ParaFmt) => void;
  insertAfter: (p: WPara, at: number) => void;
  setIns: (p: WPara, i: number, text: string) => void;
  dropIns: (p: WPara, i: number) => void;
  remove: (p: WPara) => void;
  restore: (p: WPara) => void;
  pickPic: (p: WPara, nth?: number) => void;
  picUrl: (p: WPara, nth: number) => string | undefined;
}

function runs(rs: WRun[], pics: Record<string, string>, pic?: (nth: number, img: ReactNode, alt: string) => ReactNode, over?: (nth: number) => string | undefined): ReactNode[] {
  let nth = -1;
  return rs.map((r, i) => {
    if ('br' in r) return <br key={i} />;
    if ('img' in r) {
      nth++;
      const src = over?.(nth) ?? pics[r.img];
      if (!src) return null;
      const img = <img key={i} className="docw__img" src={src} alt={r.alt ?? DT.image} />;
      return pic ? <span key={i}>{pic(nth, img, r.alt ?? DT.image)}</span> : img;
    }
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

const modKey = (e: KeyboardEvent) => (e.ctrlKey || e.metaKey) && !e.altKey;
/** Neues Feld fokussieren, sobald es gezeichnet ist (bis zu 10 Bilder lang versuchen). */
const focusIns = (key: string, tries = 10) =>
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>(`[data-ins="${key}"]`);
    if (el) el.focus();
    else if (tries > 0) focusIns(key, tries - 1);
  });

/** Text eines Absatzes mit Format – Vorschau unter dem Feld (das Feld selbst kann kein Format zeigen). */
function FmtPreview({ piece, id }: { piece: string; id: string }) {
  const pv = previewRuns(piece);
  return (
    <span className="docw__pv" id={id} aria-label={DT.preview(DT.fmtSummary(pv))}>
      {pv.map((r, i) => {
        let n: ReactNode = r.t;
        if (r.b) n = <strong>{n}</strong>;
        if (r.i) n = <em>{n}</em>;
        if (r.u) n = <u>{n}</u>;
        return <span key={i}>{n}</span>;
      })}
    </span>
  );
}

/**
 * Absatz im Bearbeiten: ein Eingabefeld mit dem Text; Enter springt weiter, Esc nimmt zurück. V194 (D3): Strg/⌘+B, I, U
 * formatiert den markierten Text (ohne Markierung den ganzen Absatz), Strg/⌘+Enter legt einen Absatz dahinter an,
 * Strg/⌘+Umschalt+Entf löscht den Absatz. Unter dem Feld steht die Vorschau mit Format.
 */
function ParaInput({ p, edit, label }: { p: WPara; edit: WordEditing; label: string }) {
  const s = p.src![0];
  const value = edit.text(p);
  const changed = edit.changed(p);
  const focused = edit.mark?.p.src?.[0] === s && edit.mark.pic === undefined && edit.mark.ins === undefined;
  const piece = changed || focused ? edit.piece(p) : '';
  const showPv = !!piece && previewRuns(piece).some((r) => r.b || r.i || r.u) && (focused || edit.hasFmt(p));
  const id = `docpv-${s}`;
  const jump = (el: HTMLElement, dir: 1 | -1) => {
    const all = Array.from(el.closest('.docw')?.querySelectorAll<HTMLTextAreaElement>('textarea.docw__ed') ?? []);
    all[all.indexOf(el as HTMLTextAreaElement) + dir]?.focus();
  };
  const remember = (el: HTMLTextAreaElement) => edit.setMark({ p, from: el.selectionStart, to: el.selectionEnd });
  return (
    <>
      <textarea
        className={`docw__ed${p.level ? ` docw__ed--h${Math.min(5, p.level + 1)}` : ''}${changed ? ' is-changed' : ''}`}
        style={p.align ? { textAlign: p.align } : undefined}
        value={value}
        rows={Math.max(1, Math.ceil(value.length / 90))}
        aria-label={label}
        aria-describedby={showPv ? id : undefined}
        aria-keyshortcuts="Control+B Control+I Control+U Control+Enter"
        spellCheck
        onChange={(e) => edit.set(p, e.target.value.replace(/[\r\n]+/g, ' '))}
        onSelect={(e) => remember(e.currentTarget)}
        onFocus={(e) => remember(e.currentTarget)}
        onKeyDown={(e) => {
          const el = e.currentTarget;
          const prop = PROP_KEY[e.key.toLowerCase()];
          if (modKey(e) && !e.shiftKey && prop) (e.preventDefault(), edit.fmt(p, el.selectionStart, el.selectionEnd, prop));
          else if (modKey(e) && e.key === 'Enter') (e.preventDefault(), edit.insertAfter(p, 0));
          else if (modKey(e) && e.shiftKey && (e.key === 'Backspace' || e.key === 'Delete')) (e.preventDefault(), edit.remove(p));
          else if (e.key === 'Enter' && !e.altKey) (e.preventDefault(), jump(el, e.shiftKey ? -1 : 1));
          else if (e.key === 'Escape' && changed) (e.preventDefault(), e.stopPropagation(), edit.reset(p));
        }}
      />
      {showPv && <FmtPreview piece={piece} id={id} />}
    </>
  );
}

/** V194 (D3): neue Absätze (Text oder Bild) hinter einem Absatz. */
function NewParas({ p, edit }: { p: WPara; edit: WordEditing }) {
  const s = p.src![0];
  const list = edit.pending.ins.get(s)?.paras ?? [];
  return (
    <>
      {list.map((np, i) =>
        np.k === 'p' ? (
          <textarea
            key={i}
            data-ins={`${s}-${i}`}
            className="docw__ed is-changed is-new"
            value={np.text}
            rows={Math.max(1, Math.ceil(np.text.length / 90))}
            aria-label={DT.newPara}
            placeholder={DT.newParaHint}
            spellCheck
            onFocus={() => edit.setMark({ p, from: 0, to: 0, ins: i })}
            onChange={(e) => edit.setIns(p, i, e.target.value.replace(/[\r\n]+/g, ' '))}
            onKeyDown={(e) => {
              if (modKey(e) && e.key === 'Enter') (e.preventDefault(), edit.insertAfter(p, i + 1));
              else if ((modKey(e) && e.shiftKey && (e.key === 'Backspace' || e.key === 'Delete')) || (e.key === 'Backspace' && !np.text)) (e.preventDefault(), edit.dropIns(p, i));
              else if (modKey(e) && PROP_KEY[e.key.toLowerCase()]) e.preventDefault();
              else if (e.key === 'Enter' && !e.altKey) {
                e.preventDefault();
                const all = Array.from(e.currentTarget.closest('.docw')?.querySelectorAll<HTMLTextAreaElement>('textarea.docw__ed') ?? []);
                all[all.indexOf(e.currentTarget) + (e.shiftKey ? -1 : 1)]?.focus();
              }
            }}
          />
        ) : (
          <span key={i} className="docw__newpic">
            <img className="docw__img" src={np.url} alt={np.pic.name} />
            <button type="button" className="help__run" data-ins={`${s}-${i}`} onFocus={() => edit.setMark({ p, from: 0, to: 0, ins: i })} onClick={() => edit.dropIns(p, i)}>
              <Icon name="close" size={11} className="icon icon--inline" /> {DT.picDrop}
            </button>
          </span>
        ),
      )}
    </>
  );
}

function paraBody(p: WPara, pics: Record<string, string>, edit: WordEditing | undefined, label: string): ReactNode {
  if (!edit || !p.src) return p.runs.length ? runs(p.runs, pics) : ' ';
  const s = p.src[0];
  const extra = <NewParas p={p} edit={edit} />;
  if (edit.pending.del.has(s))
    return (
      <>
        <span className="docw__gone">
          <s>{p.ed || DT.emptyPara}</s>{' '}
          <button type="button" className="help__run" title={DT.paraBackHint} onClick={() => edit.restore(p)}>
            {DT.paraBack}
          </button>
        </span>
        {extra}
      </>
    );
  if (p.fixed)
    return (
      <>
        {runs(
          p.runs,
          pics,
          (nth, img, alt) => (
            <button type="button" className={`docw__picbtn${edit.picUrl(p, nth) ? ' is-changed' : ''}`} title={DT.picReplaceHint} aria-label={DT.picReplace(alt)} onFocus={() => edit.setMark({ p, from: 0, to: 0, pic: nth })} onClick={() => edit.pickPic(p, nth)}>
              {img}
            </button>
          ),
          (nth) => edit.picUrl(p, nth),
        )}
        {extra}
      </>
    );
  return (
    <>
      <ParaInput p={p} edit={edit} label={label} />
      {extra}
    </>
  );
}

function blocks(bs: WBlock[], pics: Record<string, string>, edit?: WordEditing): ReactNode[] {
  const out: ReactNode[] = [];
  let i = 0;
  while (i < bs.length) {
    let b = bs[i];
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
      if (edit && b.src) b = edit.look(b);
      const style = b.align ? { textAlign: b.align } : undefined;
      const kids = paraBody(b, pics, edit, b.level ? DT.heading(b.level) : DT.paragraph);
      const L = b.level ? Math.min(6, b.level + 1) : 0;
      out.push(
        L === 2 ? <h2 key={i} style={style}>{kids}</h2> : L === 3 ? <h3 key={i} style={style}>{kids}</h3> : L === 4 ? <h4 key={i} style={style}>{kids}</h4> : L >= 5 ? <h5 key={i} style={style}>{kids}</h5> : edit && b.src ? <div key={i} className="docw__p" style={style}>{kids}</div> : <p key={i} style={style}>{kids}</p>,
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

/** V194 (D3): Leiste im Bearbeiten (Word) – Format, Absatz dahinter, Absatz löschen, Bild einfügen. */
function WordTools({ edit }: { edit: WordEditing }) {
  const m = edit.mark;
  const text = !!m && m.pic === undefined && m.ins === undefined && !m.p.fixed && !edit.pending.del.has(m.p.src![0]);
  const pressed = (k: RunProp) => (text ? rangeHas(edit.piece(m!.p), m!.from, m!.to, k) : false);
  const keep = (e: { preventDefault(): void }) => e.preventDefault();
  const lk = text ? edit.look(m!.p) : undefined;
  const levelOptions = [...(lk?.level && lk.level > 3 ? [{ id: 'hx', name: DT.heading(lk.level), hint: DT.levelDeep }] : []), ...[0, 1, 2, 3].map((l) => ({ id: `h${l}`, name: l ? DT.heading(l) : DT.levelNone, hint: l ? DT.levelHint(l) : DT.levelNoneHint }))];
  const alignOptions = PARA_ALIGNS.map((a) => ({ id: a, name: DT.paraAlignName[a], hint: DT.paraAlignHint }));
  const where = !m ? DT.toolsNone : m.ins !== undefined ? DT.toolsNew : m.pic !== undefined ? DT.toolsPic : m.from !== m.to ? DT.toolsSel(m.to - m.from) : DT.toolsPara;
  return (
    <div className="docv__tools" role="toolbar" aria-label={DT.toolsWord}>
      {(['b', 'i', 'u'] as RunProp[]).map((k) => (
        <button key={k} type="button" className={`help__run docv__fmt docv__fmt--${k}`} aria-pressed={pressed(k)} disabled={!text} title={text ? DT.fmtHint(k) : DT.fmtOff} onMouseDown={keep} onClick={() => m && edit.fmt(m.p, m.from, m.to, k)}>
          {DT.fmtName[k]}
        </button>
      ))}
      {/* V204: Absatzformat – Überschrift und Ausrichtung des Absatzes */}
      <span className="menu__wheel-cap" aria-hidden="true">{DT.levelCap}</span>
      <ModeWheel label={DT.levelLabel} value={lk?.level ? (lk.level <= 3 ? `h${lk.level}` : 'hx') : 'h0'} options={levelOptions} onChange={(id) => text && id !== 'hx' && edit.para(m!.p, { level: +id.slice(1) })} />
      <span className="menu__wheel-cap" aria-hidden="true">{DT.paraAlignCap}</span>
      <ModeWheel label={DT.paraAlignLabel} value={lk?.align ?? 'left'} options={alignOptions} onChange={(id) => text && edit.para(m!.p, { align: id as ParaAlign })} />
      <span className="docv__sep" aria-hidden="true" />
      <button type="button" className="help__run" disabled={!m} title={DT.paraAddHint} onMouseDown={keep} onClick={() => m && edit.insertAfter(m.p, m.ins !== undefined ? m.ins + 1 : 0)}>
        <Icon name="plus" size={12} className="icon icon--inline" /> {DT.paraAdd}
      </button>
      <button type="button" className="help__run" disabled={!m} title={DT.paraDelHint} onMouseDown={keep} onClick={() => m && (m.ins !== undefined ? edit.dropIns(m.p, m.ins) : edit.remove(m.p))}>
        <Icon name="trash" size={12} className="icon icon--inline" /> {DT.paraDel}
      </button>
      <button type="button" className="help__run" disabled={!m} title={DT.picAddHint} onMouseDown={keep} onClick={() => m && edit.pickPic(m.p)}>
        <Icon name="image" size={12} className="icon icon--inline" /> {DT.picAdd}
      </button>
      <span className="docv__where" aria-live="polite">
        {where}
      </span>
    </div>
  );
}

// ---------- Excel ----------

type Shift = (sheet: number, axis: 'row' | 'col', at: number, n: number) => void;

function ExcelBook({ wb, editing, pending, setPending, say, onShift, busy }: { wb: Workbook; editing: boolean; pending: Pending; setPending: (f: (p: Pending) => Pending) => void; say: (t: string, x?: { alert?: boolean }) => void; onShift?: Shift; busy?: boolean }) {
  const first = Math.max(0, wb.sheets.findIndex((s) => !s.hidden));
  const [si, setSi] = useState(first);
  const s = wb.sheets[si] ?? wb.sheets[0];
  const [sel, setSel] = useState({ r: 1, c: 1 });
  // V194 (D3): Bereich – Umschalt+Pfeil bzw. Umschalt+Klick zieht ihn vom Anker auf
  const [anchor, setAnchor] = useState<{ r: number; c: number } | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameErr, setRenameErr] = useState('');
  const grid = useRef<HTMLTableElement>(null);
  const fx = useRef<HTMLInputElement>(null);
  // V315: virtuelles Rollen – Start des gezeichneten Fensters und gemessene Zeilenhöhe/Spaltenbreite
  const wrap = useRef<HTMLDivElement>(null);
  const [rStart, setRStart] = useState(1);
  const [cStart, setCStart] = useState(1);
  const cellSize = useRef({ h: 22, w: 72 });
  // im Bearbeiten zwei Zeilen und Spalten Platz für Neues
  // F-258 (V235): beim Bearbeiten mindestens ein Raster wie in Excel (20 Zeilen, Spalten A–H) – auch für eine leere Tabelle
  const rows = Math.min(Math.max(s?.rows ?? 0, editing ? Math.max(sel.r + 2, 20) : 0), MAX_ROWS);
  const cols = Math.min(Math.max(s?.cols ?? 0, editing ? Math.max(sel.c + 2, 8) : 0), MAX_COLS);
  const lastSi = useRef(si);
  useEffect(() => {
    if (lastSi.current === si) return;
    lastSi.current = si;
    setSel({ r: 1, c: 1 });
    setAnchor(null);
    setRStart(1);
    setCStart(1);
    wrap.current?.scrollTo(0, 0);
  }, [si]);
  const focusWant = useRef<string | null>(null);
  const win = SW.winOf(rStart, cStart, rows, cols);
  // V316 (Prüfpunkt 182, Barrierefreiheit): Ist die gewählte Zelle aus dem gezeichneten Fenster gerollt, wäre keine Zelle
  // mehr per Tab erreichbar – dann nimmt die erste gezeichnete Zelle den Tab-Halt; beim Fokus wird sie die gewählte.
  const selShown = sel.r >= win.r0 && sel.r <= win.r1 && sel.c >= win.c0 && sel.c <= win.c1;
  // gemessene Größe der gezeichneten Zellen – für Platzhalter und Rollstelle
  useEffect(() => {
    const body = grid.current?.tBodies[0];
    const tr = body ? [...body.rows].filter((x) => !x.classList.contains('docx__pad')) : [];
    if (tr.length > 3) cellSize.current.h = Math.max(14, tr.reduce((a, x) => a + x.offsetHeight, 0) / tr.length);
    const heads = grid.current ? [...grid.current.querySelectorAll<HTMLElement>('thead th[data-c]')] : [];
    if (heads.length > 3) cellSize.current.w = Math.max(30, heads.reduce((a, x) => a + x.offsetWidth, 0) / heads.length);
  });
  const onScroll = () => {
    const el = wrap.current;
    if (!el) return;
    const r = SW.windowStart(el.scrollTop, cellSize.current.h, rows, SW.WIN_ROWS);
    const c = SW.windowStart(el.scrollLeft, cellSize.current.w, cols, SW.WIN_COLS, 10);
    // erst bei spürbarer Bewegung neu zeichnen (ruhiges Rollen)
    if (Math.abs(r - rStart) >= 10 || (r === 1) !== (rStart === 1)) setRStart(r);
    if (Math.abs(c - cStart) >= 5 || (c === 1) !== (cStart === 1)) setCStart(c);
  };
  const key = (r: number, c: number) => `${si}!${addr(r, c)}`;
  const cur = s?.cells[addr(sel.r, sel.c)];
  // V193 (D3): Formeln deutsch in der Formelzeile, Werte mit den Eingaben neu gerechnet
  const curText = pending.cells[key(sel.r, sel.c)] ?? cellText(cur);
  const calc = useMemo(() => (Object.keys(pending.cells).length ? bookCalc(wb, pending.cells, pending.names) : null), [wb, pending.cells, pending.names]);
  const nameOf = (i: number) => pending.names[i] ?? wb.sheets[i].name;
  const options = useMemo(() => wb.sheets.map((x, i) => ({ id: String(i), name: x.hidden ? DT.hiddenSheet(pending.names[i] ?? x.name) : (pending.names[i] ?? x.name), icon: 'table' as const, hint: DT.sheetHint })), [wb, pending.names]);
  const box = anchor ? { r0: Math.min(anchor.r, sel.r), r1: Math.max(anchor.r, sel.r), c0: Math.min(anchor.c, sel.c), c1: Math.max(anchor.c, sel.c) } : { r0: sel.r, r1: sel.r, c0: sel.c, c1: sel.c };
  const inBox = (r: number, c: number) => r >= box.r0 && r <= box.r1 && c >= box.c0 && c <= box.c1;
  const boxText = box.r0 === box.r1 && box.c0 === box.c1 ? addr(sel.r, sel.c) : `${addr(box.r0, box.c0)}:${addr(box.r1, box.c1)}`;
  const go = (r: number, c: number, extend = false) => {
    const maxR = editing ? MAX_ROWS : rows || 1;
    const maxC = editing ? MAX_COLS : cols || 1;
    const next = { r: Math.max(1, Math.min(maxR, r)), c: Math.max(1, Math.min(maxC, c)) };
    setAnchor(extend ? (anchor ?? sel) : null);
    setSel(next);
    // V315: Ziel außerhalb des gezeichneten Fensters → Fenster dorthin; der Fokus rollt die Zelle in Sicht
    setRStart((x) => SW.windowFollow(x, next.r, Math.max(rows, next.r), SW.WIN_ROWS));
    setCStart((x) => SW.windowFollow(x, next.c, Math.max(cols, next.c), SW.WIN_COLS));
    // V316: Fokus nach dem Zeichnen (Effekt unten) statt per requestAnimationFrame – springt das Fenster (Strg+Ende),
    // gibt es die Zielzelle erst nach dem neuen Zeichnen; rAF lief davor oder gar nicht (Fenster nicht sichtbar)
    focusWant.current = addr(next.r, next.c);
  };
  useEffect(() => {
    const a = focusWant.current;
    if (!a) return;
    const el = grid.current?.querySelector<HTMLElement>(`[data-a="${a}"]`);
    if (el) {
      focusWant.current = null;
      el.focus();
    }
  });
  // V204: Datumsformel in einer Zelle „Standard“ bekommt das Format Datum (wie Excel) – nur solange es automatisch ist
  const autoDate = useRef(new Set<string>());
  const setCell = (r: number, c: number, text: string) =>
    setPending((p) => {
      const cells = { ...p.cells };
      const k = key(r, c);
      const was = cellText(s.cells[addr(r, c)]);
      if (text === was) delete cells[k];
      else cells[k] = text;
      let fmt = p.fmt;
      const general = (numFormatOf(s.cells[addr(r, c)]?.fmt)?.id ?? 'custom') === 'general';
      const dated = text.startsWith('=') && isDateFormula(toFileFormula(text.slice(1)));
      if (dated && general && !p.fmt[k]?.nf) {
        fmt = { ...p.fmt, [k]: { ...p.fmt[k], nf: 'date' } };
        autoDate.current.add(k);
      } else if (!dated && autoDate.current.has(k)) {
        autoDate.current.delete(k);
        const { nf: _nf, ...rest } = p.fmt[k] ?? {};
        fmt = { ...p.fmt };
        if (Object.keys(rest).length) fmt[k] = rest;
        else delete fmt[k];
      }
      return { ...p, cells, fmt };
    });
  /** V194 (D3): Format für alle Zellen des Bereichs (höchstens 10.000). */
  const fmtBox = (f: CellFmt) =>
    setPending((p) => {
      const fmt = { ...p.fmt };
      for (let r = box.r0; r <= box.r1; r++) for (let c = box.c0; c <= box.c1 && Object.keys(fmt).length < 10000; c++) fmt[key(r, c)] = { ...fmt[key(r, c)], ...f };
      return { ...p, fmt };
    });
  const boldNow = pending.fmt[key(sel.r, sel.c)]?.b ?? !!cur?.b;
  const toggleBold = () => {
    fmtBox({ b: !boldNow });
    say(DT.boldSet(!boldNow, boxText));
  };
  // V204: kursiv, unterstrichen, Ausrichtung, Füllfarbe
  const italicNow = pending.fmt[key(sel.r, sel.c)]?.i ?? !!cur?.i;
  const underNow = pending.fmt[key(sel.r, sel.c)]?.u ?? !!cur?.u;
  const toggleFont = (p: 'i' | 'u') => {
    const next = !(p === 'i' ? italicNow : underNow);
    fmtBox({ [p]: next });
    say(DT.fontSet(p, next, boxText));
  };
  const alNow: CellAlign = pending.fmt[key(sel.r, sel.c)]?.al ?? cur?.al ?? 'general';
  const fillNow = pending.fmt[key(sel.r, sel.c)]?.fill ?? cur?.fill ?? 'none';
  const alOptions = useMemo(() => CELL_ALIGNS.map((id) => ({ id, name: DT.alName[id], hint: DT.alHint[id] })), []);
  const fillOptions = useMemo(
    () => [...(FILL_COLORS.some((f) => f.id === fillNow) ? [] : [{ id: fillNow, name: DT.fillCustom(fillNow), hint: DT.fillCustomHint }]), ...FILL_COLORS.map((f) => ({ id: f.id, name: f.name, hint: DT.fillHint }))],
    [fillNow],
  );
  const nfNow = pending.fmt[key(sel.r, sel.c)]?.nf ?? numFormatOf(cur?.fmt)?.id ?? 'custom';
  const nfOptions = useMemo(() => [...(nfNow === 'custom' ? [{ id: 'custom', name: DT.nfCustom, hint: DT.nfCustomHint }] : []), ...NUM_FORMATS.map((f) => ({ id: f.id, name: f.name, hint: f.hint }))], [nfNow]);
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
      go(sel.r + map[k][0], sel.c + map[k][1], e.shiftKey);
    } else if (k === 'Home') {
      e.preventDefault();
      go(ctrl ? 1 : sel.r, 1, e.shiftKey);
    } else if (k === 'End') {
      e.preventDefault();
      go(ctrl ? rows : sel.r, cols, e.shiftKey);
    } else if (editing && ctrl && !e.altKey && k.toLowerCase() === 'b') {
      e.preventDefault();
      toggleBold();
    } else if (editing && ctrl && !e.altKey && (k.toLowerCase() === 'i' || k.toLowerCase() === 'u')) {
      e.preventDefault();
      toggleFont(k.toLowerCase() as 'i' | 'u');
    } else if (editing && (k === 'Enter' || k === 'F2')) {
      e.preventDefault();
      startEdit();
    } else if (editing && (k === 'Delete' || k === 'Backspace')) {
      e.preventDefault();
      setCell(sel.r, sel.c, '');
    } else if (k === 'Escape' && anchor) {
      e.preventDefault();
      e.stopPropagation();
      setAnchor(null);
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
  const nr = box.r1 - box.r0 + 1;
  const nc = box.c1 - box.c0 + 1;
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
      {editing && (
        // V194 (D3): Format und Umbau für die gewählte Zelle bzw. den Bereich
        <div className="docv__tools" role="toolbar" aria-label={DT.toolsExcel(boxText)}>
          <span className="docv__where">{boxText}</span>
          <button type="button" className="help__run docv__fmt docv__fmt--b" aria-pressed={boldNow} title={DT.fmtHint('b')} onClick={toggleBold}>
            {DT.fmtName.b}
          </button>
          <button type="button" className="help__run docv__fmt docv__fmt--i" aria-pressed={italicNow} title={DT.fmtHint('i')} onClick={() => toggleFont('i')}>
            {DT.fmtName.i}
          </button>
          <button type="button" className="help__run docv__fmt docv__fmt--u" aria-pressed={underNow} title={DT.fmtHint('u')} onClick={() => toggleFont('u')}>
            {DT.fmtName.u}
          </button>
          <span className="menu__wheel-cap" aria-hidden="true">{DT.al}</span>
          <ModeWheel
            label={DT.alLabel(boxText)}
            value={alNow}
            options={alOptions}
            onChange={(id) => {
              fmtBox({ al: id as CellAlign });
              say(DT.alSet(DT.alName[id as CellAlign], boxText));
            }}
          />
          <span className="menu__wheel-cap" aria-hidden="true">{DT.fill}</span>
          <span className="docx__swatch" aria-hidden="true" style={fillNow === 'none' ? undefined : { background: `#${fillNow}` }} />
          <ModeWheel
            label={DT.fillLabel(boxText)}
            value={fillNow}
            options={fillOptions}
            onChange={(id) => {
              if (!FILL_COLORS.some((f) => f.id === id)) return;
              fmtBox({ fill: id });
              say(DT.fillSet(FILL_COLORS.find((f) => f.id === id)!.name, boxText));
            }}
          />
          <span className="menu__wheel-cap" aria-hidden="true">{DT.nf}</span>
          <ModeWheel
            label={DT.nfLabel(boxText)}
            value={nfNow}
            options={nfOptions}
            onChange={(id) => {
              if (id === 'custom') return;
              fmtBox({ nf: id });
              say(DT.nfSet(NUM_FORMATS.find((f) => f.id === id)?.name ?? id, boxText));
            }}
          />
          <span className="docv__sep" aria-hidden="true" />
          <button type="button" className="help__run" disabled={!onShift || busy} title={DT.rowAddHint} onClick={() => onShift?.(si, 'row', box.r0, nr)}>
            <Icon name="plus" size={12} className="icon icon--inline" /> {DT.rowAdd(nr)}
          </button>
          <button type="button" className="help__run" disabled={!onShift || busy} title={DT.rowDelHint} onClick={() => onShift?.(si, 'row', box.r0, -nr)}>
            <Icon name="trash" size={12} className="icon icon--inline" /> {DT.rowDel(nr)}
          </button>
          <button type="button" className="help__run" disabled={!onShift || busy} title={DT.colAddHint} onClick={() => onShift?.(si, 'col', box.c0, nc)}>
            <Icon name="plus" size={12} className="icon icon--inline" /> {DT.colAdd(nc)}
          </button>
          <button type="button" className="help__run" disabled={!onShift || busy} title={DT.colDelHint} onClick={() => onShift?.(si, 'col', box.c0, -nc)}>
            <Icon name="trash" size={12} className="icon icon--inline" /> {DT.colDel(nc)}
          </button>
        </div>
      )}
      {rows === 0 ? (
        <p className="docv__note">{DT.empty}</p>
      ) : (
        <>
          <div className="docx__wrap" ref={wrap} onScroll={onScroll}>
            <table className="docx__grid" ref={grid} aria-label={DT.grid(nameOf(si))} aria-rowcount={rows + 1} aria-colcount={cols + 1} onKeyDown={onKey} style={{ '--rn': String(rows).length } as CSSProperties}>
              <thead>
                <tr aria-rowindex={1}>
                  <th className="docx__corner" aria-hidden="true" />
                  {win.c0 > 1 && <th className="docx__padc" aria-hidden="true" style={{ minWidth: (win.c0 - 1) * cellSize.current.w, padding: 0 }} />}
                  {SW.span(win.c0, win.c1).map((c) => (
                    <th key={c} data-c={c} scope="col" aria-colindex={c + 1} style={s.colW[c] ? { minWidth: `${Math.min(60, s.colW[c]) * 0.6}em` } : undefined}>
                      {colLetters[c - 1]}
                    </th>
                  ))}
                  {win.c1 < cols && <th className="docx__padc" aria-hidden="true" style={{ minWidth: (cols - win.c1) * cellSize.current.w, padding: 0 }} />}
                </tr>
              </thead>
              <tbody>
                {win.r0 > 1 && (
                  <tr className="docx__pad" aria-hidden="true">
                    <td colSpan={win.c1 - win.c0 + 4} style={{ height: (win.r0 - 1) * cellSize.current.h, padding: 0 }} />
                  </tr>
                )}
                {SW.span(win.r0, win.r1).map((r) => {
                  return (
                    <tr key={r} aria-rowindex={r + 1}>
                      <th scope="row" className="docx__rowhead">
                        {r}
                      </th>
                      {win.c0 > 1 && <td className="docx__padc" aria-hidden="true" style={{ padding: 0 }} />}
                      {SW.span(win.c0, win.c1).map((c) => {
                        const m = SW.mergeIn(s, r, c, win);
                        if (m.hidden) return null;
                        const a = addr(r, c);
                        const cell = s.cells[a];
                        const ed = pending.cells[key(r, c)];
                        const on = sel.r === r && sel.c === c;
                        const k = key(r, c);
                        const val = calc?.values.get(k);
                        const re = val !== undefined && ed === undefined && calc!.changed.has(k);
                        const f = pending.fmt[k];
                        let shown = val !== undefined ? showValue(val, cell, !!wb.d1904) : calc?.unknown.has(k) ? DT.inExcel : (ed ?? cell?.v);
                        // V194 (D3): neues Zahlenformat gleich in der Anzeige
                        const code = f?.nf ? NUM_FORMATS.find((x) => x.id === f.nf)?.code : undefined;
                        if (code) {
                          const typed = ed !== undefined ? parseInput(ed) : undefined;
                          const num = typeof val === 'number' ? val : typed ? (typed.k === 'num' ? typed.v : undefined) : typeof cell?.raw === 'number' && !cell.f ? cell.raw : undefined;
                          if (num !== undefined) shown = formatNumber(num, code, !!wb.d1904);
                        }
                        const bold = f?.b ?? !!cell?.b;
                        // V204: kursiv, unterstrichen, Ausrichtung, Füllfarbe
                        const ital = f?.i ?? !!cell?.i;
                        const under = f?.u ?? !!cell?.u;
                        const al = f?.al ?? cell?.al;
                        const fill = f?.fill ?? cell?.fill;
                        const look = { ...(al && al !== 'general' ? { textAlign: al } : {}), ...(fill && fill !== 'none' ? { background: `#${fill}`, color: '#111' } : {}) } as const;
                        const isNum = val !== undefined ? typeof val === 'number' : !!cell?.num && ed === undefined;
                        const inSel = editing && !on && anchor !== null && inBox(r, c);
                        return (
                          <td
                            key={a}
                            data-a={a}
                            aria-colindex={c + 1}
                            tabIndex={on || (!selShown && r === win.r0 && c === win.c0) ? 0 : -1}
                            onFocus={!selShown && !on ? () => go(r, c) : undefined}
                            rowSpan={m.rowSpan}
                            colSpan={m.colSpan}
                            className={`${isNum ? 'is-num' : ''}${(val !== undefined ? typeof val === 'object' && val !== null : cell?.err) ? ' is-err' : ''}${on ? ' is-sel' : ''}${inSel ? ' is-range' : ''}${ed !== undefined ? ' is-edit' : ''}${f ? ' is-fmt' : ''}${re ? ' is-calc' : ''}${calc?.unknown.has(k) ? ' is-later' : ''}${bold ? ' is-bold' : ''}${ital ? ' is-italic' : ''}${under ? ' is-under' : ''}${fill && fill !== 'none' ? ' is-filled' : ''}`}
                            style={Object.keys(look).length ? look : undefined}
                            title={re ? DT.calced : undefined}
                            aria-label={DT.cell(a, shown ?? '', ed === undefined && cell?.f ? cellText(cell).slice(1) : ed?.startsWith('=') ? ed.slice(1) : undefined) + (bold ? `, ${DT.fmtName.b.toLowerCase()}` : '') + (ital ? `, ${DT.fmtName.i.toLowerCase()}` : '') + (under ? `, ${DT.fmtName.u.toLowerCase()}` : '') + (fill && fill !== 'none' ? `, ${DT.fillSaid(FILL_COLORS.find((x) => x.id === fill)?.name ?? DT.fillCustom(fill))}` : '') + (inSel ? `, ${DT.inRange}` : '') + (ed !== undefined || f ? `, ${DT.changed}` : re ? `, ${DT.calced}` : '')}
                            onClick={(e) => go(r, c, e.shiftKey && editing)}
                            onDoubleClick={() => (go(r, c), startEdit())}
                          >
                            {shown}
                          </td>
                        );
                      })}
                      {win.c1 < cols && <td className="docx__padc" aria-hidden="true" style={{ padding: 0 }} />}
                    </tr>
                  );
                })}
                {win.r1 < rows && (
                  <tr className="docx__pad" aria-hidden="true">
                    <td colSpan={win.c1 - win.c0 + 4} style={{ height: (rows - win.r1) * cellSize.current.h, padding: 0 }} />
                  </tr>
                )}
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
export function DocDialog({ doc, onClose, onRemove, dispatch, by, onStage, startEditing, extra }: { doc: DocFile; onClose: () => void; onRemove?: () => void; dispatch?: Dispatch<Action>; by?: string; onStage?: () => void; startEditing?: boolean; /** V265: z. B. „Space: …“ */ extra?: ReactNode }) {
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
      {extra && <div className="docdlg__space">{extra}</div>}
      <DocView doc={doc} onRemove={onRemove} dispatch={dispatch} by={by} startEditing={startEditing} />
    </dialog>
  );
}
