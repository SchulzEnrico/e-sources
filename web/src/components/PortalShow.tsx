/**
 * V160 (Entscheidung V159 „Portale: leerer Tab, Notizen und Projekte anzeigen“, Option B mit P1–P8):
 * - `PortalPick`: leerer Tab – oben frei das ES-Zeichen (nie etwas darüber), darunter die Leiste wie die Kopfleiste:
 *   Rad „Zeigen“ (Seite · Notizen · Projekt), je nach Stellung Rad „Sheet“ bzw. „Projekt“ + „Ansicht“ und Knopf „Zeigen“,
 *   bei „Seite“ die Portal-Funktionen (Adresse, Library, Stapeln, Schließen). Anlegen gibt es hier nicht mehr (P7).
 * - `PortalSheet`: Tab zeigt ein vorhandenes Sheet bzw. Board – dieselben Bauteile wie im Pad (P3, P8).
 * - `PortalProject`: Tab zeigt ein Projekt mit Ansicht – dieselben Bauteile wie im Project Desk (P4, P5).
 * - V193 (F-148 D1, Doc V188 W8): `PortalDoc`: Tab zeigt ein Dokument – derselbe `DocView` wie im Dokument-Fenster;
 *   im leeren Tab Rad „Zeigen“ › „Dokument“ mit Rad „Dokument“ an derselben Stelle wie „Sheet“ bzw. „Projekt“.
 */
import { type Dispatch, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { NoteViewKind, Tab, Workspace } from '../workspace/types';
import * as No from '../workspace/notes';
import * as Pd from '../workspace/pads';
import { projectsOf, projectById } from '../workspace/projects';
import { DOCS_ALL, pickName } from '../workspace/workspace';
import { PORTAL_SHOW_TEXT as T, PSP_TEXT, NOTE_TEXT } from '../workspace/terms';
import { ModeWheel } from './ModeWheel';
import { MoreLine } from './MoreLine';
import { noticeLater } from '../workspace/flash';
import { Icon } from './Icon';
import { FlowMark } from './FreeMark';
import { NoteBlock } from './Pad';
import { NoteTab } from './NoteTab';
import { TodoSheet } from './SheetViews';
import { KanbanSheet } from './KanbanSheet';
import { MatrixSheet } from './MatrixSheet';
import { ProjectViewBody, VIEWS, type ProjectView } from './ProjectCockpit';
import type { IconName } from '../workspace/icons';
import { docById, docsList, sizeText } from '../workspace/docs';
import { DOC_TEXT } from '../workspace/terms';
import { DocView, FileName } from './DocView';
import { DocsList } from './NoteDocs';

type Kind = 'page' | 'notes' | 'project' | 'doc' | 'folder';
// V347 (F-281, Doc V346 W2): fünfte Stellung „Ordner“ – der Weiterbildungsordner, nur lesend
const KINDS: Kind[] = ['page', 'notes', 'project', 'doc', 'folder'];
const KIND_ICON: Record<NoteViewKind, IconName> = { block: 'note', todo: 'todo', kanban: 'kanban', eisenhower: 'matrix' };

/** Letzte Wahl je Gerät (Rad „Zeigen“, Sheet, Projekt, Ansicht) – damit ein neuer leerer Tab gleich passend steht. */
const KEY = 'esource.portalShow.v1';
type Saved = { kind?: Kind; sheet?: string; project?: string; view?: string; doc?: string };
const load = (): Saved => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
};
const save = (s: Saved) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* nur bis zum Neuladen */
  }
};

/** Wechsel in den Notizen- bzw. Project Desk (App hört darauf). */
export const DESK_MODE_EVENT = 'esource:deskmode';
const toMode = (m: 'notes' | 'projects') => window.dispatchEvent(new CustomEvent(DESK_MODE_EVENT, { detail: m }));

/**
 * Meldung am Ort (Regel „#perfekte Fokussierung“): „Tab zeigt …“ bzw. „Tab ist wieder leer“ geht mit in die neue
 * Anzeige des Tabs und steht dort in der Kopfzeile bzw. unter der Leiste – nicht unten am Bildschirmrand.
 */
let carried: { tab: string; text: string } | null = null;
export const carryPortalMsg = (tab: string, text: string) => void (carried = { tab, text });
function useCarried(tab: string): string {
  const [msg, setMsg] = useState(() => (carried?.tab === tab ? carried.text : ''));
  useEffect(() => {
    if (carried?.tab === tab) carried = null;
    if (!msg) return;
    const t = noticeLater(() => setMsg(''), 2);
    return () => window.clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return msg;
}

function Wheel({ label, w, children }: { label: string; w?: string; children: React.ReactNode }) {
  return (
    <span className="layouts__label pj__wheel ppick__wheel" data-w={w}>
      <span aria-hidden="true">{label}</span>
      {children}
    </span>
  );
}

/** V234 (F-257, ZT2): Platz ohne passende Wahl – ausgegraut mit „–“, damit nichts verrutscht. */
function Empty({ label, hint }: { label: string; hint: string }) {
  return (
    <span className="layouts__label pj__wheel ppick__wheel ppick__wheel--empty" title={hint}>
      <span aria-hidden="true">{label}</span>
      <span className="ppick__none" aria-label={`${label}: ${hint}`}>–</span>
    </span>
  );
}

export function PortalPick(p: {
  ws: Workspace;
  dispatch: Dispatch<Action>;
  panelId: string;
  panelName: string;
  tabId: string;
  linkOver: boolean;
  meta?: string;
  closeLocked?: boolean;
  onAddress?: () => void;
  /** V271: Adresse oder Suchbegriff aus der Adresszeile im leeren Tab öffnen. */
  onGo?: (text: string) => void;
  onLibrary: () => void;
  onStack: () => void;
  onClose: () => void;
  say: (t: string) => void;
}) {
  const { ws } = p;
  const addrRef = useRef<HTMLInputElement>(null);
  const [addr, setAddr] = useState('');
  const saved = useRef(load()).current;
  const grouped = Pd.sheetsByPad(ws);
  const sheets = grouped.map((g) => g.view);
  const projects = projectsOf(ws);
  const docs = docsList(ws, '', (k) => DOC_TEXT.kinds[k] ?? k);
  const [kind, setKindState] = useState<Kind>(saved.kind && KINDS.includes(saved.kind) ? saved.kind : 'page');
  const [sheet, setSheet] = useState(saved.sheet && sheets.some((v) => v.id === saved.sheet) ? saved.sheet : (sheets[0]?.id ?? ''));
  const [project, setProject] = useState(saved.project && projects.some((x) => x.id === saved.project) ? saved.project : (projects[0]?.id ?? ''));
  const [view, setView] = useState<ProjectView>(VIEWS.includes(saved.view as ProjectView) ? (saved.view as ProjectView) : 'brief');
  const [doc, setDoc] = useState(saved.doc && (saved.doc === DOCS_ALL || docs.some((d) => d.id === saved.doc)) ? saved.doc : (docs[0]?.id ?? ''));
  // V317: erste Raste des Rads „Dokument“ = die ganze Liste
  const listAll = { id: DOCS_ALL, name: T.docsAll };
  const remember = (patch: Saved) => save({ kind, sheet, project, view, doc, ...patch });
  const setKind = (k: Kind) => (setKindState(k), remember({ kind: k }));
  const sheetNow = sheets.find((v) => v.id === sheet) ?? sheets[0];
  const projectNow = projects.find((x) => x.id === project) ?? projects[0];
  const docNow = doc === DOCS_ALL && docs.length ? listAll : (docs.find((d) => d.id === doc) ?? docs[0]);
  const [sheetNow0, projectNow0, view0, docNow0] = [sheetNow, projectNow, view, docNow];
  const go = (over: { sheet?: string; project?: string; view?: string; doc?: string } = {}) => {
    const sheetNow = (over.sheet && sheets.find((v) => v.id === over.sheet)) || sheetNow0;
    const projectNow = (over.project && projects.find((x) => x.id === over.project)) || projectNow0;
    const view = (over.view && VIEWS.includes(over.view as ProjectView) ? over.view : view0) as ProjectView;
    const docNow = (over.doc === DOCS_ALL && docs.length ? listAll : over.doc && docs.find((d) => d.id === over.doc)) || docNow0;
    if (Object.keys(over).length) remember({ sheet: sheetNow?.id, project: projectNow?.id, view, doc: docNow?.id });
    if (kind === 'folder') {
      carryPortalMsg(p.tabId, T.shown(T.folderPick));
      p.dispatch({ type: 'tabShow', id: p.panelId, tab: p.tabId, folder: '.' });
    } else if (kind === 'doc' && docNow) {
      carryPortalMsg(p.tabId, T.shown(docNow.name));
      p.dispatch({ type: 'tabShow', id: p.panelId, tab: p.tabId, doc: docNow.id });
    } else if (kind === 'notes' && sheetNow) {
      carryPortalMsg(p.tabId, T.shown(sheetNow.name));
      p.dispatch({ type: 'tabShow', id: p.panelId, tab: p.tabId, view: sheetNow.id });
    } else if (kind === 'project' && projectNow) {
      carryPortalMsg(p.tabId, T.shown(`${projectNow.name} · ${PSP_TEXT.views[view]}`));
      p.dispatch({ type: 'tabShow', id: p.panelId, tab: p.tabId, project: projectNow.id, projectView: view });
    } else return;
    // Fokus in die neue Anzeige (Kopfzeile des Tabs)
    window.setTimeout(() => document.querySelector<HTMLElement>(`main section[data-panel-id="${p.panelId}"] .pportal__back`)?.focus({ preventScroll: true }), 60);
  };
  const enter = (e: KeyboardEvent) => {
    // Enter auf einem Rad zeigt sofort (wie „Zeigen“). V167 (Fehler): das Rad meldet seine Wahl erst nach dem
    // Ausrollen – Enter direkt nach dem Drehen zeigte noch die alte Wahl und drehte das Rad eine Raste weiter.
    // Darum hier vor dem Rad (Capture) abfangen und die sichtbare Raste (`data-at`) jedes Rads nehmen.
    if (e.key !== 'Enter' || e.altKey || e.ctrlKey || e.metaKey || !(e.target as HTMLElement).closest('.ppick__wheel')) return;
    const bar = e.currentTarget as HTMLElement;
    const at = (w: string) => bar.querySelector<HTMLElement>(`.ppick__wheel[data-w="${w}"] [role="slider"]`)?.dataset.at || undefined;
    const k = at('kind') as Kind | undefined;
    if (k && k !== kind) {
      // Art gewechselt, aber noch nicht übernommen: erst umstellen, damit die passenden Räder erscheinen
      e.preventDefault();
      e.stopPropagation();
      return setKind(k);
    }
    if (kind === 'page') return;
    e.preventDefault();
    e.stopPropagation();
    go(kind === 'notes' ? { sheet: at('sheet') } : kind === 'doc' ? { doc: at('doc') } : { project: at('project'), view: at('view') });
  };
  const msg = useCarried(p.tabId);
  const what = kind === 'folder' ? T.folderPick : kind === 'notes' ? sheetNow?.name : kind === 'doc' ? docNow?.name : kind === 'project' && projectNow ? `${projectNow.name} · ${PSP_TEXT.views[view]}` : '';

  return (
    <div className="ppick">
      {/* P1 Zusatz Enrico: das ES-Zeichen steht frei – Leiste, Texte und Knöpfe immer darunter */}
      <FlowMark />
      <p className="win__placeholder ppick__name">{pickName(p.panelName)}</p>
      {/* V234 (F-257, Doc „V234 – Leerer Tab: Rad „Zeigen“ ohne Springen“, Option A, ZT1–ZT5): fester Kasten – immer
          Zeigen · Auswahl · Ansicht · Knopf „Zeigen“ an derselben Stelle; was nicht passt, steht ausgegraut mit „–“ da (ZT2).
          Beim Drehen wechseln nur die Inhalte, nichts verrutscht unter der Maus (Enrico 14:12). */}
      <div className="ppick__bar ppick__bar--fixed" role="group" aria-label={T.group} onKeyDownCapture={enter}>
        <Wheel label={T.show} w="kind">
          <ModeWheel label={T.showHint} value={kind} onChange={(k) => setKind(k as Kind)} options={KINDS.map((k) => ({ id: k, name: T.kinds[k], hint: T.kindHint[k] }))} />
        </Wheel>
        <span className="ppick__slot ppick__slot--pick">
          {kind === 'notes' && sheets.length > 0 ? (
            <Wheel label={T.sheet} w="sheet">
              <ModeWheel
                label={T.sheetHint}
                value={sheetNow?.id ?? ''}
                onChange={(id) => (setSheet(id), remember({ sheet: id }))}
                options={grouped.map(({ view: v, pad }) => ({ id: v.id, name: v.name, hint: `${pad ? T.inPad(pad) : T.noPad} · ${No.VIEW_BASE[v.kind]} · ${No.countIn(ws, v)}` }))}
              />
            </Wheel>
          ) : kind === 'project' && projects.length > 0 ? (
            <Wheel label={T.project} w="project">
              <ModeWheel label={T.projectHint} value={projectNow?.id ?? ''} onChange={(id) => (setProject(id), remember({ project: id }))} options={projects.map((x) => ({ id: x.id, name: x.name, hint: x.name }))} />
            </Wheel>
          ) : kind === 'doc' && docs.length > 0 ? (
            <Wheel label={T.doc} w="doc">
              <ModeWheel
                label={T.docHint}
                value={docNow?.id ?? ''}
                onChange={(id) => (setDoc(id), remember({ doc: id }))}
                options={[{ id: DOCS_ALL, name: T.docsAll, hint: T.docsAllHint(docs.length) }, ...docs.map((d) => ({ id: d.id, name: d.name, hint: [DOC_TEXT.kinds[d.kind] ?? d.kind, sizeText(d.size)].filter(Boolean).join(' · ') }))]}
              />
            </Wheel>
          ) : kind === 'folder' ? (
            <span className="layouts__label pj__wheel ppick__wheel ppick__wheel--fixed" title={T.folderPickHint}>
              <span aria-hidden="true">{T.pickLabel.folder}</span>
              <span className="ppick__fixed">{T.folderPick}</span>
            </span>
          ) : (
            <Empty label={T.pickLabel[kind]} hint={kind === 'page' ? T.pickPageHint : T.pickNone} />
          )}
        </span>
        <span className="ppick__slot ppick__slot--view">
          {kind === 'project' && projects.length > 0 ? (
            <Wheel label={T.view} w="view">
              <ModeWheel label={PSP_TEXT.viewLabel} value={view} onChange={(v) => (setView(v as ProjectView), remember({ view: v }))} options={VIEWS.map((v) => ({ id: v, name: PSP_TEXT.views[v], hint: PSP_TEXT.viewHint[v] }))} />
            </Wheel>
          ) : (
            <Empty label={T.view} hint={T.viewNone} />
          )}
        </span>
        <button
          type="button"
          className={`newin__btn ppick__go${kind !== 'page' && what ? '' : ' is-off'}`}
          aria-disabled={kind !== 'page' && what ? undefined : true}
          onClick={() => kind !== 'page' && what && go()}
          title={kind !== 'page' && what ? T.goHint(what) : kind === 'page' ? T.goPage : T.pickNone}
        >
          <Icon name="check" size={16} />
          {T.go}
        </button>
      </div>
      {msg && (
        <p className="ppick__msg" role="status">
          {msg}
        </p>
      )}
      {/* ZT4: immer genau eine Hinweiszeile (+ „mehr“) – gleiche Höhe für jede Stellung */}
      <div className="ppick__hint" key={`h-${kind}`}>
        {kind === 'page' ? (
          p.linkOver || !p.onGo ? (
            <p className="win__hint ppick__one">{p.linkOver ? T.drop : T.pageHint}</p>
          ) : (
            // V271: Adresszeile direkt im leeren Tab (Recherche zuerst) – Enter öffnet, Suchbegriff = Web-Suche
            <form
              className="ppick__addr"
              onSubmit={(e) => {
                e.preventDefault();
                const t = addr.trim();
                if (t) p.onGo?.(t);
              }}
            >
              <input
                ref={addrRef}
                value={addr}
                onChange={(e) => setAddr(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && addr && (e.stopPropagation(), setAddr(''))}
                placeholder={T.addrPlaceholder}
                aria-label={T.addrField}
                spellCheck={false}
                autoComplete="off"
                data-explain="portalAddr"
              />
              <button type="submit" className="newin__btn" title={T.addrGoHint} aria-disabled={addr.trim() ? undefined : true}>
                {T.addrGo}
              </button>
            </form>
          )
        ) : (
          <MoreLine store={kind === 'notes' ? 'portalNew' : kind === 'project' ? 'portalNewProject' : kind === 'folder' ? 'portalFolder' : 'portalDoc'} className="win__hint ppick__more">
            {kind === 'folder' ? T.folderMore : `${kind === 'notes' && !sheets.length ? `${T.noSheets} ` : kind === 'project' && !projects.length ? `${T.noProjects} ` : kind === 'doc' && !docs.length ? `${T.noDocs} ` : ''}${kind === 'notes' ? T.newInPadMore : kind === 'project' ? T.newProjectMore : doc === DOCS_ALL ? T.docsAllHint(docs.length) : T.docMore}`}
          </MoreLine>
        )}
      </div>
      {/* ZT3: Knopfreihe mit festen Plätzen – links der Weg je Stellung, rechts immer Stapeln · Portal schließen */}
      <span className="newin__row ppick__acts ppick__acts--fixed">
        <span className="ppick__left" key={`l-${kind}`}>
          {kind === 'page' ? (
            <>
              <button type="button" className="newin__btn" onClick={() => (addrRef.current ? addrRef.current.focus() : p.onAddress?.())} title={T.addressHint}>
                <Icon name="search" size={16} />
                {T.address}
              </button>
              <button type="button" className="newin__btn" onClick={p.onLibrary} title={T.libraryHint}>
                <Icon name="library" size={16} />
                {T.library}
              </button>
            </>
          ) : kind === 'project' ? (
            <button type="button" className="newin__btn" onClick={() => toMode('projects')} title={T.toProjectsHint}>
              <Icon name="project" size={16} />
              {T.toProjects}
            </button>
          ) : (
            <button type="button" className="newin__btn" onClick={() => toMode('notes')} title={T.toNotesHint}>
              <Icon name="note" size={16} />
              {T.toNotes}
            </button>
          )}
        </span>
        <span className="ppick__right">
          <button type="button" className="newin__btn" onClick={p.onStack} title={T.stackHint(p.panelName)}>
            <Icon name="stackOn" size={16} />
            {T.stack}
          </button>
          <button type="button" className={p.closeLocked ? 'newin__btn is-off' : 'newin__btn'} aria-disabled={p.closeLocked || undefined} onClick={p.onClose} title={T.closeHint}>
            <Icon name="close" size={16} />
            {T.close}
          </button>
        </span>
      </span>
      {p.meta && <p className="win__meta">{p.meta}</p>}
    </div>
  );
}

/** Kopfzeile über Sheet bzw. Projekt im Tab: Name, ggf. Rad „Ansicht“, „Andere Auswahl“. V347: auch für den Ordner-Tab. */
export const PortalHead = (p: Parameters<typeof Head>[0]) => Head(p);
function Head(p: { tab: string; icon: IconName; name: string; file?: boolean; onBack: () => void; children?: React.ReactNode }) {
  const msg = useCarried(p.tab);
  return (
    <div className="pportal__head">
      <Icon name={p.icon} size={16} />
      <span className="pportal__name" title={p.file ? p.name : undefined}>{p.file ? <FileName name={p.name} /> : p.name}</span>
      {msg && (
        <span className="pportal__msg" role="status">
          {msg}
        </span>
      )}
      {p.children}
      <button type="button" className="newin__btn pportal__back" onClick={p.onBack} title={T.otherHint}>
        <Icon name="back" size={16} />
        {T.other}
      </button>
    </div>
  );
}

export function PortalSheet(p: { ws: Workspace; dispatch: Dispatch<Action>; tabId: string; viewId: string; onBack: () => void; say: (t: string) => void }) {
  const { ws, dispatch } = p;
  const v = No.viewById(ws, p.viewId);
  const [picked, setPicked] = useState<string | undefined>(undefined);
  if (!v)
    return (
      <div className="note note--view">
        <p className="win__placeholder win__placeholder--small">{NOTE_TEXT.missingView}</p>
        <button type="button" className="newin__btn pportal__back" onClick={p.onBack} title={T.otherHint}>
          <Icon name="back" size={16} />
          {T.other}
        </button>
      </div>
    );
  const pad = (ws.pads ?? []).find((x) => x.sheets.includes(v.id));
  const desk = pad?.desk ?? '';
  return (
    <div className="pad pad--portal is-top">
      <Head tab={p.tabId} icon={KIND_ICON[v.kind]} name={v.name} onBack={p.onBack} />
      <div className="pad__body">
        {v.kind === 'block' ? (
          <NoteBlock ws={ws} dispatch={dispatch} padId={pad?.id ?? ''} sheetId={v.id} picked={picked} onPick={(n) => setPicked(n ?? undefined)} say={p.say} />
        ) : v.kind === 'todo' ? (
          <TodoSheet key={v.id} ws={ws} dispatch={dispatch} desk={desk} sheetId={v.id} say={p.say} />
        ) : v.kind === 'kanban' ? (
          <KanbanSheet key={v.id} ws={ws} dispatch={dispatch} desk={desk} sheetId={v.id} say={p.say} />
        ) : (
          <MatrixSheet key={v.id} ws={ws} dispatch={dispatch} desk={desk} sheetId={v.id} say={p.say} />
        )}
      </div>
    </div>
  );
}

export function PortalProject(p: { ws: Workspace; dispatch: Dispatch<Action>; panelId: string; tab: Tab; onBack: () => void; say: (t: string) => void }) {
  const { ws, dispatch, tab } = p;
  const pj = projectById(ws, tab.project ?? '');
  const view: ProjectView = VIEWS.includes(tab.projectView as ProjectView) ? (tab.projectView as ProjectView) : 'brief';
  const setView = (v: ProjectView) => dispatch({ type: 'tabProjectView', id: p.panelId, tab: tab.id, view: v });
  // anderes Projekt (z. B. Unterprojekt im PSP/Gantt) im selben Tab zeigen
  const pick = (id: string) => dispatch({ type: 'tabShow', id: p.panelId, tab: tab.id, project: id, projectView: view });
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    top.current?.scrollTo?.({ top: 0 });
  }, [view, pj?.id]);
  if (!pj)
    return (
      <div className="note note--view">
        <p className="win__placeholder win__placeholder--small">{T.missingProject}</p>
        <button type="button" className="newin__btn pportal__back" onClick={p.onBack} title={T.otherHint}>
          <Icon name="back" size={16} />
          {T.other}
        </button>
      </div>
    );
  return (
    <div className="projlayer pportal" ref={top}>
      <div className="pj pportal__pj">
        <Head tab={tab.id} icon="project" name={pj.name} onBack={p.onBack}>
          <Wheel label={T.view}>
            <ModeWheel label={PSP_TEXT.viewLabel} value={view} onChange={(v) => setView(v as ProjectView)} options={VIEWS.map((v) => ({ id: v, name: PSP_TEXT.views[v], hint: PSP_TEXT.viewHint[v] }))} />
          </Wheel>
        </Head>
        <ProjectViewBody ws={ws} p={pj} view={view} dispatch={dispatch} say={p.say} onView={setView} onPickProject={pick} />
      </div>
    </div>
  );
}

/** V161 (Leitsatz „gleicher Aufbau“): alter Tab mit einer einzelnen Notiz – dieselbe Kopfzeile mit „Andere Auswahl“ wie Sheet und Projekt. */
export function PortalNote(p: { ws: Workspace; dispatch: Dispatch<Action>; tabId: string; noteId: string; onBack: () => void }) {
  const n = No.noteById(p.ws, p.noteId);
  return (
    <div className="pnote">
      <Head tab={p.tabId} icon="note" name={n ? No.titleOf(n) || NOTE_TEXT.untitled : NOTE_TEXT.untitled} onBack={p.onBack} />
      <div className="pnote__body">
        <NoteTab key={p.noteId} ws={p.ws} noteId={p.noteId} dispatch={p.dispatch} />
      </div>
    </div>
  );
}

/** V193 (F-148 D1, Doc V188 W8): Dokument im Tab – dieselbe Kopfzeile mit „Andere Auswahl“, darunter `DocView`. */
/** V317: Tab zeigt die Liste aller Dokumente – dieselbe `DocsList` wie im Cockpit, Suchfeld in der Kopfzeile. */
function PortalDocs(p: { ws: Workspace; dispatch: Dispatch<Action>; tabId: string; onBack: () => void; say?: (t: string) => void }) {
  const [q, setQ] = useState('');
  return (
    <div className="pnote pdoc pdocs">
      <Head tab={p.tabId} icon="doc" name={T.docsAllName} onBack={p.onBack}>
        <input
          type="search"
          className="pdocs__find"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && q && (e.stopPropagation(), setQ(''))}
          placeholder={T.docsFind}
          aria-label={T.docsFind}
          title={T.docsFindHint}
          spellCheck={false}
          autoComplete="off"
        />
      </Head>
      <div className="pnote__body pdocs__body">
        <DocsList ws={p.ws} query={q} dispatch={p.dispatch} say={p.say} />
      </div>
    </div>
  );
}

export function PortalDoc(p: { ws: Workspace; dispatch: Dispatch<Action>; tabId: string; docId: string; onBack: () => void; say?: (t: string) => void }) {
  if (p.docId === DOCS_ALL) return <PortalDocs ws={p.ws} dispatch={p.dispatch} tabId={p.tabId} onBack={p.onBack} say={p.say} />;
  return <PortalDocOne {...p} />;
}

function PortalDocOne(p: { ws: Workspace; dispatch: Dispatch<Action>; tabId: string; docId: string; onBack: () => void }) {
  const d = docById(p.ws, p.docId);
  if (!d)
    return (
      <div className="note note--view">
        <p className="win__placeholder win__placeholder--small">{T.missingDoc}</p>
        <button type="button" className="newin__btn pportal__back" onClick={p.onBack} title={T.otherHint}>
          <Icon name="back" size={16} />
          {T.other}
        </button>
      </div>
    );
  return (
    <div className="pnote pdoc" data-doc-kind={d.kind}>
      <Head tab={p.tabId} icon="doc" name={d.name} file onBack={p.onBack}>
        <span className="pdoc__kind">{DOC_TEXT.kinds[d.kind] ?? d.kind}</span>
      </Head>
      <div className="pnote__body pdoc__body">
        <DocView key={d.id} doc={d} dispatch={p.dispatch} by={p.ws.profile?.name || undefined} inTab />
      </div>
    </div>
  );
}
