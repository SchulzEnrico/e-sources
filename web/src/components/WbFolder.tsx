/**
 * V347 (F-281, Doc „V346 – Weiterbildungs-Dokumente in E-Sources“, W1–W12): Weiterbildungsordner im Tab – **nur lesen**.
 *
 * - Pfad `'.'`: der ganze Ordner als aufklappbarer Baum (Handouts, Lernmaterial, Prüfung oben und aufgeklappt),
 *   Neuestes zuerst, Punkt „neu“ an Dateien und Ordnern, die seit dem letzten Öffnen dazugekommen sind.
 * - Sonst: die Datei im Tab (PDF, Bild, Text über eine Blob-Adresse); andere Dateien werden heruntergeladen.
 * - Rad „Fassung“ Dunkel · Hell (gleichnamige Datei in `Druckversionen hell/`), Knopf „Drucken“ (auch Strg/⌘+P im Tab)
 *   druckt die helle Fassung, wenn es sie gibt.
 * - Tastatur: Ordner sind `<details>` (Enter/Leertaste klappt), Dateien Knöpfe; Meldungen am Ort, höchstens 2 s.
 * - Nichts wird in den Ordner geschrieben; Dateien verlassen das Gerät nie (der Gist trägt nur Tab und Pfad).
 */
import { type Dispatch, type KeyboardEvent, useEffect, useMemo, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { Workspace } from '../workspace/types';
import * as Wb from '../workspace/wbFolder';
import { WB_TEXT as T } from '../workspace/terms';
import { useNoticeTimer } from './useNoticeTimer';
import { Icon } from './Icon';
import { ModeWheel } from './ModeWheel';
import { PortalHead } from './PortalShow';
import { DocKindIcon } from './DocLook';
import { docKindOf } from '../workspace/docs';

type Fassung = 'dunkel' | 'hell';
const FKEY = 'esource.wbFassung.v1';
const loadF = (): Fassung => {
  try {
    return localStorage.getItem(FKEY) === 'hell' ? 'hell' : 'dunkel';
  } catch {
    return 'dunkel';
  }
};

/** Zustand des Ordners – hört auf `WB_EVENT`, holt beim ersten Mal den gespeicherten Zugriff. */
function useWb(): Wb.WbState {
  const [s, setS] = useState<Wb.WbState>(Wb.wbState());
  useEffect(() => {
    const on = () => setS(Wb.wbState());
    window.addEventListener(Wb.WB_EVENT, on);
    void Wb.restoreWb().then(on);
    return () => window.removeEventListener(Wb.WB_EVENT, on);
  }, []);
  return s;
}

/** Meldung am Ort, nach höchstens 2 s weg (Enrico 06.12.). */
function useMsg(): [string, (t: string) => void] {
  const [msg, setMsg] = useState('');
  const timer = useNoticeTimer();
  const say = (text: string) => {
    setMsg(text);
    timer.arm(() => setMsg(''), 1, 2000);
  };
  return [msg, say];
}

function download(file: File, name: string) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Datei drucken: PDF/Bild in einem unsichtbaren Rahmen laden und dessen Druck öffnen. */
async function printFile(path: string): Promise<boolean> {
  const f = await Wb.readWbFile(path);
  const url = URL.createObjectURL(new Blob([f], { type: Wb.mimeOf(path) }));
  const fr = document.createElement('iframe');
  fr.className = 'wb__printframe';
  fr.setAttribute('aria-hidden', 'true');
  fr.tabIndex = -1;
  fr.src = url;
  document.body.appendChild(fr);
  return new Promise((ok) => {
    fr.onload = () => {
      window.setTimeout(() => {
        try {
          fr.contentWindow?.focus();
          fr.contentWindow?.print();
          ok(true);
        } catch {
          window.open(url, '_blank', 'noopener');
          ok(false);
        }
        window.setTimeout(() => (fr.remove(), URL.revokeObjectURL(url)), 60_000);
      }, 250);
    };
  });
}

export function PortalFolder(p: { ws: Workspace; dispatch: Dispatch<Action>; panelId: string; tabId: string; path: string; onBack: () => void }) {
  const st = useWb();
  const [msg, say] = useMsg();
  const show = (path: string) => p.dispatch({ type: 'tabShow', id: p.panelId, tab: p.tabId, folder: path });
  const connect = async (pickNew = false) => {
    try {
      const r = await Wb.connectWb(pickNew);
      if (r.kind === 'ok') say(T.connected(r.entries.length));
    } catch {
      say(T.cancelled);
    }
  };
  const isRoot = p.path === Wb.WB_ROOT;
  const name = isRoot ? Wb.WB_NAME : Wb.fileInfo(p.path).title;

  let body: React.ReactNode;
  if (st.kind === 'unsupported') body = <p className="win__hint wb__hint">{T.unsupported}</p>;
  else if (st.kind === 'none' || st.kind === 'ask')
    body = (
      <div className="wb__connect">
        <p className="win__hint wb__hint">{st.kind === 'ask' ? T.askHint(st.name) : T.noneHint}</p>
        <button type="button" className="newin__btn" onClick={() => void connect(false)} title={st.kind === 'ask' ? T.askBtnHint : T.pickBtnHint}>
          <Icon name="library" size={16} />
          {st.kind === 'ask' ? T.askBtn : T.pickBtn}
        </button>
      </div>
    );
  else if (isRoot) body = <WbTree ws={p.ws} st={st} onOpen={show} say={say} />;
  else body = <WbFile st={st} path={p.path} onTree={() => show(Wb.WB_ROOT)} say={say} />;

  return (
    <div className="pnote pdoc wb" data-explain="wbFolder">
      <PortalHead tab={p.tabId} icon={isRoot ? 'catFolder' : 'docPdf'} name={name} onBack={p.onBack}>
        {!isRoot && (
          <button type="button" className="newin__btn wb__up" onClick={() => show(Wb.WB_ROOT)} title={T.toTreeHint}>
            <Icon name="back" size={16} />
            {T.toTree}
          </button>
        )}
        {isRoot && st.kind === 'ok' && (
          <button
            type="button"
            className="newin__btn"
            onClick={() => void Wb.rescanWb().then((r) => r.kind === 'ok' && say(T.rescanned(r.entries.length)))}
            title={T.rescanHint}
          >
            <Icon name="reload" size={16} />
            {T.rescan}
          </button>
        )}
      </PortalHead>
      {msg && (
        <p className="ppick__msg wb__msg" role="status">
          {msg}
        </p>
      )}
      <div className="pnote__body wb__body">{body}</div>
    </div>
  );
}

function WbTree(p: { ws: Workspace; st: Extract<Wb.WbState, { kind: 'ok' }>; onOpen: (path: string) => void; say: (t: string) => void }) {
  const tree = useMemo(() => Wb.buildTree(p.st.entries, p.st.name), [p.st.entries, p.st.name]);
  // „neu“ seit dem letzten Öffnen – einmal beim Öffnen festhalten, dann als gesehen merken
  const [fresh] = useState(() => Wb.newSince(p.st.entries, Wb.wbLastSeen()));
  useEffect(() => Wb.wbMarkSeen(), []);
  const freshDirs = useMemo(() => Wb.dirsWithNew(fresh), [fresh]);
  // V348: welche Dateien eine helle Druckfassung haben (Etikett „Hell“)
  // V348 (R8): helle Fassung über den gleichen relativen Pfad (auch unter „Ukrainisch/“)
  const lights = useMemo(() => new Set(p.st.entries.filter((e) => !Wb.isLightPath(e.path) && Wb.lightOf(e.path, p.st.entries)).map((e) => e.path)), [p.st.entries]);
  const open = async (path: string) => {
    if (Wb.fileKind(path) !== 'other') return p.onOpen(path);
    try {
      download(await Wb.readWbFile(path), path.split('/').pop() ?? 'Datei');
      p.say(T.downloaded);
    } catch {
      p.say(T.unreadable);
    }
  };
  if (!tree.count) return <p className="win__hint wb__hint">{T.empty}</p>;
  const ctx: TreeCtx = { ws: p.ws, fresh, freshDirs, lights, onOpen: (x) => void open(x) };
  return (
    <div className="wb__tree" role="group" aria-label={T.treeLabel}>
      <p className="wb__summary">
        {T.summary(tree.count, fresh.size, p.st.at)}
      </p>
      {p.st.error && <p className="win__hint wb__hint">{T.error(p.st.error)}</p>}
      <WbDirView d={tree} top ctx={ctx} />
    </div>
  );
}

type TreeCtx = { ws: Workspace; fresh: Set<string>; freshDirs: Set<string>; lights: Set<string>; onOpen: (path: string) => void };

function WbDirRow(p: { d: Wb.WbDir; open?: boolean; ctx: TreeCtx }) {
  return (
    <li>
      <details className="wb__dir" open={p.open || undefined}>
        <summary title={`${p.d.name} – ${T.dirHint(p.d.count)}`}>
          <span className="wb__chev" aria-hidden="true">
            <Icon name="chevronRight" size={14} />
          </span>
          <span className="wb__dicon" aria-hidden="true">
            <Icon name="catFolder" size={16} />
          </span>
          <span className="wb__dirname">{Wb.dirLabel(p.d.name)}</span>
          <span className="wb__count" aria-label={T.dirHint(p.d.count)}>
            {p.d.count}
          </span>
          {p.ctx.freshDirs.has(p.d.path) && (
            <span className="wb__new" title={T.newDirHint}>
              {T.newMark}
            </span>
          )}
        </summary>
        <WbDirView d={p.d} ctx={p.ctx} />
      </details>
    </li>
  );
}

function WbDirView(p: { d: Wb.WbDir; top?: boolean; ctx: TreeCtx }) {
  const main = p.top ? p.d.dirs.filter((d) => Wb.WB_TOP.includes(d.name)) : p.d.dirs;
  const rest = p.top ? p.d.dirs.filter((d) => !Wb.WB_TOP.includes(d.name)) : [];
  return (
    <ul className={p.top ? 'wb__list wb__list--top' : 'wb__list'}>
      {main.map((d) => (
        <WbDirRow key={d.path} d={d} open={p.top} ctx={p.ctx} />
      ))}
      {rest.length > 0 && (
        <li className="wb__sep" aria-hidden="true">
          {T.moreDirs}
        </li>
      )}
      {rest.map((d) => (
        <WbDirRow key={d.path} d={d} ctx={p.ctx} />
      ))}
      {p.d.files.map((f) => {
        const k = Wb.fileKind(f.path);
        const info = Wb.fileInfo(f.path);
        const file = f.path.slice(f.path.lastIndexOf('/') + 1);
        const light = p.ctx.lights.has(f.path);
        const meta = [info.kind, info.day, info.date, info.ext, Wb.sizeText(f.size)].filter(Boolean).join(' · ');
        return (
          <li key={f.path}>
            <button type="button" className="wb__file" data-kind={k} onClick={() => p.ctx.onOpen(f.path)} title={`${file}\n${k === 'other' ? T.downloadHint : T.openHint}`}>
              <span className="wb__ficon">
                <DocKindIcon ws={p.ctx.ws} kind={docKindOf(file)} size={18} />
              </span>
              <span className="wb__ftext">
                <span className="wb__fname">{info.title}</span>
                {meta && <span className="wb__fmeta">{meta}</span>}
              </span>
              {light && (
                <span className="wb__tag" title={T.lightHint}>
                  {T.light}
                </span>
              )}
              {k === 'other' && <Icon name="download" size={14} />}
              {p.ctx.fresh.has(f.path) && <span className="wb__new">{T.newMark}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function WbFile(p: { st: Extract<Wb.WbState, { kind: 'ok' }>; path: string; onTree: () => void; say: (t: string) => void }) {
  const [fassung, setFassungState] = useState<Fassung>(loadF);
  const setFassung = (f: Fassung) => {
    setFassungState(f);
    try {
      localStorage.setItem(FKEY, f);
    } catch {
      /* nur bis zum Neuladen */
    }
  };
  const light = Wb.lightOf(p.path, p.st.entries);
  const dark = Wb.darkOf(p.path, p.st.entries);
  const shown = fassung === 'hell' ? (light ?? p.path) : (dark ?? p.path);
  const kind = Wb.fileKind(shown);
  const [url, setUrl] = useState('');
  const [text, setText] = useState<string | null>(null);
  const [fail, setFail] = useState(false);
  useEffect(() => {
    let alive = true;
    let made = '';
    setUrl('');
    setText(null);
    setFail(false);
    void Wb.readWbFile(shown)
      .then(async (f) => {
        if (!alive) return;
        if (kind === 'text') return setText(await f.text());
        made = URL.createObjectURL(new Blob([f], { type: Wb.mimeOf(shown) }));
        setUrl(made);
      })
      .catch(() => alive && setFail(true));
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [shown, kind]);
  const print = async () => {
    const target = light ?? shown;
    try {
      p.say(light ? T.printingLight : T.printing);
      await printFile(target);
    } catch {
      p.say(T.unreadable);
    }
  };
  const keys = (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'p') {
      e.preventDefault();
      e.stopPropagation();
      void print();
    }
  };
  const save = async () => {
    try {
      download(await Wb.readWbFile(shown), shown.split('/').pop() ?? 'Datei');
      p.say(T.downloaded);
    } catch {
      p.say(T.unreadable);
    }
  };
  const missing = !p.st.entries.some((e) => e.path === p.path);
  return (
    <div className="wb__file-view" onKeyDown={keys}>
      <div className="wb__bar" role="group" aria-label={T.barLabel}>
        <span className="layouts__label pj__wheel ppick__wheel" title={light || dark !== p.path ? T.fassungHint : T.fassungNone}>
          <span aria-hidden="true">{T.fassung}</span>
          <ModeWheel
            label={light || dark !== p.path ? T.fassungHint : T.fassungNone}
            value={fassung}
            onChange={(f) => setFassung(f as Fassung)}
            options={[
              { id: 'dunkel', name: T.dark, hint: T.darkHint },
              { id: 'hell', name: T.light, hint: light ? T.lightHint : T.lightNone },
            ]}
          />
        </span>
        <button type="button" className="newin__btn" onClick={() => void print()} title={light ? T.printLightHint : T.printHint}>
          <Icon name="export" size={16} />
          {T.print}
        </button>
        <button type="button" className="newin__btn" onClick={() => void save()} title={T.saveHint}>
          <Icon name="download" size={16} />
          {T.save}
        </button>
        {fassung === 'hell' && !light && <span className="win__hint wb__note">{T.lightNone}</span>}
      </div>
      {missing || fail ? (
        <div className="wb__connect">
          <p className="win__hint wb__hint">{missing ? T.missing : T.unreadable}</p>
          <button type="button" className="newin__btn" onClick={p.onTree} title={T.toTreeHint}>
            <Icon name="back" size={16} />
            {T.toTree}
          </button>
        </div>
      ) : kind === 'text' ? (
        text === null ? <p className="win__hint wb__hint">{T.loading}</p> : <pre className="wb__text" tabIndex={0}>{text}</pre>
      ) : !url ? (
        <p className="win__hint wb__hint">{T.loading}</p>
      ) : kind === 'image' ? (
        <img className="wb__img" src={url} alt={Wb.niceName(shown)} />
      ) : kind === 'pdf' ? (
        <iframe className="wb__pdf" src={url} aria-label={Wb.niceName(shown)} />
      ) : (
        <p className="win__hint wb__hint">{T.otherKind}</p>
      )}
    </div>
  );
}

/**
 * V348 (F-281 Schritt 3, Doc V346 W1–W12): Library-Kategorie „Weiterbildung KAM“ – in den Sources, nur lesen.
 * Steht unter den eigenen Kategorien, gehört aber nicht zu den Lesezeichen (nichts wird gespeichert, nichts geändert).
 * Die Suche der Library sucht mit (Umlaute und Unterstriche egal); leer: die neuesten Dateien.
 * Klick öffnet die Datei als Tab-Art „Ordner“ – zeigt der Tab eine Seite, in einem neuen Tab.
 */
export function WbLibraryGroup(p: { query: string; onShow: (path: string) => void }) {
  const s = useWb();
  const [msg, say] = useMsg();
  const q = p.query.trim();
  const hits = useMemo(() => (s.kind === 'ok' ? Wb.searchWb(s.entries, q, q ? 30 : 8) : []), [s, q]);
  if (s.kind === 'unsupported') return q ? null : <section className="bm-group wb-lib"><div className="bm-cat"><span className="bm-cat__name"><Icon name="catFolder" size={14} className="icon bm-cat__icon" />{Wb.WB_NAME}</span></div><p className="bm-hint">{T.unsupported}</p></section>;
  if (q && s.kind === 'ok' && hits.length === 0) return null;
  if (q && s.kind !== 'ok') return null;
  const connect = async () => {
    try {
      const r = await Wb.connectWb();
      if (r.kind === 'ok') say(T.connected(r.entries.length));
    } catch {
      say(T.cancelled);
    }
  };
  return (
    <section className="bm-group wb-lib" aria-label={T.libLabel}>
      <div className="bm-cat">
        <span className="bm-cat__name">
          <Icon name="catFolder" size={14} className="icon bm-cat__icon" />
          {Wb.WB_NAME}
        </span>
        {s.kind === 'ok' && (
          <button type="button" className="wb-lib__all" onClick={() => p.onShow(Wb.WB_ROOT)} title={T.libAllHint}>
            {T.libAll(s.entries.length)}
          </button>
        )}
      </div>
      {s.kind === 'none' && (
        <div className="wb-lib__connect">
          <p className="bm-hint">{T.noneHint}</p>
          <button type="button" className="drawer__primary" onClick={() => void connect()} title={T.pickBtnHint}>
            {T.pickBtn}
          </button>
        </div>
      )}
      {s.kind === 'ask' && (
        <div className="wb-lib__connect">
          <p className="bm-hint">{T.askHint(s.name)}</p>
          <button type="button" className="drawer__primary" onClick={() => void connect()} title={T.askBtnHint}>
            {T.askBtn}
          </button>
        </div>
      )}
      {s.kind === 'ok' && (
        <ul className="bm-list">
          {hits.map((e) => {
            const k = Wb.fileKind(e.path);
            return (
              <li key={e.path} className="bm-item wb-lib__item">
                <button type="button" className="bm-open" onClick={() => p.onShow(e.path)} title={`${e.path}\n${T.libOpenHint}`}>
                  <span className="bm-title">
                    <Icon name={k === 'other' ? 'download' : k === 'pdf' ? 'docPdf' : k === 'image' ? 'image' : 'doc'} size={14} />
                    {Wb.fileInfo(e.path).title}
                  </span>
                  <span className="bm-host">{[Wb.fileInfo(e.path).day, Wb.fileInfo(e.path).date, Wb.dirOf(e.path).split('/').map(Wb.dirLabel).join(' › ') || s.name].filter(Boolean).join(' · ')}</span>
                </button>
              </li>
            );
          })}
          {!q && hits.length === 0 && <li className="bm-empty">{T.empty}</li>}
        </ul>
      )}
      {!q && s.kind === 'ok' && <p className="bm-hint wb-lib__more">{T.libNewest}</p>}
      <p className="wb-lib__msg" role="status" aria-live="polite">
        {msg}
      </p>
    </section>
  );
}

