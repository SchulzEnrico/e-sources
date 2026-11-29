import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { DocFile } from '../workspace/docs';
import { sizeText } from '../workspace/docs';
import { getDoc } from '../workspace/docStore';
import { readZip, unzipEntry } from '../workspace/zipRead';
import { readDocx, type WBlock, type WordDoc, type WRun } from '../workspace/docxRead';
import { addr, mergeAt, readXlsx, type Workbook } from '../workspace/xlsxRead';
import { DOC_TEXT as DT } from '../workspace/terms';
import { ModeWheel } from './ModeWheel';
import { Icon } from './Icon';

/**
 * V189 (F-148 Stufe D1, Doc „V188 – Word und Excel im Portal“, W4–W11, W27): Dokument ansehen – Word als Blatt Papier
 * (F-232), Excel als Tabelle mit Blatt-Rad, fester Kopfzeile A, B, C und Zeilennummern, Formel der gewählten Zelle
 * unten; PDF, Bild und Text zeigt der Browser selbst. Nur lesen (D2 bringt Bearbeiten). Makros laufen nie, nichts
 * wird von außen nachgeladen; Links öffnen erst auf Klick (Adresse im Tooltip).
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

export function DocView({ doc, onRemove }: { doc: DocFile; onRemove?: () => void }) {
  const [state, setState] = useState<Loaded>({ st: 'loading' });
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
  }, [doc.id, doc.kind]);

  const url = 'url' in state ? state.url : undefined;
  const macros = doc.macro || (state.st === 'word' && state.doc.macros) || (state.st === 'excel' && state.wb.macros);
  const at = new Date(doc.at).toLocaleDateString('de-DE');
  return (
    <div className="docv">
      <div className="docv__bar">
        <Icon name="doc" size={16} />
        <span className="docv__name">{doc.name}</span>
        <span className="docv__meta">{DT.meta(DT.kinds[doc.kind] ?? '', sizeText(doc.size), at, doc.dev)}</span>
        <span className="grow" />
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
      {macros && (
        <p className="docv__note" role="note">
          {DT.macros}
        </p>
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
          <WordSheet d={state.doc} pics={state.pics} />
        ) : state.st === 'excel' ? (
          <ExcelBook wb={state.wb} />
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

function blocks(bs: WBlock[], pics: Record<string, string>): ReactNode[] {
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
            {runs(p.runs, pics)}
          </li>,
        );
        i++;
      }
      out.push(kind ? <ol key={`l${start}`}>{items}</ol> : <ul key={`l${start}`}>{items}</ul>);
      continue;
    }
    if (b.k === 'p') {
      const style = b.align ? { textAlign: b.align } : undefined;
      const kids = b.runs.length ? runs(b.runs, pics) : ' ';
      const L = b.level ? Math.min(6, b.level + 1) : 0;
      out.push(
        L === 2 ? <h2 key={i} style={style}>{kids}</h2> : L === 3 ? <h3 key={i} style={style}>{kids}</h3> : L === 4 ? <h4 key={i} style={style}>{kids}</h4> : L >= 5 ? <h5 key={i} style={style}>{kids}</h5> : <p key={i} style={style}>{kids}</p>,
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
                  <tr key={ri}>{r.cells.map((c, ci) => <th key={ci} scope="col">{blocks(c, pics)}</th>)}</tr>
                ))}
              </thead>
            )}
            <tbody>
              {body.map((r, ri) => (
                <tr key={ri}>{r.cells.map((c, ci) => <td key={ci}>{blocks(c, pics)}</td>)}</tr>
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

function WordSheet({ d, pics }: { d: WordDoc; pics: Record<string, string> }) {
  return (
    <article className="docw" tabIndex={0}>
      {d.header && (
        <p className="docw__hf" aria-label={DT.header}>
          {d.header}
        </p>
      )}
      {blocks(d.blocks, pics)}
      {d.footer && (
        <p className="docw__hf docw__hf--foot" aria-label={DT.footer}>
          {d.footer}
        </p>
      )}
    </article>
  );
}

// ---------- Excel ----------

function ExcelBook({ wb }: { wb: Workbook }) {
  const first = Math.max(0, wb.sheets.findIndex((s) => !s.hidden));
  const [si, setSi] = useState(first);
  const s = wb.sheets[si] ?? wb.sheets[0];
  const rows = Math.min(s?.rows ?? 0, MAX_ROWS);
  const cols = Math.min(s?.cols ?? 0, MAX_COLS);
  const [sel, setSel] = useState({ r: 1, c: 1 });
  const grid = useRef<HTMLTableElement>(null);
  useEffect(() => setSel({ r: 1, c: 1 }), [si]);
  const cur = s?.cells[addr(sel.r, sel.c)];
  const options = useMemo(() => wb.sheets.map((x, i) => ({ id: String(i), name: x.hidden ? DT.hiddenSheet(x.name) : x.name, icon: 'table' as const, hint: DT.sheetHint })), [wb]);
  const go = (r: number, c: number) => {
    const next = { r: Math.max(1, Math.min(rows || 1, r)), c: Math.max(1, Math.min(cols || 1, c)) };
    setSel(next);
    requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>(`[data-a="${addr(next.r, next.c)}"]`)?.focus());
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
    }
  };
  if (!s) return <p className="docv__note">{DT.empty}</p>;
  const colLetters = Array.from({ length: cols }, (_, i) => addr(1, i + 1).replace(/\d+$/, ''));
  return (
    <div className="docx">
      {wb.sheets.length > 1 && (
        <div className="docx__sheets">
          <span className="menu__wheel-cap" aria-hidden="true">{DT.sheet}</span>
          <ModeWheel label={DT.sheet} value={String(si)} onChange={(id) => setSi(+id)} options={options} />
        </div>
      )}
      {rows === 0 ? (
        <p className="docv__note">{DT.empty}</p>
      ) : (
        <>
          <div className="docx__wrap">
            <table className="docx__grid" ref={grid} aria-label={DT.grid(s.name)} onKeyDown={onKey}>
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
                        const on = sel.r === r && sel.c === c;
                        return (
                          <td
                            key={a}
                            data-a={a}
                            tabIndex={on ? 0 : -1}
                            rowSpan={m.rowSpan}
                            colSpan={m.colSpan}
                            className={`${cell?.num ? 'is-num' : ''}${cell?.err ? ' is-err' : ''}${on ? ' is-sel' : ''}`}
                            aria-label={DT.cell(a, cell?.v ?? '', cell?.f)}
                            onClick={() => go(r, c)}
                          >
                            {cell?.v}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="docx__fx" aria-label={DT.formula} aria-live="polite">
            <span className="docx__fxaddr">{addr(sel.r, sel.c)}</span>
            <span className="docx__fxval">{cur?.f ? `=${cur.f}` : (cur?.v ?? '')}</span>
          </p>
          {(s.rows > rows || s.cols > cols) && <p className="docv__note">{DT.cut(rows, cols)}</p>}
        </>
      )}
    </div>
  );
}

/** Dokument groß über dem Desk (modal, Esc schließt) – D1; ab D2 auch als Tab und als Reiter im Pad. */
export function DocDialog({ doc, onClose, onRemove }: { doc: DocFile; onClose: () => void; onRemove?: () => void }) {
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
      <DocView doc={doc} onRemove={onRemove} />
    </dialog>
  );
}
