import { SpaceMenu } from './PanelFrame';
import { FIXED_TEXT } from '../workspace/terms';
import { delDoc, getDoc, putDoc } from '../workspace/docStore';
import { ProjectLogo } from './FieldMedia';
/**
 * F-206 Schritt 10 (V99): Project Desk – Projektliste und Steckbrief nach dem Vorbild der Projektübersicht in
 * MS Project (Windows) und iTaskX (Mac) sowie des Projektsteckbriefs nach IPMA ICB4; Aufbau wie das Cockpit
 * „Personen“ (NF-08 „weitestgehend gleicher Aufbau“): links die Tabelle, rechts die Informationen der gewählten
 * Zeile. Werkzeuge gleich: „+ Projekt“ oben mit „ähnlich: …“, F2 umbenennen, Entf löschen mit Rückfrage und
 * „Rückgängig“ am Ort. Tastatur (NF-03): Pfeile/Pos1/Ende wandern in der Liste, Enter springt in den Steckbrief.
 * Logik in workspace/projects.ts (V98).
 */
import { FreeMark } from './FreeMark';
import { type CSSProperties, type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { compareTasks } from '../workspace/projectCopy';
import { titleOf as noteTitle } from '../workspace/notes';
import { ProjectContents } from './ProjectContents';
import { ProjectLayout } from './ProjectLayout';
import type { ContentsEntry } from '../workspace/contents';
import type { Action } from '../workspace/useWorkspace';
import type { Project, Workspace } from '../workspace/types';
import * as Pj from '../workspace/projects';
import { hoursText } from '../workspace/focusLoad';
import { casesOf } from '../workspace/cases';
import { DIALOG_TEXT, PROJECTS_TEXT as T, TERMS } from '../workspace/terms';
import { noticeLater } from '../workspace/flash';
import { newCountOf } from '../workspace/feedback';
import { TOUR_EVENT, type TourId, requestTour, tourAutoStart } from '../workspace/tour';
import { Icon } from './Icon';
import { ModeWheel } from './ModeWheel';
import { ArrangedWheel } from './ArrangedWheel';
import { ProjectPsp } from './ProjectPsp';
import { ProjectNetwork } from './ProjectNetwork';
import { ProjectResources } from './ProjectResources';
import { ProjectGantt } from './ProjectGantt';
import { ProjectKanban } from './ProjectKanban';
import { ProjectDecisions } from './ProjectDecisions';
import { ProjectFeedback } from './ProjectFeedback';
import { ProjectSteer, STEER_EVENT, takeSteer } from './ProjectSteer';
import { takeProjectLink } from '../workspace/projectLink';
import { ProjectForms } from './ProjectForms';
import { AbbrevTips } from './AbbrevTips';
import { ABBREV_TEXT } from '../workspace/abbrevs';
import * as Fk from '../workspace/formKit';
import { newId } from '../workspace/workspace';
import { ProjectCalendar } from './ProjectCalendar';
import { useExchange, type ImportMsg } from './ProjectExchange';
import { EXCHANGE_TEXT as XT } from '../workspace/terms';
import { foreignCount } from '../workspace/foreign';
import { PROJECT_FEEDBACK_TEXT, PROJECT_FIELD_TEXT, PROJECT_SEARCH_TEXT, PROJECT_SPLIT_TEXT, PSP_TEXT, SCRUM_TEXT } from '../workspace/terms';
import * as Ps from '../workspace/persons';
import * as Dp from '../workspace/deskProject';
import { DESK_PROJECT_TEXT as DPT } from '../workspace/terms';
import { MsgLine, useMsg } from './DeskProject';
import { isCaseDesk } from '../workspace/caseDeskId';
import { sampleText, PAPER_TEXT } from '../workspace/terms';
import { ProjectCases } from './ProjectCases';
import { ProjectSheet } from './ProjectSheet';
import { LIVE_PROJECT, hasLiveProject, liveBlockedAt, liveCopyId, liveCounts, liveLocked } from '../workspace/liveProject';
import { LIVE_STAND } from '../workspace/liveProjectData';
import { shownSamples, hasSample, sampleOf, type SampleKey } from '../workspace/samples';
import { ACCENTS } from '../workspace/look';
import { DeskProjectBar } from './DeskProject';
import { MoreLine } from './MoreLine';
import { ProjectBacklog } from './ProjectBacklog';
import { ProjectSearchField } from './ProjectSearchField';
import { AxisCtx, type AxisLink, joinAxes, CompareCtx, type CompareView, CopyCtx, type CopyAnchor, type CopyBridge, type CopyPayload, isCopyDrag, readCopyDrag, startCopyDrag, useCopyBridge } from './ProjectCopyBridge';
import { focusShown } from './Overflow';
import { copyLocked, copyUndoOf, runCopy, type CopyInfo, type CopyUndo } from '../workspace/projectCopyRun';
import { DOC_DRAG } from '../workspace/docs';
import { useNoticeTimer } from './useNoticeTimer';

const explain = (t: string) => t.split(' = ').slice(1).join(' = ') || t;
/** 2026-12-21 → 21.12.2026 */
const dmy = (day: string) => `${day.slice(8, 10)}.${day.slice(5, 7)}.${day.slice(0, 4)}`;
const euro = (n: number) => `${n.toLocaleString('de-DE', { maximumFractionDigits: 2 })} €`;

/** V100 (J2): Ansicht rechts neben der Projektliste – je Gerät gemerkt; weitere (Gantt …) folgen. */
/** V252: Ansichten, die „nur in …“ selbst zeigen (keine Sammelzeile über der Seite) */
const OWN_COMPARE: readonly string[] = ['psp', 'gantt', 'risks', 'changes', 'decide', 'kanban'];
export type ProjectView = 'toc' | 'brief' | 'forms' | 'psp' | 'gantt' | 'net' | 'kanban' | 'backlog' | 'res' | 'risks' | 'changes' | 'decide' | 'feedback' | 'layout';
// V120 (F-230 Schritt 5, F-231): Kanban nach dem Netzplan – Ausführung nach der Planung
// V107 (F-225 P8, R1/R3): Risiken und Änderungen nach dem Gantt – Steuerung nach dem Plan
// V109 (F-226, G2): „Formulare“ direkt nach dem Steckbrief – Kapitel nach GPM-Leitfaden
// V115 (Schritt 10): Netzplan nach dem Gantt
// V212 (F-104 Scrum): „Backlog“ direkt nach Kanban – Ausführung agil neben Kanban
export const VIEWS: ProjectView[] = ['toc', 'brief', 'forms', 'psp', 'gantt', 'net', 'kanban', 'backlog', 'res', 'risks', 'changes', 'decide', 'feedback', 'layout'];
const VIEW_KEY = 'esource.projectView.v1';
/**
 * F-243 (V177, A4/A7): „?“ am Abkürzungs-Tooltip – ins Abkürzungsverzeichnis (Formulare › 17.1) springen; ein Kürzel
 * ohne Bedeutung wird dort als neue Zeile aufgenommen. Gibt den Sprung für `ProjectForms` zurück.
 */
export function abbrevJump(p: Project, code: string, known: boolean, dispatch: (a: Action) => void, by: string | undefined, from: string, goBack: () => void): { form: string; row?: string; code?: string; at: number; note?: string; back: { label: string; go?: () => void } } {
  // V177 (Enrico 22:00): Zurück an die Stelle – aus den Formularen zurück zum vorigen Formular, sonst zur vorigen Ansicht
  const back = from === 'forms' ? { label: ABBREV_TEXT.backForm } : { label: ABBREV_TEXT.backTo((PSP_TEXT.views as Record<string, string>)[from] ?? from), go: goBack };
  const form = Fk.GPM_D.forms.find((f) => f.id === 'abbrevs')!;
  const own = (p.abbrevs ?? []).find((a) => a.code.trim() === code);
  // V179: Kürzel aus Grundliste/Text haben keine eigene Zeile – 17.1 zeigt sie unter „Im Bericht kommen von selbst dazu“
  if (known || own) return { form: form.id, row: own?.id, ...(own ? {} : { code }), at: Date.now(), back };
  const id = newId();
  const at = Date.now();
  dispatch({ type: 'form', op: { op: 'add', pid: p.id, form, id, at, by, init: { code } } });
  return { form: form.id, row: id, at, note: ABBREV_TEXT.added(code), back };
}

function loadView(): ProjectView {
  try {
    const v = localStorage.getItem(VIEW_KEY);
    return VIEWS.includes(v as ProjectView) ? (v as ProjectView) : 'brief';
  } catch {
    return 'brief';
  }
}

/** F-225 (V105, P2): zuletzt gezeigtes Projekt – das Feedback-Fenster meldet im Project Desk dorthin. */
let lastShown: string | undefined;
export const shownProjectId = (): string | undefined => lastShown;

/** V117 (Inside): Desk dieses Fensters – zuletzt gezeigtes Projekt (PD9), merken, „Eigener Desk“ (PD2). */
export type ProjectDeskProps = { win: string; shown?: string; onShow: (id: string | undefined) => void; onOwn: (project: string, justMade?: string, sheet?: string, msg?: ImportMsg) => void; /** A538 (P12): Case aufrufen, im Cockpit „Collections“ bearbeiten */ onCase?: (id: string) => void; onCaseEdit?: (id: string) => void };

export function ProjectCockpit({ ws, dispatch, say, desk }: { ws: Workspace; dispatch: (a: Action) => void; say: (t: string) => void; desk?: ProjectDeskProps }) {
  const allRows = Pj.projectRows(ws);
  const allList = allRows.map((r) => r.project);
  // V181: Sprünge (Suche, QR-Code) kommen über ein Ereignis – immer gegen den neuesten Stand prüfen
  const wsRef = useRef(ws);
  wsRef.current = ws;
  const [sel, setSelState] = useState<string | null>(desk?.shown ?? allList[0]?.id ?? null);
  // PD9: Wechsel über den Umschalter im Kopf (oder einen Sprung) kommt von außen
  useEffect(() => {
    if (desk?.shown) setSelState(desk.shown);
  }, [desk?.shown]);
  const setSel = (id: string | null) => {
    setSelState(id);
    desk?.onShow(id ?? undefined);
  };
  const shown = allList.find((p) => p.id === sel) ?? allList[0];
  // PD3: auf einem gebundenen Desk steht in der Liste nur das gezeigte Projekt mit seinen Unterprojekten
  const boundId = desk ? Dp.boundProject(ws, desk.win) : undefined;
  const under = (id: string): boolean => id === shown?.id || (!!projectParent(id) && under(projectParent(id)!));
  const projectParent = (id: string) => allList.find((p) => p.id === id)?.parent;
  const rowsAll = boundId && shown ? allRows.filter((r) => under(r.project.id)) : allRows;
  const list = rowsAll.map((r) => r.project);
  lastShown = shown?.id;
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newParent, setNewParent] = useState('');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [asking, setAsking] = useState(false);
  /** V132 (Enrico): Projekt wählen und wechseln im Feld „Name“ – Liste klappt dort auf. */
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [undo, setUndo] = useState<{ text: string; u: Pj.ProjectUndo } | null>(null);
  const [view, setViewState] = useState<ProjectView>(loadView);
  // V247 (F-260 Schritt 2): zweite Seite – Art, Projekt, Ansicht, Breite; aktive Seite für Alt/⌥+S
  const [split, setSplitState] = useState(loadSplit);
  const [pane, setPane] = useState<1 | 2>(1);
  // V249 (Enrico 21:20): mit zwei Seiten scrollt jede Seite für sich – die geteilte Fläche füllt die sichtbare Höhe der Projekt-Ebene
  const splitRef = useRef<HTMLDivElement>(null);
  // V249 (Enrico 21:46 „das ist noch schwarz“): im hell hinterlegten aktuellen Projekt auch --glass (Zahlentripel für feste
  // Kopfzeilen/Spalten, z. B. Ressourcen) aus der echten Hintergrundfarbe ableiten – folgt Design und hell/dunkel
  const liftRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = liftRef.current;
    if (!el) return;
    const apply = () => {
      const rgb = glassOf(getComputedStyle(el).backgroundColor);
      if (rgb) el.style.setProperty('--glass', rgb);
      else el.style.removeProperty('--glass');
    };
    apply();
    const mo = new MutationObserver(() => requestAnimationFrame(apply));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style', 'class'] });
    return () => mo.disconnect();
  });
  const [splitH, setSplitH] = useState(600);
  const setSplit = (patch: Partial<ReturnType<typeof loadSplit>>) =>
    setSplitState((s0) => {
      const n = { ...s0, ...patch };
      saveSplit(n);
      return n;
    });
  // V106 (F-225 Rest, F-217): Tour „Projekte“ startet einmal von selbst beim ersten Öffnen des Project Desks
  useEffect(() => {
    if (!tourAutoStart('projects')) return;
    const t = window.setTimeout(() => requestTour('projects', true), 700);
    return () => window.clearTimeout(t);
  }, []);
  // V201 (F-217): Tour „Projekte“ zeigt Kalender, Inside, Import/Export, Steckbrief und Instanzen – die stehen nur in der
  // Ansicht „Steckbrief“; Tour „Formulare“ braucht die Formulare. Beim Start der Tour die passende Ansicht einstellen.
  const viewRef = useRef(view);
  viewRef.current = view;
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<TourId>).detail;
      if (id === 'projects' && viewRef.current !== 'brief') setView('brief');
      if (id === 'forms' && !document.querySelector('.pjf .pjf__chapter')) setView('forms');
    };
    window.addEventListener(TOUR_EVENT, on);
    return () => window.removeEventListener(TOUR_EVENT, on);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // V107 (F-225 P8, R7): „Öffnen“ an der Karte einer Meldung zeigt das Risiko bzw. die Änderung
  // V182: mit Zeitstempel – derselbe Eintrag zweimal hintereinander geöffnet setzt den Fokus erneut
  const [steerFocus, setSteerFocus] = useState<{ note: string; at: number } | undefined>(undefined);
  // V146 (F-232 P10): QR-Code bzw. Verweis eines Blatts (?projekt=…&blatt=…&zeile=…) – Projekt, Ansicht „Formulare“, Kapitel und Eintrag
  const [jump, setJump] = useState<{ form?: string; row?: string; code?: string; at: number; note?: string; back?: { label: string; go?: () => void } } | undefined>(undefined);
  // V181 (Suche, S4): Vorgang im PSP hervorheben
  const [pspFocus, setPspFocus] = useState<{ note: string; at: number } | undefined>(undefined);
  // V153/V154 (F-232 P13): Eintrag aus „Inhalt“ bzw. der Seitenleiste neben dem Blatt öffnen
  const openToc = (x: ContentsEntry) => {
    if (x.kind === 'form') {
      setJump({ form: x.id, at: Date.now() });
      setView('forms');
    } else if (x.view) setView(x.view);
  };
  useEffect(() => {
    const on = () => {
      const l = takeProjectLink();
      if (l) {
        const p = Pj.projectById(wsRef.current, l.project);
        if (!p) {
          tell(T.linkMissing);
          return;
        }
        setSel(p.id);
        // V181 (Suche, S5): ohne Formular die genannte Ansicht – ohne Angabe bleibt die zuletzt genutzte
        if (l.form) {
          setViewState('forms');
          setJump({ form: l.form, row: l.row, ...(l.code ? { code: l.code } : {}), at: Date.now() });
          tell(T.linkOpened(p.name));
          return;
        }
        if (l.view && VIEWS.includes(l.view as ProjectView)) {
          setViewState(l.view as ProjectView);
          if (l.view === 'psp' && l.note) setPspFocus({ note: l.note, at: Date.now() });
          if ((l.view === 'risks' || l.view === 'changes') && l.note) setSteerFocus({ note: l.note, at: Date.now() });
        }
        tell(PROJECT_SEARCH_TEXT.opened(l.view ? (PSP_TEXT.views as Record<string, string>)[l.view] ?? l.view : PROJECT_SEARCH_TEXT.project, p.name));
        return;
      }
      const t = takeSteer();
      if (!t) return;
      setSel(t.project);
      setViewState(t.kind === 'risk' ? 'risks' : 'changes');
      setSteerFocus({ note: t.note, at: Date.now() });
    };
    on();
    window.addEventListener(STEER_EVENT, on);
    return () => window.removeEventListener(STEER_EVENT, on);
  }, []);
  /** V106: neue Meldungen am gezeigten Projekt – Zahl am Rad „Ansicht“ (Eintrag „Meldungen“). */
  const fresh = shown ? newCountOf(ws, shown.id) : 0;
  const setView = (v: ProjectView) => {
    setViewState(v);
    // V251 (Schritt 4): gekoppelt – die zweite Seite folgt
    if (linked) setSplit({ view: v });
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* ohne Speicher: nur bis zum Neuladen */
    }
    say(`${PSP_TEXT.view}: ${PSP_TEXT.views[v]}`);
  };
  const rows = useRef(new Map<string, HTMLButtonElement>());
  const infoRef = useRef<HTMLElement>(null);
  const later = (f: () => void) => window.setTimeout(f, 0);
  const focusRow = (id: string) => later(() => rows.current.get(id)?.focus());
  useEffect(() => {
    if (!picking) return;
    later(() => focusShown(document.querySelector<HTMLElement>('.pj__pick [aria-selected="true"]')));
    const away = (e: MouseEvent) => !(e.target as Element)?.closest?.('.pj__namecell') && setPicking(false);
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [picking]);
  useEffect(() => {
    if (!note) return;
    const t = noticeLater(() => setNote(''));
    return () => window.clearTimeout(t);
  }, [note]);
  useEffect(() => {
    if (!undo) return;
    const t = noticeLater(() => setUndo(null), 3);
    return () => window.clearTimeout(t);
  }, [undo]);
  // V159: Höhe der festen Projektzeile als --pj-sticky – darunter kleben Inhaltsleiste und Köpfe, statt verdeckt zu werden
  const stickyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stickyRef.current;
    const host = el?.closest<HTMLElement>('.pj');
    if (!el || !host || typeof ResizeObserver === 'undefined') return;
    // V159 (Enrico 14:29): auch die Kopfzeile „Projektliste“ bleibt stehen – die Projektzeile klebt darunter
    const head = host.querySelector<HTMLElement>(':scope > header');
    const set = () => {
      host.style.setProperty('--pj-headh', `${Math.round(head?.getBoundingClientRect().height ?? 0)}px`);
      host.style.setProperty('--pj-sticky', `${Math.round(el.getBoundingClientRect().height + (head?.getBoundingClientRect().height ?? 0))}px`);
      // Tab-Fokus und „ins Bild holen“ landen unter den festen Zeilen, nicht dahinter (WCAG 2.4.11)
      const layer = host.closest<HTMLElement>('.projlayer');
      if (layer) layer.style.scrollPaddingTop = `${Math.round(el.getBoundingClientRect().height + (head?.getBoundingClientRect().height ?? 0)) + 8}px`;
    };
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    if (head) ro.observe(head);
    return () => {
      ro.disconnect();
      host.style.removeProperty('--pj-sticky');
      host.style.removeProperty('--pj-headh');
    };
  });
  const tell = (t: string) => (setNote(t), say(t));
  // V234 (F-255, PJ4): „Importieren …“ steht jetzt hier neben „+ Projekt“ (vorher im Desk-Menü „Projekt …“) – Meldung am Knopf,
  // das neue Projekt wird gezeigt und bekommt wie bisher einen eigenen Desk (Meldung samt Rückgängig geht mit)
  const [hMsg, hShow, hClear] = useMsg();
  const hx = useExchange(ws, dispatch, (t, u) => (hShow(t, u), say(t)), (pid, name, sheet, m) => (setSel(pid), desk?.onOwn(pid, name, sheet, m)));
  const full = allList.length >= Pj.PROJECTS_MAX;
  const similar = newName.trim() ? Pj.similarProjects(ws, newName) : [];

  const openAdd = (parent = '') => (setAdding(true), setNewParent(parent), setError(''));
  const addSample = (key: SampleKey) => {
    const sm = sampleOf(key);
    dispatch({ type: 'sampleProject', on: true, key });
    setSel(sm.id);
    tell(sampleText(sm).addedHere);
    focusRow(sm.id);
  };
  const create = () => {
    const name = newName.trim();
    if (!name) return;
    const same = allList.find((p) => p.name.toLocaleLowerCase('de') === name.toLocaleLowerCase('de'));
    if (same) {
      setAdding(false);
      setNewName('');
      setSel(same.id);
      tell(T.exists(same.name));
      return focusRow(same.id);
    }
    const extra = newParent ? { parent: newParent } : {};
    const r = Pj.addProject(ws, name, extra);
    if (!r) return setError(T.full(Pj.PROJECTS_MAX));
    dispatch({ type: 'projectAdd', name, extra });
    setAdding(false);
    setNewName('');
    setSel(r.id);
    tell(T.created(name));
    focusRow(r.id);
  };
  const askRemove = (p: Project) => (setSel(p.id), setAsking(true), setError(''));
  const remove = () => {
    if (!shown) return;
    const r = Pj.removeProject(ws, shown.id);
    setAsking(false);
    if (!r) return;
    dispatch({ type: 'projectRemove', id: shown.id });
    // V117 (PD6): gebundene Desks bleiben und werden gelöst – am Ort gesagt, „Rückgängig“ bindet wieder
    const text = T.removed(shown.name) + DPT.removed(Dp.desksOf(ws, shown.id).length);
    say(`${text} ${T.undo}?`);
    setUndo({ text, u: r.undo });
    const i = allList.findIndex((p) => p.id === shown.id);
    const next = allList.filter((p) => p.id !== shown.id)[Math.max(0, i - 1)];
    setSel(next?.id ?? null);
    later(() => document.getElementById('pj-undo')?.focus());
  };
  const startRename = (p: Project) => (setRenaming(p.id), setDraft(p.name), setError(''));

  const onRowKey = (e: KeyboardEvent, i: number) => {
    let j = -1;
    if (e.key === 'ArrowDown') j = Math.min(list.length - 1, i + 1);
    else if (e.key === 'ArrowUp') j = Math.max(0, i - 1);
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = list.length - 1;
    else if (e.key === 'F2') return e.preventDefault(), startRename(list[i]);
    else if (e.key === 'Delete' || e.key === 'Backspace') return e.preventDefault(), askRemove(list[i]);
    else if (e.key === 'Enter') {
      e.preventDefault();
      setSel(list[i].id);
      return later(() => infoRef.current?.querySelector<HTMLElement>('input, select, textarea, button')?.focus());
    }
    if (j < 0) return;
    e.preventDefault();
    setSel(list[j].id);
    setAsking(false);
    setError('');
    focusRow(list[j].id);
  };

  const second = split.mode === 'one' || !shown ? undefined : allList.find((p) => p.id === split.project && p.id !== shown.id) ?? allList.find((p) => p.id !== shown.id);
  useEffect(() => {
    const el = splitRef.current;
    if (!second || !el) return;
    let box: HTMLElement | null = el.parentElement;
    while (box && !/(auto|scroll)/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
    // Köpfe beider Seiten gleich hoch (Enrico 21:20: „stört, wenn die Bereiche über den Formularen unterschiedlich hoch sind“)
    const heads = () => [...el.querySelectorAll<HTMLElement>(':scope > .pj2 > .pj2__head, :scope > .pc__body > .pj2__head')];
    const measure = () => {
      setSplitH(splitHeight(el, box));
      el.style.removeProperty('--pj-headmin');
      const hs = heads().map((h) => h.getBoundingClientRect().height);
      if (hs.length === 2 && (el.className.includes('--side') && window.innerWidth >= 1280)) el.style.setProperty('--pj-headmin', `${Math.ceil(Math.max(...hs))}px`);
    };
    measure();
    const ro = new ResizeObserver(() => requestAnimationFrame(measure));
    if (box) ro.observe(box);
    const watch = () => heads().forEach((h) => [...h.children].forEach((c) => ro.observe(c)));
    watch();
    // neue Kinder (Meldung, Hinweis) messen und beobachten
    const mo = new MutationObserver(() => (watch(), requestAnimationFrame(measure)));
    heads().forEach((h) => mo.observe(h, { childList: true }));
    window.addEventListener('resize', measure);
    return () => (ro.disconnect(), mo.disconnect(), window.removeEventListener('resize', measure));
  }, [!!second, split.mode]);
  // V257 (allgemeine Regel): Nimmt die erste Seite das Projekt der zweiten (Rad, Liste, Suche – jeder Weg),
  // tauschen die Seiten: das vorige Projekt wandert hinüber, statt dass drüben still irgendein anderes erscheint.
  // Maßstab ist das Projekt, das drüben zu sehen war – split.project kann leer sein (drüben steht dann das erste andere).
  const shownBefore = useRef<string | undefined>(undefined);
  const secondBefore = useRef<string | undefined>(undefined);
  useEffect(() => {
    const was = shownBefore.current, there = secondBefore.current;
    shownBefore.current = shown?.id;
    secondBefore.current = second?.id;
    if (!shown || split.mode === 'one' || !was || was === shown.id || there !== shown.id) return;
    const back = allList.find((p) => p.id === was);
    if (!back) return;
    setSplit({ project: back.id });
    secondBefore.current = back.id;
    tell(PROJECT_SPLIT_TEXT.swapped(shown.name, back.name));
  }, [shown?.id, second?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const swapPanes = (quiet?: unknown) => {
    if (!second || !shown) return;
    const a = shown, v = view;
    // V257: der Tausch ist gewollt – die Tausch-Regel oben soll ihn nicht noch einmal melden
    shownBefore.current = second.id;
    secondBefore.current = a.id;
    setSel(second.id);
    setView(split.view);
    setSplit({ project: a.id, view: v });
    if (quiet !== true) tell(PROJECT_SPLIT_TEXT.swapped(second.name, a.name));
  };
  // V249 (F-260 Schritt 3): Übernehmen zwischen den Seiten – Meldung mit Rückgängig an der Seite, auf der gehandelt wurde
  // V250: eine Meldung für alle Arten – mit allgemeinem Rückgängig (CopyUndo) bzw. Nachfrage beim Verschieben (ask)
  type CopyNote = { pane: 1 | 2; text: string; undo?: CopyUndo; ask?: () => void; back?: string; alt?: { label: string; hint: string; run: () => void } };
  const [copyNote, setCopyNote] = useState<CopyNote | null>(null);
  const copyTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);
  const showCopy = (n: CopyNote) => {
    window.clearTimeout(copyTimer.current);
    setCopyNote(n);
    say(n.text);
    // Nachfrage bleibt stehen, bis man antwortet; Rückgängig 15 s, sonst 6 s
    if (!n.ask) copyTimer.current = window.setTimeout(() => setCopyNote(null), n.undo ? 15000 : 6000);
    if (n.ask || n.undo) window.setTimeout(() => document.querySelector<HTMLElement>(`.pj2__copynote[data-pane="${n.pane}"] button`)?.focus(), 60);
  };
  const copyText = (i: CopyInfo, to: string, replace?: boolean): string => {
    const S = PROJECT_SPLIT_TEXT;
    switch (i.kind) {
      case 'tasks': return S.copied(i.count, i.total, to, i.dropped);
      case 'move': return S.moved(i.count, to, i.dropped);
      case 'rows': return S.copiedRows(i.count, i.form ?? '', to, i.dropped, !!i.formAdded);
      case 'form': return i.set !== undefined ? S.copiedBrief(to, i.set, i.appended ?? 0, i.kept ?? 0) : S.copiedForm(i.form ?? '', to, !!replace);
      case 'brief': return S.copiedBrief(to, i.set ?? 0, i.appended ?? 0, i.kept ?? 0);
      case 'decision': return S.copiedDecision(i.count, to);
      case 'board': return S.copiedBoard(to, !!i.made, i.count, i.matched ?? 0, i.cards ?? 0, i.dropped);
      case 'setup': return S.copiedSetup(i.part ?? 'layout', to);
      case 'staff': return S.copiedStaff(to, i.count, i.roles ?? 0, i.missing ?? 0);
      case 'doc': return i.copy ? S.copiedDocCopy(i.count, to) : S.copiedDoc(i.count, to, i.dropped);
      case 'project': return S.fromDone(i.name ?? '', to, i.skipped ?? 0, i.dropped);
    }
  };
  const doCopy = (pl: CopyPayload, to: Project, anchor: CopyAnchor | undefined, pane: 1 | 2, sure = false) => {
    const S = PROJECT_SPLIT_TEXT;
    if (copyLocked(to)) return showCopy({ pane, text: S.copyLocked(to.name) });
    if (to.id === LIVE_PROJECT && liveLocked()) return showCopy({ pane, text: S.copyLive(to.name) });
    // Verschieben nur mit Nachfrage (ZP2) – Antwort am Ort
    if (pl.kind === 'move' && !sure) {
      if (pl.from === to.id) return showCopy({ pane, text: S.copyNone });
      return showCopy({ pane, text: S.moveAsk(pl.ids.length, to.name), ask: () => doCopy(pl, to, anchor, pane, true) });
    }
    // V253 („Als Kopie“): zuerst prüfen, ob der Inhalt auf diesem Gerät liegt – sonst gäbe es eine leere Kopie
    if (pl.kind === 'doc' && pl.copy && !sure) {
      void Promise.all(pl.ids.map((id) => getDoc(id))).then((got) => {
        const miss = pl.ids.findIndex((_id, i) => !got[i]);
        if (miss >= 0) return showCopy({ pane, text: S.docNoContent(wsRef.current.docs?.find((d) => d.id === pl.ids[miss])?.name ?? pl.ids[miss]) });
        doCopy(pl, to, anchor, pane, true);
      });
      return;
    }
    // immer der aktuelle Stand (Aufrufe aus Meldungen kommen später)
    const cur = wsRef.current;
    const by = cur.profile?.name || undefined;
    const at = Date.now();
    const r = runCopy(cur, pl, to.id, { ...anchor, now: at, by });
    if (!r && pl.kind === 'doc' && !anchor?.after) return showCopy({ pane, text: S.docNeedsRow(to.name) });
    if (!r) return showCopy({ pane, text: S.noneOf[pl.kind as keyof typeof S.noneOf]?.(to.name) ?? S.copyNone });
    dispatch({ type: 'projectCopyRun', payload: pl, target: to.id, after: anchor?.after, under: anchor?.under, made: r.made, at, by });
    // Inhalt der Kopien im Gerätespeicher anlegen (ohne Zugang zur Originaldatei – die Kopie schreibt nie ins Original)
    for (const [from, id] of r.info.pairs ?? []) void getDoc(from).then((d) => d && putDoc({ id, blob: d.blob, name: d.name, mime: d.mime, at }));
    // verknüpftes Dokument: in der Meldung „Als Kopie“ anbieten (ZP3)
    const alt = pl.kind === 'doc' && !pl.copy && r.info.count > 0 ? { label: S.docAsCopy, hint: S.docAsCopyHint(to.name), run: () => doCopy({ ...pl, copy: true }, to, anchor, pane) } : undefined;
    showCopy({ pane, text: copyText(r.info, to.name, pl.kind === 'form' && pl.mode === 'replace'), undo: copyUndoOf(cur, r.ws), ...(alt ? { alt } : {}) });
  };
  const bridgeOf = (self: Project, other: Project, pane: 1 | 2): CopyBridge => ({
    self: self.id,
    target: { id: other.id, name: other.name, locked: copyLocked(other) },
    send: (pl, a) => doCopy(pl, other, a, pane),
    receive: (pl, a) => doCopy(pl, self, a, pane),
  });
  const [dropOn, setDropOn] = useState<1 | 2 | 0>(0);
  // V251 (F-260 Schritt 4, ZP7): Vergleich – je Seite, was gleich, anders oder nur hier ist (Schlüssel: Titel)
  const cmpMode = second && split.cmp && split.cmp !== 'off' ? split.cmp : undefined;
  const cmpRes = useMemo(() => (cmpMode && shown && second ? compareTasks(ws, shown.id, second.id) : null), [cmpMode, ws, shown?.id, second?.id]);
  const titleOfId = (id: string) => { const n = ws.notes?.find((x) => x.id === id); return n ? noteTitle(n) : ''; };
  const cmpFor = (side: 1 | 2): CompareView | null =>
    cmpRes && cmpMode && shown && second
      ? {
          mode: cmpMode,
          other: side === 1 ? second.name : shown.name,
          self: side === 1 ? shown.name : second.name,
          otherId: side === 1 ? second.id : shown.id,
          tasks: side === 1 ? cmpRes.a : cmpRes.b,
          onlyHere: new Set(side === 1 ? cmpRes.onlyA : cmpRes.onlyB),
          onlyThere: side === 1 ? cmpRes.onlyB : cmpRes.onlyA,
          twin: new Map([...(side === 1 ? cmpRes.b : cmpRes.a)].map(([id, e]) => [id, e.other])),
        }
      : null;
  // V252: PSP und Gantt zeigen „nur in …“ als blasse Leerzeile an der passenden Stelle; Risiken, Änderungen und Entscheidungen
  // vergleichen ihre eigenen Einträge (Zeile über der Tabelle) – die Sammelzeile für Vorgänge nur in den übrigen Ansichten
  const onlyLine = (c: CompareView | null, v: ProjectView) =>
    c && c.mode === 'diff' && c.onlyThere.length > 0 && !OWN_COMPARE.includes(v) ? (
      <p className="lc__muted pj2__only" role="note">
        {PROJECT_SPLIT_TEXT.cmpOnlyThere(c.onlyThere.length, c.other, c.onlyThere.slice(0, 6).map(titleOfId).join(' · ') + (c.onlyThere.length > 6 ? ' …' : ''))}
      </p>
    ) : null;
  // Koppeln: gleiche Ansicht, Gleichlauf beim Scrollen (anteilig, damit verschieden lange Seiten zusammen oben und unten sind)
  const linked = !!second && !!split.link;
  // V252 (ZP7): gekoppelt – Gantt beider Seiten mit gleicher Zeitachse ab Projektstart (jede Seite meldet ihre Spanne)
  const [axes, setAxes] = useState<Record<string, { lead: number; tail: number; w: number }>>({});
  const reportAxis = useCallback((key: string, v: { lead: number; tail: number; w: number } | null) =>
    setAxes((o) => {
      const cur = o[key];
      if (v ? cur && cur.lead === v.lead && cur.tail === v.tail && Math.abs(cur.w - v.w) < 0.01 : !cur) return o;
      const n = { ...o };
      if (v) n[key] = v;
      else delete n[key];
      return n;
    }), []);
  const axisJoin = joinAxes(Object.values(axes));
  const axisLink = useMemo<AxisLink | null>(
    () => (linked ? { ...(Object.keys(axes).length >= 2 ? axisJoin : { lead: 0, tail: 0, w: 0 }), report: reportAxis } : null),
    [linked, axisJoin.lead, axisJoin.tail, axisJoin.w, Object.keys(axes).length, reportAxis], // eslint-disable-line react-hooks/exhaustive-deps
  );
  useEffect(() => {
    if (!linked) return;
    const box = splitRef.current;
    const bodies = box ? [...box.querySelectorAll<HTMLElement>('.pj2__body')] : [];
    if (bodies.length !== 2) return;
    let busy = false;
    const sync = (from: HTMLElement, to: HTMLElement) => () => {
      if (busy) return;
      busy = true;
      const f = from.scrollHeight - from.clientHeight;
      to.scrollTop = f > 0 ? (from.scrollTop / f) * (to.scrollHeight - to.clientHeight) : 0;
      requestAnimationFrame(() => (busy = false));
    };
    const a = sync(bodies[0], bodies[1]);
    const b = sync(bodies[1], bodies[0]);
    bodies[0].addEventListener('scroll', a, { passive: true });
    bodies[1].addEventListener('scroll', b, { passive: true });
    // V252: Gantt waagerecht gleich – gleiche Zeitachse, also gleicher Abstand vom Anfang
    const gts = bodies.map((x) => x.querySelector<HTMLElement>('.gt'));
    let side = false;
    const across = (from: HTMLElement, to: HTMLElement) => () => {
      if (side) return;
      side = true;
      to.scrollLeft = from.scrollLeft;
      requestAnimationFrame(() => (side = false));
    };
    const ga = gts[0] && gts[1] ? across(gts[0], gts[1]) : null;
    const gb = gts[0] && gts[1] ? across(gts[1], gts[0]) : null;
    if (ga && gb) (gts[0]!.addEventListener('scroll', ga, { passive: true }), gts[1]!.addEventListener('scroll', gb, { passive: true }));
    return () => {
      bodies[0].removeEventListener('scroll', a);
      bodies[1].removeEventListener('scroll', b);
      if (ga && gb) (gts[0]!.removeEventListener('scroll', ga), gts[1]!.removeEventListener('scroll', gb));
    };
  });
  /** Ablegen auf einer Seite: Ziel-Zeile (data-copy-row) = dahinter, sonst am Ende */
  const dropProps = (b: CopyBridge | null, pane: 1 | 2) =>
    b
      ? {
          onDragOver: (e: React.DragEvent) => {
            if (!isCopyDrag(e) && !e.dataTransfer.types.includes(DOC_DRAG)) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            if (dropOn !== pane) setDropOn(pane);
          },
          onDragLeave: (e: React.DragEvent) => {
            if (!(e.currentTarget as Element).contains(e.relatedTarget as Node)) setDropOn(0);
          },
          onDrop: (e: React.DragEvent) => {
            setDropOn(0);
            // V251: Dokumente (aus Kartenfenster oder Pad) werden am Vorgang verknüpft
            const doc = e.dataTransfer.types.includes(DOC_DRAG) ? e.dataTransfer.getData(DOC_DRAG) : '';
            const got: CopyPayload | null = readCopyDrag(e) ?? (doc ? { kind: 'doc', ids: [doc], from: '' } : null);
            if (!got) return;
            // V250 (ZP2): mit Umschalt abgelegte Vorgänge werden verschoben (nach Nachfrage), sonst kopiert
            const pl: CopyPayload = got.kind === 'tasks' && e.shiftKey ? { ...got, kind: 'move' } : got;
            e.preventDefault();
            if (pl.from === b.self) return;
            const row = (e.target as Element).closest?.('[data-copy-row]')?.getAttribute('data-copy-row') ?? undefined;
            b.receive(pl, row ? { after: row } : undefined);
          },
        }
      : {};
  const copyNoteView = (pane: 1 | 2) =>
    copyNote?.pane === pane ? (
      <span className="paper__msg pj2__msg pj2__copynote" role="status" data-pane={pane}>
        {copyNote.text}
        {copyNote.ask && (
          <>
            <button type="button" className="help__run" onClick={() => (setCopyNote(null), copyNote.ask!())}>
              {PROJECT_SPLIT_TEXT.moveYes}
            </button>
            <button type="button" className="help__run" onClick={() => showCopy({ pane, text: PROJECT_SPLIT_TEXT.moveNot })}>
              {PROJECT_SPLIT_TEXT.moveNo}
            </button>
          </>
        )}
        {copyNote.alt && (
          <button type="button" className="help__run pj2__ascopy" title={copyNote.alt.hint} onClick={copyNote.alt.run}>
            {copyNote.alt.label}
          </button>
        )}
        {copyNote.undo && (
          <button type="button" className="help__run" onClick={() => undoCopy(copyNote, pane)}>
            {PROJECT_SPLIT_TEXT.undo}
          </button>
        )}
      </span>
    ) : null;
  // V253 (Beobachtung V252, allgemeine Regel): Rückgängig nimmt neue Projekte heraus – zeigt eine Seite eines davon, geht sie
  // zurück auf die Quelle (`back`), nicht auf das erste Projekt der Liste; die zweite Seite ebenso
  const undoCopy = (n: CopyNote, pane: 1 | 2) => {
    dispatch({ type: 'projectCopyRevert', undo: n.undo! });
    // Kopien von Dokumenten: Inhalt im Gerätespeicher wieder freigeben
    for (const id of n.undo!.docs ?? []) void delDoc(id);
    const gone = new Set(n.undo!.projects);
    if (gone.size) {
      const back = n.back && !gone.has(n.back) ? n.back : undefined;
      if (shown && gone.has(shown.id)) (setSel(back ?? null), back && focusRow(back));
      if (second && gone.has(second.id)) setSplit({ project: back && back !== shown?.id ? back : undefined });
    }
    showCopy({ pane, text: PROJECT_SPLIT_TEXT.undone });
  };
  const edgeKey = (e: React.KeyboardEvent) => {
    const d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -5 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 5 : 0;
    if (!d) return;
    e.preventDefault();
    setSplit({ width: Math.max(25, Math.min(75, split.width + d)) });
  };
  const edgeDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.parentElement?.getBoundingClientRect();
    if (!box) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const w = ((ev.clientX - box.left) / box.width) * 100;
      setSplit({ width: Math.round(Math.max(25, Math.min(75, w))) });
    };
    const up = () => (window.removeEventListener('pointermove', move), window.removeEventListener('pointerup', up));
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const dateCell = (d: string | undefined, derived: boolean) =>
    !d ? <span className="lc__muted">{T.none}</span> : derived ? <span className="pj__derived" title={T.derivedHint}>{dmy(d)}<span className="sr-only"> ({T.derived})</span></span> : dmy(d);

  return (
    <section className={`lc__group pc pj${view === 'psp' ? ' is-psp' : view === 'gantt' || view === 'net' || view === 'res' || view === 'forms' || view === 'decide' || view === 'feedback' || view === 'risks' || view === 'changes' ? ' is-gantt' : ''}`} aria-labelledby="pj-head" onFocusCapture={(e) => !(e.target as Element).closest?.('.pj2') && setPane(1)} onPointerDownCapture={(e) => !(e.target as Element).closest?.('.pj2') && setPane(1)}>
      <header className="lc__head lc__band">
        <Icon name="project" size={15} className="icon icon--inline" />
        <h3 id="pj-head" className="lc__head-title" title={explain(TERMS.projects)}>
          {T.head}
        </h3>
        {/* V183 (Doc „V183 – Personen in der Projekt-Suche“, S8): Suchfeld zwischen Projektliste und Tour-Knopf */}
        {/* V249 (Enrico 21:20): mit zwei Seiten hat jede Seite ihre Suchleiste im eigenen Kopf – auch die erste */}
        {!second && <ProjectSearchField ws={ws} shown={shown} say={tell} hotkey />}
        <span className="lc__head-tools">
          {/* V247 (F-260 ZP1): Rad „Seiten“ – 1 Seite · 2 nebeneinander · 2 übereinander */}
          {allList.length > 1 && (
            <span className="layouts__label pj__wheel pj__splitwheel">
              <span aria-hidden="true">{PROJECT_SPLIT_TEXT.wheel}</span>
              <ModeWheel label={PROJECT_SPLIT_TEXT.wheelLabel} value={split.mode} onChange={(m) => (setSplit({ mode: m as ProjectSplit }), tell(`${PROJECT_SPLIT_TEXT.wheel}: ${PROJECT_SPLIT_TEXT.modes[m]}`))} options={(['one', 'side', 'stack'] as const).map((m) => ({ id: m, name: PROJECT_SPLIT_TEXT.modes[m], hint: PROJECT_SPLIT_TEXT.modesHint[m] }))} />
            </span>
          )}
          {second && (
            <span className="layouts__label pj__wheel pj__cmpwheel">
              <span aria-hidden="true">{PROJECT_SPLIT_TEXT.cmpWheel}</span>
              <ModeWheel label={PROJECT_SPLIT_TEXT.cmpLabel} value={split.cmp ?? 'off'} onChange={(m) => (setSplit({ cmp: m as CompareMode }), tell(`${PROJECT_SPLIT_TEXT.cmpWheel}: ${PROJECT_SPLIT_TEXT.cmpModes[m as CompareMode]}`))} options={(['off', 'same', 'diff'] as const).map((m) => ({ id: m, name: PROJECT_SPLIT_TEXT.cmpModes[m], hint: PROJECT_SPLIT_TEXT.cmpModesHint[m] }))} />
            </span>
          )}
          {second && (
            <button type="button" className={`help__run pj__link${linked ? ' is-on' : ''}`} aria-pressed={linked} title={PROJECT_SPLIT_TEXT.linkHint} onClick={() => (linked ? (setSplit({ link: false }), tell(PROJECT_SPLIT_TEXT.unlinked)) : (setSplit({ link: true, view }), tell(PROJECT_SPLIT_TEXT.linked)))}>
              {'⛓\uFE0E'} {linked ? PROJECT_SPLIT_TEXT.linkOn : PROJECT_SPLIT_TEXT.link}
            </button>
          )}
          {/* V265 (F-116 FS1): eigener Space des gezeigten Projekts */}
          {shown && <SpaceMenu ws={ws} kind="project" id={shown.id} what={shown.name} dispatch={dispatch} say={tell} />}
          <button type="button" className="help__run pj__tour" title={T.tourHint} aria-label={T.tourHint} onClick={() => requestTour('projects')}>
            <Icon name="tour" size={13} className="icon icon--inline" /> {T.tour}
          </button>
          {/* V132: Beispielprojekt aus Enricos ICB4-Report sichtbar in der Projektliste (vorher nur im ⚙︎); V134 (F-233): je Beispiel ein Knopf */}
          {shownSamples(import.meta.env.DEV).filter((sm) => !hasSample(ws, sm.key)).map((sm) => (
            <button key={sm.key} type="button" className="help__run pj__sample" title={sampleText(sm).hint} onClick={() => addSample(sm.key)}>
              <Icon name="project" size={13} className="icon icon--inline" /> {sampleText(sm).short}
            </button>
          ))}
          {/* F-235 (V135): Live-Projekt E-Sources – beim Entwickeln anlegen bzw. aktualisieren (Stand aus dem Lastenheft) */}
          {/* V136: in der Online-Demo zum Ansehen (wird beim Start von selbst angelegt; der Knopf holt es zurück und zeigt es) */}
          {!import.meta.env.DEV && (sel !== LIVE_PROJECT || !hasLiveProject(ws)) && (
            <button type="button" className="help__run pj__live" title={T.liveShowHint} onClick={() => (hasLiveProject(ws) || dispatch({ type: 'liveProject', at: Date.now() }), setSel(LIVE_PROJECT), focusRow(LIVE_PROJECT))}>
              <Icon name="project" size={13} className="icon icon--inline" /> {T.liveShow}
            </button>
          )}
          {import.meta.env.DEV && (
            <button type="button" className="help__run pj__live" title={T.liveHint(LIVE_STAND.chat)} onClick={() => (dispatch({ type: 'liveProject', at: Date.now() }), setSel(LIVE_PROJECT), tell(T.liveDone(LIVE_STAND.chat, liveCounts().done, liveCounts().all)), focusRow(LIVE_PROJECT))}>
              <Icon name="project" size={13} className="icon icon--inline" /> {hasLiveProject(ws) ? T.liveUpdate : T.liveAdd}
            </button>
          )}
          <span className="dpj pj__import">
            <button type="button" className="help__run" title={XT.importHint} onClick={() => hx.pickImport(undefined)}>
              <Icon name="upload" size={13} className="icon icon--inline" /> {XT.import}
            </button>
            <MsgLine msg={hMsg} onUndo={() => (hMsg?.undo?.(), hClear(), say(DPT.undone))} />
            {hx.node}
          </span>
          <button type="button" id="pj-add" className="help__run" aria-expanded={adding} disabled={full} title={full ? T.full(Pj.PROJECTS_MAX) : T.addHint} onClick={() => (adding ? setAdding(false) : openAdd())}>
            <Icon name="plus" size={13} className="icon icon--inline" /> {T.add}
          </button>
        </span>
      </header>
      {boundId && desk && shown ? (
        <DeskProjectBar ws={ws} win={desk.win} shown={shown.id} onShow={(id) => setSel(id)} dispatch={dispatch} say={say} />
      ) : (
        <MoreLine store="projects" className="help__text bt__intro">{TERMS.projects.replace(' = ', ': ')}</MoreLine>
      )}

      {adding && (
        <form
          className="layouts__new lc__new"
          aria-label={T.addLabel}
          onSubmit={(e) => (e.preventDefault(), create())}
          onKeyDown={(e) => {
            if (e.key !== 'Escape') return;
            e.preventDefault();
            e.stopPropagation();
            setAdding(false);
            later(() => document.getElementById('pj-add')?.focus());
          }}
        >
          <label className="layouts__label">
            {T.name}
            <input autoFocus value={newName} maxLength={60} aria-describedby="pj-similar" onChange={(e) => (setNewName(e.target.value), setError(''))} />
          </label>
          {allList.length > 0 && (
            <label className="layouts__label">
              {T.parent}
              <select value={newParent} onChange={(e) => setNewParent(e.target.value)}>
                <option value="">{T.parentNone}</option>
                {allRows.map((r) => (
                  <option key={r.project.id} value={r.project.id}>{`${'  '.repeat(r.depth)}${r.project.name}`}</option>
                ))}
              </select>
            </label>
          )}
          <div className="layouts__tools">
            <button type="button" className="help__run" onClick={() => (setAdding(false), later(() => document.getElementById('pj-add')?.focus()))}>{DIALOG_TEXT.cancel}</button>
            <button type="submit" className="help__run lc__primary" disabled={!newName.trim()}>
              <Icon name="plus" size={13} className="icon icon--inline" /> {T.create}
            </button>
          </div>
          <span id="pj-similar" className="bt__hint" aria-live="polite">{similar.length ? T.similar(similar.map((p) => p.name).join(', ')) : ''}</span>
          {error && <p className="layouts__error" role="alert">{error}</p>}
        </form>
      )}

      {!shown ? (
        <div className="pj__empty">
          <FreeMark />
          <p className="lc__muted">{T.empty}</p>
          {shownSamples(import.meta.env.DEV).some((sm) => !hasSample(ws, sm.key)) && (
            <p className="pj__samples">
              {shownSamples(import.meta.env.DEV).filter((sm) => !hasSample(ws, sm.key)).map((sm) => (
                <button key={sm.key} type="button" className="help__run lc__primary" title={sampleText(sm).hint} onClick={() => addSample(sm.key)}>
                  <Icon name="project" size={13} className="icon icon--inline" /> {sampleText(sm).add}
                </button>
              ))}
            </p>
          )}
          {undo && <UndoLine undo={undo} dispatch={dispatch} say={say} onBack={(id) => (setSel(id), setUndo(null), focusRow(id))} />}
        </div>
      ) : (
        <div ref={splitRef} className={`pc__split pc__split--${second ? split.mode : 'one'}`} style={second ? ({ '--pj-first': `${split.width}%`, '--pj-h': `${splitH}px` } as CSSProperties) : undefined}>
        <div ref={liftRef} className={`pc__body${second ? ` pj2 pj1${pane === 1 ? ' is-active' : ''}` : ''}`} aria-label={second ? PROJECT_SPLIT_TEXT.region1(shown.name) : undefined} role={second ? 'region' : undefined}>
          {/* V249 (Enrico 21:20, „weitestgehend gleicher Aufbau“): mit zwei Seiten hat die erste Seite denselben Kopf wie die zweite –
              ✕ oben links, Rad „Projekt“, Rad „Ansicht“, eigene Suchleiste, ⇄; die Projektzeile entfällt, damit die Bereiche über den Ansichten gleich hoch sind */}
          {second && (
            <header className="pj2__head">
              {/* V250 (Enrico 21:56): das Hauptprojekt (erste Seite) hat kein ✕ – schließen lässt sich nur die Vergleichsseite */}
              <span className="layouts__label pj__wheel">
                <span aria-hidden="true">{PROJECT_SPLIT_TEXT.project}</span>
                <ModeWheel label={T.namePickLabel} value={shown.id} options={list.map((x) => ({ id: x.id, name: x.name }))} onChange={(id) => (setSel(id), tell(T.namePicked(list.find((x) => x.id === id)?.name ?? '')))} />
              </span>
              <span className="layouts__label pj__wheel pj__viewwheel">
                <span aria-hidden="true">{PSP_TEXT.view}</span>
                <ArrangedWheel wheel="projectView" label={PSP_TEXT.viewLabel} value={view} onChange={(v) => setView(v as ProjectView)} options={VIEWS.map((v) => (v === 'feedback' && fresh > 0 ? { id: v, name: PROJECT_FEEDBACK_TEXT.viewFresh(PSP_TEXT.views[v], fresh), hint: `${PSP_TEXT.viewHint[v]} – ${PROJECT_FEEDBACK_TEXT.freshHint(fresh)}` } : { id: v, name: PSP_TEXT.views[v], hint: PSP_TEXT.viewHint[v] }))} />
              </span>
              <ProjectSearchField ws={ws} shown={shown} say={tell} hotkey={pane === 1} label={`${PROJECT_FIELD_TEXT.region} (1)`} />
              <button type="button" className="help__run pj2__swap" title={PROJECT_SPLIT_TEXT.swapHint} aria-label={PROJECT_SPLIT_TEXT.swapHint} onClick={swapPanes}>
                {PROJECT_SPLIT_TEXT.swap}
              </button>
              {(shown.state === 'done' || shown.state === 'stopped') && <span className="pj2__note" title={PROJECT_SPLIT_TEXT.locked}>🔒︎ {PROJECT_SPLIT_TEXT.lockedShort}</span>}
              {note && !copyNote && <span className="paper__msg pj2__msg" role="status">{note}</span>}
              {copyNoteView(1)}
            </header>
          )}
          {/* V249: Inhalt der ersten Seite scrollt wie die zweite für sich; mit einer Seite bleibt die Hülle unsichtbar (display: contents) */}
          <CopyCtx.Provider value={second ? bridgeOf(shown, second, 1) : null}>
          <CompareCtx.Provider value={cmpFor(1)}>
          <AxisCtx.Provider value={axisLink}>
          {onlyLine(cmpFor(1), view)}
          <div className={second ? `pj2__body${dropOn === 1 ? ' is-drop' : ''}` : 'pc__bodyin'} {...dropProps(second ? bridgeOf(shown, second, 1) : null, 1)} data-drop-hint={second ? PROJECT_SPLIT_TEXT.dropHint(shown.name) : undefined}>
          <div className="pc__tablewrap" ref={stickyRef} hidden={!!second}>
            <table className="pc__table pj__table" aria-labelledby="pj-head" aria-describedby="pj-keys">
              <thead>
                <tr>
                  <th scope="col">{T.colName}</th>
                  <th scope="col" title={explain(TERMS.projectState)}>{T.colState}</th>
                  <th scope="col">{T.colStart}</th>
                  <th scope="col">{T.colEnd}</th>
                  <th scope="col">{T.colProgress}</th>
                  <th scope="col" title={explain(TERMS.projectTask)}>{T.colTasks}</th>
                  <th scope="col">{T.colEffort}</th>
                  <th scope="col">{T.colMiles}</th>
                  <th scope="col">{T.colLate}</th>
                </tr>
              </thead>
              <tbody>
                {rowsAll.map((r, i) => {
                  const p = r.project;
                  const on = p.id === shown.id;
                  // V132 (Enrico): nur das gewählte Projekt als Zeile; die anderen wählt man im Feld „Name“
                  if (!on) return null;
                  return (
                    <tr key={p.id} className={`${on ? 'is-sel' : ''}${p.state === 'done' || p.state === 'stopped' ? ' is-closed' : ''}`}>
                      <th scope="row" style={{ '--depth': r.depth } as CSSProperties} className="pj__namecell">
                        {/* V134 (Enrico 11:46/11:48): Projekt wählen mit dem Umschalt-Rad ganz vorn in der Zelle (springt nicht mit der Namenslänge; statt „n Projekte ▾“) */}
                        {on && (
                          <span className="pj__namewheel" onClick={(e) => e.stopPropagation()}>
                            {list.length > 1 && (
                              <span className="layouts__label pj__wheel">
                                <span aria-hidden="true">{FIXED_TEXT.projectWheel}</span>
                                <ModeWheel label={T.namePickLabel} value={p.id} options={list.map((x) => ({ id: x.id, name: x.name }))} onChange={(id) => (setSel(id), setPicking(false), say(T.namePicked(list.find((x) => x.id === id)?.name ?? '')))} />
                              </span>
                            )}
                            {/* V134 (Enrico 11:48): Rad „Ansicht“ direkt neben dem Projekt-Rad */}
                            <span className="layouts__label pj__wheel pj__viewwheel">
            <span aria-hidden="true">{PSP_TEXT.view}</span>
            <ArrangedWheel wheel="projectView" label={PSP_TEXT.viewLabel} value={view} onChange={(v) => setView(v as ProjectView)} options={VIEWS.map((v) => (v === 'feedback' && fresh > 0 ? { id: v, name: PROJECT_FEEDBACK_TEXT.viewFresh(PSP_TEXT.views[v], fresh), hint: `${PSP_TEXT.viewHint[v]} – ${PROJECT_FEEDBACK_TEXT.freshHint(fresh)}` } : { id: v, name: PSP_TEXT.views[v], hint: PSP_TEXT.viewHint[v] }))} />
          </span>
                            {/* V248 (Enrico 21:01): sichtbarer Knopf für die zweite Seite (Vergleichen und Kopieren) */}
                            {!second && allList.length > 1 && (
                              <button type="button" className="help__run pj__splitbtn" title={PROJECT_SPLIT_TEXT.openHint} onClick={() => (setSplit({ mode: 'side' }), tell(PROJECT_SPLIT_TEXT.opened))}>
                                {PROJECT_SPLIT_TEXT.openBtn}
                              </button>
                            )}
                          </span>
                        )}
                        {renaming === p.id ? (
                          <form
                            className="pc__rename"
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (draft.trim()) dispatch({ type: 'projectEdit', id: p.id, patch: { name: draft } });
                              setRenaming(null);
                              focusRow(p.id);
                            }}
                          >
                            <input
                              autoFocus
                              aria-label={`${T.name}: ${p.name}`}
                              value={draft}
                              maxLength={60}
                              title={DIALOG_TEXT.renameHint}
                              onFocus={(e) => e.target.select()}
                              onChange={(e) => setDraft(e.target.value)}
                              onBlur={() => setRenaming(null)}
                              onKeyDown={(e) => {
                                if (e.key !== 'Escape') return;
                                e.preventDefault();
                                e.stopPropagation();
                                setRenaming(null);
                                focusRow(p.id);
                              }}
                            />
                          </form>
                        ) : (
                          <button
                            type="button"
                            ref={(el) => {
                              if (el) rows.current.set(p.id, el);
                              else rows.current.delete(p.id);
                            }}
                            className="pc__name"
                            aria-pressed={on}
                            aria-level={r.depth + 1}
                            tabIndex={on ? 0 : -1}
                            title={`${T.namePickHint} · ${T.rowKeys}`}
                            aria-haspopup="listbox"
                            aria-expanded={picking}
                            onClick={() => (setPicking(!picking), setAsking(false), setError(''))}
                            onDoubleClick={() => later(() => infoRef.current?.querySelector<HTMLElement>('input, select, textarea')?.focus())}
                            onKeyDown={(e) => onRowKey(e, i)}
                          >
                            {r.depth > 0 && <span className="pj__branch" aria-hidden="true">└</span>}
                            {/* V189 (F-249, W22): Projektlogo bzw. Initialen-Kreis vor dem Namen */}
                            <ProjectLogo p={p} size={16} />
                            <span>{p.name}</span>
                            {p.priority !== undefined && p.priority <= 2 && <span className="pj__prio" title={`${T.priority}: ${T.priorityName(p.priority)}`}>P{p.priority}</span>}
                          </button>
                        )}
                        {picking && (
                          <ul className="pj__pick" role="listbox" aria-label={T.namePickLabel}>
                            {rowsAll.map((x) => (
                              <li key={x.project.id} role="none">
                                <button
                                  type="button"
                                  role="option"
                                  aria-selected={x.project.id === shown.id}
                                  data-pick={x.project.id}
                                  className="pj__pickopt"
                                  style={{ '--depth': x.depth } as CSSProperties}
                                  onClick={() => (setSel(x.project.id), setPicking(false), say(T.namePicked(x.project.name)), focusRow(x.project.id))}
                                  onKeyDown={(e) => {
                                    const all = [...(e.currentTarget.closest('ul')?.querySelectorAll<HTMLElement>('[data-pick]') ?? [])];
                                    const k = all.indexOf(e.currentTarget);
                                    const to = e.key === 'ArrowDown' ? all[k + 1] : e.key === 'ArrowUp' ? all[k - 1] : e.key === 'Home' ? all[0] : e.key === 'End' ? all[all.length - 1] : undefined;
                                    if (to) return e.preventDefault(), to.focus();
                                    if (e.key === 'Escape' || e.key === 'Tab') {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setPicking(false);
                                      focusRow(shown.id);
                                    }
                                  }}
                                >
                                  {x.depth > 0 && <span className="pj__branch" aria-hidden="true">└</span>}
                                  <ProjectLogo p={x.project} size={16} />
                                  <span>{x.project.name}</span>
                                  <span className={`pj__state is-${x.project.state ?? 'idea'}`}>{T.state[x.project.state ?? 'idea']}</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </th>
                      <td><span className={`pj__state is-${p.state ?? 'idea'}`} title={T.stateHint[p.state ?? 'idea']}>{T.state[p.state ?? 'idea']}</span></td>
                      <td className="pc__num">{dateCell(r.start, r.derived.start)}</td>
                      <td className="pc__num">{dateCell(r.end, r.derived.end)}</td>
                      <td className="pc__num" aria-label={T.progressLabel(r.progress)}>
                        <span className="pc__bar" aria-hidden="true" style={{ '--f': `${r.progress}%` } as CSSProperties} />
                        {r.progress} %
                      </td>
                      <td className="pc__num" aria-label={T.tasksLabel(r.done, r.tasks)}>{r.tasks ? T.tasks(r.done, r.tasks) : <span className="lc__muted">{T.none}</span>}</td>
                      <td className="pc__num">{r.effort ? hoursText(r.effort) : <span className="lc__muted">{T.none}</span>}</td>
                      <td className="pc__num">{r.milestones || <span className="lc__muted">{T.none}</span>}</td>
                      <td className={`pc__num${r.late ? ' pj__late' : ''}`} aria-label={r.late ? T.lateLabel(r.late) : undefined}>{r.late || <span className="lc__muted">{T.none}</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p id="pj-keys" className="lc__keys">{T.rowKeys}</p>
            {asking && (
              <div className="layouts__ask" role="group" aria-labelledby="pj-ask">
                <span id="pj-ask">{T.askRemove(shown.name, Pj.notesOfProject(ws, shown.id).length, allList.filter((p) => p.parent === shown.id).length)}</span>
                <button data-del="" type="button" className="help__run" autoFocus onClick={remove}>{T.remove}</button>
                <button type="button" className="help__run" onClick={() => (setAsking(false), focusRow(shown.id))}>{DIALOG_TEXT.cancel}</button>
              </div>
            )}
            {undo && <UndoLine undo={undo} dispatch={dispatch} say={say} onBack={(id) => (setSel(id), setUndo(null), focusRow(id))} />}
            {note && <p className="layouts__undo" role="status">{note}</p>}
            {error && !adding && <p className="layouts__error" role="alert">{error}</p>}
          </div>

          {/* F-235 (V136): Schreibschutz am Ort – Hinweis über der Ansicht, abgewiesene Änderung wird hier gemeldet */}
          {shown.id === LIVE_PROJECT && liveLocked() && (
            <LiveLockNote
              ws={ws}
              chat={shown.live ?? LIVE_STAND.chat}
              onCopy={() => {
                const id = liveCopyId(ws);
                dispatch({ type: 'liveCopy', at: Date.now() });
                setSel(id);
                tell(T.liveCopied(`${shown.name} (Kopie${id === 'pj-esk1' ? '' : ` ${id.slice(6)}`})`));
                focusRow(id);
              }}
            />
          )}

          {/* F-243 (V177): Abkürzungen erklären sich am Ort (Tooltip, gepunktete Unterlinie), „?“ ins Abkürzungsverzeichnis */}
          <AbbrevTips
            p={shown}
            onOpen={(code, known) => {
              const from = view;
              setJump(abbrevJump(shown, code, known, dispatch, ws.profile?.name || undefined, from, () => setView(from)));
              setView('forms');
            }}
          />
          {view === 'toc' ? (
            <ProjectContents key={shown.id} ws={ws} p={shown} onOpen={openToc} />
          ) : view === 'risks' || view === 'changes' ? (
            <ProjectSteer key={`${shown.id}-${view}`} ws={ws} p={shown} kind={view === 'risks' ? 'risk' : 'change'} dispatch={dispatch} say={say} focus={steerFocus?.note} focusAt={steerFocus?.at} />
          ) : view === 'layout' ? (
            <ProjectLayout key={shown.id} ws={ws} p={shown} dispatch={dispatch} say={say} />
          ) : view === 'forms' ? (
            <ProjectForms key={shown.id} ws={ws} p={shown} dispatch={dispatch} say={say} openView={(v) => setView(v)} jump={jump} onToc={openToc} />
          ) : view === 'feedback' ? (
            <ProjectFeedback key={shown.id} ws={ws} p={shown} dispatch={dispatch} say={say} onToc={openToc} />
          ) : view === 'decide' ? (
            <ProjectDecisions key={shown.id} ws={ws} p={shown} dispatch={dispatch} say={say} onToc={openToc} />
          ) : view === 'net' ? (
            <ProjectNetwork key={shown.id} ws={ws} p={shown} dispatch={dispatch} say={say} />
          ) : view === 'kanban' ? (
            <ProjectKanban key={shown.id} ws={ws} p={shown} dispatch={dispatch} say={say} desk={desk?.win ?? ''} />
          ) : view === 'backlog' ? (
            <ProjectBacklog key={shown.id} ws={ws} p={shown} dispatch={dispatch} say={say} onForm={(form, row) => (setJump({ form, row, at: Date.now(), back: { label: SCRUM_TEXT.back, go: () => setView('backlog') } }), setView('forms'))} />
          ) : view === 'res' ? (
            <ProjectResources key={shown.id} ws={ws} p={shown} dispatch={dispatch} />
          ) : view === 'gantt' ? (
            <ProjectGantt key={shown.id} ws={ws} p={shown} dispatch={dispatch} say={say} onPickProject={(id) => (setSel(id), setViewState('brief'), focusRow(id))} />
          ) : view === 'psp' ? (
            <ProjectPsp key={shown.id} ws={ws} p={shown} dispatch={dispatch} say={say} onPickProject={(id) => (setSel(id), setViewState('brief'), focusRow(id))} focus={pspFocus} />
          ) : (
          <>
          {/* V251: mit einer Seite steht die Meldung „Neues Projekt aus …“ direkt über dem Steckbrief */}
          {!second && copyNote?.pane === 1 && <p className="pj__fromMsg">{copyNoteView(1)}</p>}
          <ProjectBrief key={shown.id} ws={ws} p={shown} row={rowsAll.find((r) => r.project.id === shown.id)!} dispatch={dispatch} say={say} boxRef={infoRef} onRename={() => startRename(shown)} onRemove={() => askRemove(shown)} onOwnDesk={desk ? () => desk.onOwn(shown.id) : undefined} win={desk?.win} onCase={desk?.onCase} onCaseEdit={desk?.onCaseEdit} onImported={(pid, name, sheet, m) => (setSel(pid), desk?.onOwn(pid, name, sheet, m))} onMade={(pid, text, undo) => (setSel(pid), focusRow(pid), showCopy({ pane: 1, text, undo, back: shown.id }))} />
          </>
          )}
          </div>
          </AxisCtx.Provider>
          </CompareCtx.Provider>
          </CopyCtx.Provider>
        </div>
        {second && shown && (
          <>
            {split.mode === 'side' && <div className="pc__edge" role="separator" tabIndex={0} aria-orientation="vertical" aria-label={PROJECT_SPLIT_TEXT.edge} aria-valuemin={25} aria-valuemax={75} aria-valuenow={split.width} title={PROJECT_SPLIT_TEXT.edgeHint} onKeyDown={edgeKey} onPointerDown={edgeDrag} />}
            <AxisCtx.Provider value={axisLink}>
            <ProjectSecondPane
              ws={ws}
              dispatch={dispatch}
              say={say}
              project={second}
              view={split.view}
              firstId={shown.id}
              outside={!!boundId && !under(second.id)}
              active={pane === 2}
              onActivate={() => setPane(2)}
              onProject={(id) => setSplit({ project: id })}
              onView={(v) => (setSplit({ view: v }), linked && setViewState(v))}
              onSwap={swapPanes}
              onClose={() => (setSplit({ mode: 'one' }), tell(PROJECT_SPLIT_TEXT.closed))}
              bridge={bridgeOf(second, shown, 2)}
              dropProps={dropProps(bridgeOf(second, shown, 2), 2)}
              dropping={dropOn === 2}
              copyNote={copyNoteView(2)}
              compare={cmpFor(2)}
              onlyLine={onlyLine(cmpFor(2), split.view)}
            />
            </AxisCtx.Provider>
          </>
        )}
        </div>
      )}
    </section>
  );
}

function UndoLine({ undo, dispatch, say, onBack }: { undo: { text: string; u: Pj.ProjectUndo }; dispatch: (a: Action) => void; say: (t: string) => void; onBack: (id: string) => void }) {
  return (
    <p className="layouts__undo" role="status">
      {undo.text}{' '}
      <button
        type="button"
        id="pj-undo"
        className="help__run"
        onClick={() => {
          dispatch({ type: 'projectRestore', undo: undo.u });
          say(T.restored(undo.u.project.name));
          onBack(undo.u.project.id);
        }}
      >
        {T.undo}
      </button>
    </p>
  );
}

type Patch = Partial<Omit<Project, 'id' | 'created' | 'changed'>>;

/** Steckbrief der gewählten Zeile (MS Project: „Projektinfo“, ICB4: Projektsteckbrief). */
function ProjectBrief({ ws, p, row, dispatch, say, boxRef, onRename, onRemove, onOwnDesk, win, onCase, onCaseEdit, onImported, onMade }: { onCase?: (id: string) => void; onCaseEdit?: (id: string) => void; /** A534: gezeigter Desk, für „Nur dieses Projekt zeigen“ */ win?: string; ws: Workspace; p: Project; row: Pj.ProjectRow; dispatch: (a: Action) => void; say: (t: string) => void; boxRef: React.RefObject<HTMLElement>; onRename: () => void; onRemove: () => void; onOwnDesk?: () => void; onImported?: (pid: string, name: string, sheet?: string, msg?: ImportMsg) => void; onMade?: (pid: string, text: string, undo: CopyUndo) => void }) {
  // V118 (F-230, F10): Export/Import am Ort, Meldung unter den Knöpfen mit Rückgängig
  const [xMsg, setXMsg] = useState<{ text: string; undo?: () => void } | null>(null);
  const xTimer = useNoticeTimer();
  const xTell = (text: string, undo?: () => void) => {
    xTimer.stop();
    setXMsg({ text, undo });
    say(text);
    xTimer.arm(() => setXMsg(null), undo ? 3 : 2);
  };
  const xc = useExchange(ws, dispatch, xTell, onImported);
  const copyBridge = useCopyBridge();
  // V251 (F-260 ZP3): „Neues Projekt aus „Quelle“ …“ – Name und Start am Ort, Meldung mit Rückgängig unter den Knöpfen
  const ST = PROJECT_SPLIT_TEXT;
  const [fromForm, setFromForm] = useState<{ name: string; start: string } | null>(null);
  const fromRef = useRef<HTMLInputElement>(null);
  const fromBtn = useRef<HTMLButtonElement>(null);
  const openFrom = () => {
    setFromForm({ name: ST.fromNameOf(p.name), start: new Date().toISOString().slice(0, 10) });
    window.setTimeout(() => fromRef.current?.select(), 30);
  };
  const closeFrom = () => (setFromForm(null), window.setTimeout(() => fromBtn.current?.focus(), 30));
  const makeFrom = () => {
    if (!fromForm) return;
    const name = fromForm.name.trim();
    if (!name) return (xTell(ST.fromNoName), fromRef.current?.focus());
    const pl: CopyPayload = { kind: 'project', from: p.id, name, ...(fromForm.start ? { start: fromForm.start } : {}) };
    const at = Date.now();
    const by = ws.profile?.name || undefined;
    const r = runCopy(ws, pl, '', { now: at, by });
    if (!r?.info.project) return;
    dispatch({ type: 'projectCopyRun', payload: pl, target: '', made: r.made, at, by });
    setFromForm(null);
    // Meldung mit Rückgängig im Kopf der Seite (der Steckbrief wechselt gleich auf das neue Projekt)
    onMade?.(r.info.project, ST.fromDone(name, p.name, r.info.skipped ?? 0, r.info.dropped), copyUndoOf(ws, r.ws));
  };
  const kept = foreignCount(p.foreign) + Pj.tasksOfProject(ws, p.id).reduce((n, t) => n + foreignCount(t.foreign), 0);
  const edit = (patch: Patch, text: string = T.saved) => {
    dispatch({ type: 'projectEdit', id: p.id, patch });
    say(text);
  };
  const [limit, setLimit] = useState(p.taskLimit !== undefined ? String(p.taskLimit) : '');
  const [brief, setBrief] = useState({ goal: p.brief?.goal ?? '', approach: p.brief?.approach ?? '', org: p.brief?.org ?? '' });
  const state = p.state ?? 'idea';
  const clash = Pj.datesClash(p);
  const gaps = Pj.briefGaps(p);
  const cases = casesOf(ws);
  // Übergeordnetes Projekt: nur solche, die keinen Kreis ergeben
  const parents = Pj.projectRows(ws).filter((r) => r.project.id !== p.id && !Pj.parentLoops(ws, p.id, r.project.id));
  const derivedNow = (row.derived.start || row.derived.end) && (!p.start || !p.end);
  const saveBrief = (k: 'goal' | 'approach' | 'org') => {
    const v = brief[k].trim();
    if (v !== (p.brief?.[k] ?? '')) edit({ brief: { [k]: v } }, `${T[k]}: ${T.saved}`);
  };

  return (
    <section ref={boxRef} className="pc__info pj__info" aria-labelledby="pj-info-head">
      <h4 id="pj-info-head" className="radar__detail-head" title={explain(TERMS.projectBrief)}>
        {/* V189 (F-249, W22): Logo im Kopf des Steckbriefs statt des allgemeinen Projekt-Symbols */}
        <ProjectLogo p={p} size={18} /> {T.info(p.name)}
      </h4>
      <div className="pc__tools">
        <button type="button" className="help__run" title="F2" onClick={onRename}>
          <Icon name="rename" size={13} className="icon icon--inline" /> {T.rename}
        </button>
        <button data-del="" type="button" className="help__run" title={T.delKey} onClick={onRemove}>
          <Icon name="remove" size={13} className="icon icon--inline" /> {T.remove}
        </button>
        {/* V117 (PD2): Eigener Desk für dieses Projekt */}
        {onOwnDesk && (
          <button type="button" className="help__run pj__owndesk" title={DPT.ownHint(p.name)} onClick={onOwnDesk}>
            <Icon name="desk" size={13} className="icon icon--inline" /> {DPT.own}
          </button>
        )}
        {/* A534 (F-290, P16): Projekt-Filter für diesen Desk, vorher am Chip „Alle Projekte“ in der Kopfleiste */}
        {win !== undefined && !isCaseDesk(win) && (() => {
          const was = ws.deskProjects?.[win]?.project; const on = was === p.id;
          return (
            <button type="button" className="help__run pj__only" title={on ? DPT.unbindHint : DPT.hereHint(p.name)} onClick={() => {
              dispatch({ type: 'deskBind', win, project: on ? undefined : p.id });
              xTell(on ? DPT.unbound(p.name) : DPT.bound(p.name), () => dispatch({ type: 'deskBind', win, project: was }));
            }}>
              <Icon name="filter" size={13} className="icon icon--inline" /> {on ? DPT.hereOff : DPT.here}
            </button>
          );
        })()}
        {Dp.desksOf(ws, p.id).length > 0 && <span className="lc__muted pj__desks">{DPT.ownList(Dp.desksOf(ws, p.id).length)}</span>}
        {/* V250 (F-260 Schritt 3): Steckbrief in das Projekt der anderen Seite – leere Felder füllen, lange Texte anhängen */}
        {copyBridge && (
          <button type="button" className="help__run" draggable title={PROJECT_SPLIT_TEXT.briefCopy(copyBridge.target.name)} onClick={() => copyBridge.send({ kind: 'brief', from: p.id })} onDragStart={(e) => startCopyDrag(e, { kind: 'brief', from: p.id })}>
            {'⇄\uFE0E'} {PROJECT_SPLIT_TEXT.briefBtn}
          </button>
        )}
        <button type="button" ref={fromBtn} className="help__run pj__fromBtn" title={ST.fromHint(p.name)} aria-expanded={!!fromForm} onClick={() => (fromForm ? closeFrom() : openFrom())}>
          {'⧉\uFE0E'} {ST.fromBtn}
        </button>
        <button type="button" className="help__run pj__xchg" title={XT.exportHint} onClick={() => xc.exportProject(p.id)}>
          <Icon name="download" size={13} className="icon icon--inline" /> {XT.export}
        </button>
        <button type="button" className="help__run" title={XT.importHint} onClick={() => xc.pickImport(p.id)}>
          <Icon name="upload" size={13} className="icon icon--inline" /> {XT.import}
        </button>
      </div>
      {xc.node}
      {fromForm && (
        <form
          className="pc__row pj__from"
          aria-label={ST.fromHead(p.name)}
          onSubmit={(e) => (e.preventDefault(), makeFrom())}
          onKeyDown={(e) => e.key === 'Escape' && (e.preventDefault(), e.stopPropagation(), closeFrom())}
        >
          <b className="pj__fromHead">{ST.fromHead(p.name)}</b>
          <label className="pj__fromField">
            {ST.fromName}
            <input ref={fromRef} type="text" value={fromForm.name} maxLength={200} onChange={(e) => setFromForm({ ...fromForm, name: e.target.value })} />
          </label>
          <label className="pj__fromField">
            {ST.fromStart}
            <input type="date" value={fromForm.start} onChange={(e) => setFromForm({ ...fromForm, start: e.target.value })} />
          </label>
          <button type="submit" className="help__run lc__primary">{ST.fromMake}</button>
          <button type="button" className="help__run" onClick={closeFrom}>{ST.fromCancel}</button>
          <span className="lc__muted pj__fromHint">{ST.fromHint(p.name)}</span>
        </form>
      )}
      {xMsg && (
        <p className="layouts__undo" role="status">
          {xMsg.text}
          {xMsg.undo && (
            <button type="button" className="help__run" onClick={() => (xMsg.undo!(), setXMsg(null), say(DPT.undone))}>
              {DPT.undo}
            </button>
          )}
        </p>
      )}
      {kept > 0 && <p className="lc__muted pj__kept">{XT.kept(kept, p.foreign?.from?.kind === 'trello' ? 'Trello' : 'MS Project/iTaskX')}</p>}
      <p className={`pj__gaps${gaps.length ? '' : ' is-ok'}`} role="note">
        {gaps.length ? T.gaps(gaps.map((g) => T.gapName[g]).join(', ')) : T.complete}
      </p>

      <p className="pc__load pj__stand">
          <b>{PAPER_TEXT.stand}:</b>{' '}
          {T.figuresLine(row.done, row.tasks, row.progress, hoursText(row.effort), row.milestones)}
          {row.late > 0 && <b className="pj__late"> · {T.lateLabel(row.late)}</b>}
          {p.budget !== undefined && <> · {T.budget.replace(' (Euro)', '')}: {euro(p.budget)}</>}
        </p>
      {/* A538 (F-290, P12): Cases zu diesem Projekt */}
      <ProjectCases key={p.id} ws={ws} p={p} dispatch={dispatch} say={say} onCase={onCase} onEdit={onCaseEdit} />
      {/* V132 (F-232 P4): alles, was nicht im Report steht, in der zuklappbaren Leiste „Verwaltung“ */}
      <details className="pj__admin">
        <summary title={PAPER_TEXT.adminHint}>{PAPER_TEXT.admin}</summary>
      <fieldset className="pc__set">
        <legend>{T.general}</legend>
        <div className="layouts__label pj__wheel" title={explain(TERMS.projectState)}>
          <span aria-hidden="true">{T.stateLabel}</span>
          <ModeWheel
            label={T.stateLabel}
            value={state}
            onChange={(s) => edit({ state: s as Pj.ProjectState }, `${T.stateLabel}: ${T.state[s as Pj.ProjectState]}`)}
            options={Pj.PROJECT_STATES.map((s) => ({ id: s, name: T.state[s], hint: T.stateHint[s] }))}
          />
        </div>
        <label className="layouts__label">
          {T.priority}
          <select value={p.priority ?? ''} onChange={(e) => edit({ priority: e.target.value ? Number(e.target.value) : undefined })}>
            <option value="">{T.priorityNone}</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>{T.priorityName(n)}</option>
            ))}
          </select>
        </label>
        <label className="layouts__label" title={explain(TERMS.projectScope)}>
          {T.scope}
          <select value={p.scope ?? ''} onChange={(e) => edit({ scope: e.target.value || undefined })}>
            <option value="">{T.scopeNone}</option>
            {cases.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="layouts__label">
          {T.parent}
          <select value={p.parent ?? ''} onChange={(e) => edit({ parent: e.target.value || undefined })}>
            <option value="">{T.parentNone}</option>
            {parents.map((r) => (
              <option key={r.project.id} value={r.project.id}>{`${'  '.repeat(r.depth)}${r.project.name}`}</option>
            ))}
          </select>
        </label>
        {/* V116 (Schritt 10, J9): Task-Limit je Projekt – am Ort nachfragen, nicht sperren (P17) */}
        <label className="layouts__label" title={T.taskLimitHint}>
          {T.taskLimit}
          <input
            inputMode="numeric"
            value={limit}
            placeholder={T.taskLimitNone}
            size={4}
            onChange={(e) => setLimit(e.target.value.replace(/\D/g, '').slice(0, 2))}
            onBlur={() => {
              const x = limit ? Number(limit) : undefined;
              const v = x && x >= 1 ? x : undefined;
              if (v !== p.taskLimit) edit({ taskLimit: v }, `${T.taskLimit}: ${v ?? T.taskLimitNone}`);
              setLimit(v === undefined ? '' : String(v));
            }}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          />
        </label>
        {/* V117 (PD3): Farbe des Projekts – gebundene Desks nehmen sie als Akzentfarbe (Umschalt-Rad wie die Akzentfarbe) */}
        <div className="layouts__label pj__wheel" title={DPT.colorHint}>
          <span aria-hidden="true">{DPT.colorLabel}</span>
          <ModeWheel
            label={DPT.colorLabel}
            value={p.accent ?? ''}
            onChange={(c) => edit({ accent: c || undefined }, `${DPT.colorLabel}: ${ACCENTS.find((x) => x.hex === c)?.name ?? DPT.colorNone}`)}
            options={[
              { id: '', name: DPT.colorNone, hint: DPT.colorHint },
              ...ACCENTS.filter((x) => !x.theme).map((x) => ({ id: x.hex, name: x.name, glyph: <span className="desk-swatch" aria-hidden="true" style={{ '--swatch': x.hex } as CSSProperties} />, hint: DPT.colorHint })),
            ]}
          />
        </div>
      </fieldset>

      {clash && <p id="pj-clash" className="layouts__error" role="alert">{T.clash}</p>}
        {derivedNow && (
          <p className="pj__derived-line" title={explain(TERMS.projectDerived)}>
            {T.derivedFrom(row.start ? dmy(row.start) : undefined, row.end ? dmy(row.end) : undefined)}{' '}
            <button
              type="button"
              className="help__run"
              title={T.takeDerivedHint}
              onClick={() => edit({ ...(p.start ? {} : row.start ? { start: row.start } : {}), ...(p.end ? {} : row.end ? { end: row.end } : {}) })}
            >
              {T.takeDerived}
            </button>
          </p>
        )}
      <ProjectCalendar ws={ws} pid={p.id} dispatch={dispatch} />
      <fieldset className="pc__set pj__brief" title={explain(TERMS.projectBrief)}>
        <legend>{T.brief}</legend>
        {(['approach', 'org'] as const).map((k) => (
          <label key={k} className="layouts__label pj__text">
            {T[k]}
            <textarea
              rows={2}
              value={brief[k]}
              maxLength={800}
              placeholder={T[`${k}Hint` as 'goalHint']}
              onChange={(e) => setBrief({ ...brief, [k]: e.target.value })}
              onBlur={() => saveBrief(k)}
              onKeyDown={(e) => e.key === 'Enter' && (e.metaKey || e.ctrlKey) && (e.target as HTMLTextAreaElement).blur()}
            />
          </label>
        ))}
      </fieldset>
      <ProjectRoles ws={ws} p={p} dispatch={dispatch} say={say} />
      </details>
      {/* V132 (F-232): Steckbrief als Blatt wie Abbildung 3 im Report */}
      <ProjectSheet ws={ws} p={p} dispatch={dispatch} say={say} />
    </section>
  );
}

/** F-225 (V105, P3): Instanzen der Projektorganisation (ICB4 Governance) – Empfänger von Projektmeldungen. */
function ProjectRoles({ ws, p, dispatch, say }: { ws: Workspace; p: Project; dispatch: (a: Action) => void; say: (t: string) => void }) {
  const R = PROJECT_FEEDBACK_TEXT;
  const roles = Pj.rolesOf(p);
  const people = Ps.personList(ws);
  const [add, setAdd] = useState('');
  const [msg, setMsg] = useState('');
  const apply = (op: Parameters<typeof Pj.editRoles>[2], text: string) => {
    const next = Pj.projectById(Pj.editRoles(ws, p.id, op), p.id);
    if (!next || next.roles === undefined || JSON.stringify(next.roles) === JSON.stringify(Pj.rolesOf(p))) return;
    dispatch({ type: 'projectEdit', id: p.id, patch: { roles: next.roles } });
    setMsg(text);
    say(text);
  };
  return (
    <fieldset className="pc__set pj__roles" title={R.rolesHint}>
      <legend>{R.roles}</legend>
      <p className="lc__muted pj__rolesIntro">{R.rolesHint}</p>
      <ul className="pc__list pj__roleList">
        {roles.map((r) => (
          <li key={r.id} className="pj__role">
            <input type="text" defaultValue={r.name} maxLength={60} aria-label={R.roleName(r.name)} onBlur={(e) => e.target.value.trim() !== r.name && apply({ kind: 'name', role: r.id, name: e.target.value }, R.renamed(e.target.value.trim()))} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
            <select value={r.person ?? ''} aria-label={R.rolePerson(r.name)} onChange={(e) => apply({ kind: 'person', role: r.id, person: e.target.value || undefined }, R.assigned(r.name, people.find((x) => x.id === e.target.value)?.name))}>
              <option value="">{R.nobody}</option>
              {people.map((x) => (
                <option key={x.id} value={x.id}>{x.name}</option>
              ))}
            </select>
            {roles.length > 1 && (
              <button type="button" className="help__run pc__x" aria-label={R.roleRemove(r.name)} title={R.roleRemove(r.name)} onClick={() => apply({ kind: 'remove', role: r.id }, R.removed(r.name))}>
                <Icon name="close" size={11} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {roles.length < Pj.ROLES_MAX && (
        <form className="pc__row" onSubmit={(e) => (e.preventDefault(), add.trim() && (apply({ kind: 'add', name: add, rid: `r-${Date.now().toString(36)}` }, R.added(add.trim())), setAdd('')))}>
          <input type="text" value={add} maxLength={60} placeholder={R.addPh} aria-label={R.addPh} onChange={(e) => setAdd(e.target.value)} />
          <button type="submit" className="help__run">{R.add}</button>
        </form>
      )}
      {msg && <p className="layouts__undo" role="status">{msg}</p>}
    </fieldset>
  );
}

/** F-235 (V136): Hinweis am Ort „Live-Projekt – nur zum Ansehen“; meldet eine abgewiesene Änderung 2,5 s lang. */
function LiveLockNote({ ws, chat, onCopy }: { ws: Workspace; chat: string; onCopy: () => void }) {
  const [bump, setBump] = useState(0);
  const seen = useRef(liveBlockedAt());
  useEffect(() => {
    const at = liveBlockedAt();
    if (at === seen.current) return;
    seen.current = at;
    setBump(at);
    const t = window.setTimeout(() => setBump(0), 2500);
    return () => window.clearTimeout(t);
  }, [ws]);
  return (
    <p className={`pj__readonly${bump ? ' is-blocked' : ''}`} role="note">
      <Icon name="lock" size={13} className="icon icon--inline" /> <strong>{T.liveLocked}</strong> {T.liveLockedMore(chat)}
      <button type="button" className="help__run lc__primary" title={T.liveCopyHint} onClick={onCopy}>
        <Icon name="copy" size={13} className="icon icon--inline" /> {T.liveCopy}
      </button>
      <span className="pj__blocked" role="status">{bump ? T.liveBlocked : ''}</span>
    </p>
  );
}

/**
 * V160 (Entscheidung V159 „Portale“, Option B, P4/P5): Ansicht eines Projekts im Portal – dieselben Bauteile wie im
 * Project Desk (Bearbeiten möglich, es sind dieselben Daten). Der Steckbrief zeigt das Blatt; Umbenennen, Löschen und
 * Anlegen bleiben im Project Desk.
 */
export function ProjectViewBody({ ws, p, view, dispatch, say, onView, onPickProject, link }: { ws: Workspace; p: Project; view: ProjectView; dispatch: (a: Action) => void; say: (t: string) => void; onView: (v: ProjectView) => void; onPickProject: (id: string) => void; link?: { form?: string; row?: string; at: number } }) {
  const [jump, setJump] = useState<{ form?: string; row?: string; at: number; note?: string; back?: { label: string; go?: () => void } } | undefined>(undefined);
  // V247 (F-260 ZP6): Treffer der Suchleiste der zweiten Seite springen an Formular und Zeile
  useEffect(() => {
    if (link?.form) setJump({ form: link.form, row: link.row, at: link.at });
  }, [link?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  const openToc = (x: ContentsEntry) => {
    if (x.kind === 'form') {
      setJump({ form: x.id, at: Date.now() });
      onView('forms');
    } else if (x.view) onView(x.view as ProjectView);
  };
  // F-243 (V177): Abkürzungs-Tooltips auch in der Projekt-Ansicht im Portal
  const tips = (
    <AbbrevTips
      p={p}
      onOpen={(code, known) => {
        setJump(abbrevJump(p, code, known, dispatch, ws.profile?.name || undefined, view, () => onView(view)));
        onView('forms');
      }}
    />
  );
  return (
    <>
      {tips}
      {projectViewOf()}
    </>
  );
  function projectViewOf() {
  switch (view) {
    case 'toc':
      return <ProjectContents key={p.id} ws={ws} p={p} onOpen={openToc} />;
    case 'risks':
    case 'changes':
      return <ProjectSteer key={`${p.id}-${view}`} ws={ws} p={p} kind={view === 'risks' ? 'risk' : 'change'} dispatch={dispatch} say={say} />;
    case 'layout':
      return <ProjectLayout key={p.id} ws={ws} p={p} dispatch={dispatch} say={say} />;
    case 'forms':
      return <ProjectForms key={p.id} ws={ws} p={p} dispatch={dispatch} say={say} openView={(v) => onView(v as ProjectView)} jump={jump} onToc={openToc} />;
    case 'feedback':
      return <ProjectFeedback key={p.id} ws={ws} p={p} dispatch={dispatch} say={say} onToc={openToc} />;
    case 'decide':
      return <ProjectDecisions key={p.id} ws={ws} p={p} dispatch={dispatch} say={say} onToc={openToc} />;
    case 'net':
      return <ProjectNetwork key={p.id} ws={ws} p={p} dispatch={dispatch} say={say} />;
    case 'kanban':
      return <ProjectKanban key={p.id} ws={ws} p={p} dispatch={dispatch} say={say} desk="" />;
    case 'backlog':
      return <ProjectBacklog key={p.id} ws={ws} p={p} dispatch={dispatch} say={say} onForm={(form, row) => (setJump({ form, row, at: Date.now(), back: { label: SCRUM_TEXT.back, go: () => onView('backlog') } }), onView('forms'))} />;
    case 'res':
      return <ProjectResources key={p.id} ws={ws} p={p} dispatch={dispatch} />;
    case 'gantt':
      return <ProjectGantt key={p.id} ws={ws} p={p} dispatch={dispatch} say={say} onPickProject={onPickProject} />;
    case 'psp':
      return <ProjectPsp key={p.id} ws={ws} p={p} dispatch={dispatch} say={say} onPickProject={onPickProject} />;
    default:
      return <ProjectSheet key={p.id} ws={ws} p={p} dispatch={dispatch} say={say} />;
  }
  }
}

/** V247 (F-260 Schritt 2, ZP1/ZP5/ZP6/ZP9): Art der Seiten im Project Desk und die zweite Seite. */
export type ProjectSplit = 'one' | 'side' | 'stack';
const SPLIT_KEY = 'es.projectSplit';
export type CompareMode = 'off' | 'same' | 'diff';
export function loadSplit(): { mode: ProjectSplit; project?: string; view: ProjectView; width: number; cmp?: CompareMode; link?: boolean } {
  try {
    const v = JSON.parse(localStorage.getItem(SPLIT_KEY) ?? '{}') as Record<string, unknown>;
    const mode = (['one', 'side', 'stack'] as const).includes(v.mode as ProjectSplit) ? (v.mode as ProjectSplit) : 'one';
    const view = VIEWS.includes(v.view as ProjectView) ? (v.view as ProjectView) : 'brief';
    const width = typeof v.width === 'number' && v.width >= 25 && v.width <= 75 ? v.width : 50;
    // V251 (Schritt 4): Vergleich und Kopplung je Gerät
    const cmp = (['same', 'diff'] as const).includes(v.cmp as 'same') ? (v.cmp as CompareMode) : undefined;
    return { mode, project: typeof v.project === 'string' ? v.project : undefined, view, width, ...(cmp ? { cmp } : {}), ...(v.link === true ? { link: true } : {}) };
  } catch {
    return { mode: 'one', view: 'brief', width: 50 };
  }
}
export function saveSplit(s: ReturnType<typeof loadSplit>): void {
  try {
    localStorage.setItem(SPLIT_KEY, JSON.stringify(s));
  } catch {
    /* ohne Speicher: nur bis zum Neuladen */
  }
}

/** V249: Farbe als „r, g, b“ (für rgba(var(--glass), …)) – liest rgb(…) und color(srgb …); durchsichtig oder unlesbar → null. */
export function glassOf(c: string): string | null {
  const m = c.match(/[\d.]+/g);
  if (!m || m.length < 3) return null;
  const k = c.startsWith('color(') ? 255 : 1;
  if (m.length > 3 && +m[3] < 0.5) return null;
  return m.slice(0, 3).map((v) => Math.round(+v * k)).join(', ');
}

/** V249: Höhe der geteilten Fläche – vom oberen Rand der Fläche bis zum unteren Rand des sichtbaren Scroll-Bereichs (ohne Fenster: bis zum Fensterrand), mindestens 320 px. */
export function splitHeight(el: HTMLElement, box: HTMLElement | null): number {
  const top = el.getBoundingClientRect().top + (box ? box.scrollTop - box.getBoundingClientRect().top : window.scrollY);
  const room = (box ? box.clientHeight : window.innerHeight) - top - 38; // 38: Abstand unten plus Innenabstand der Projekt-Ebene – sonst rollt die ganze Fläche ein Stück mit
  return Math.max(320, Math.round(room));
}

/** Zweite Seite: eigenes Projekt-Rad, eigenes Rad „Ansicht“, eigene Suchleiste, ⇄ tauschen, ✕ schließen (oben links). */
export function ProjectSecondPane({ ws, dispatch, say, project, view, firstId, outside, active, onActivate, onProject, onView, onSwap, onClose, bridge = null, dropProps = {}, dropping = false, copyNote = null, compare = null, onlyLine = null }: {
  ws: Workspace;
  dispatch: (a: Action) => void;
  say: (t: string) => void;
  project: Project;
  view: ProjectView;
  firstId?: string;
  outside: boolean;
  active: boolean;
  onActivate: () => void;
  onProject: (id: string) => void;
  onView: (v: ProjectView) => void;
  onSwap: () => void;
  onClose: () => void;
  bridge?: CopyBridge | null;
  dropProps?: React.HTMLAttributes<HTMLDivElement>;
  dropping?: boolean;
  copyNote?: React.ReactNode;
  compare?: CompareView | null;
  onlyLine?: React.ReactNode;
}) {
  const S = PROJECT_SPLIT_TEXT;
  const all = Pj.projectRows(ws).map((r) => r.project);
  const [link, setLink] = useState<{ form?: string; row?: string; at: number } | undefined>(undefined);
  const closed = project.state === 'done' || project.state === 'stopped';
  // Meldungen der zweiten Seite stehen an ihr (#perfekte Fokussierung), nicht links
  const [msg, setMsg] = useState('');
  const timer = useNoticeTimer();
  const here = (t: string) => {
    timer.stop();
    setMsg(t);
    say(t);
    timer.arm(() => setMsg(''));
  };
  return (
    <section className={`pj2${active ? ' is-active' : ''}`} aria-label={S.region(project.name)} onFocusCapture={onActivate} onPointerDownCapture={onActivate}>
      <header className="pj2__head">
        {/* V250 (Enrico 22:00): ✕ ganz links und im selben Stil wie das ✕ der Pads und Slots (F-259) */}
        <button type="button" className="pj2__x" aria-label={S.close} title={S.close} onClick={onClose}>
          <Icon name="close" size={13} />
        </button>
        <span className="layouts__label pj__wheel">
          <span aria-hidden="true">{S.project}</span>
          {/* V257 (allgemeine Regel): ein Rad bietet nur an, was auch geht – das Projekt der ersten Seite steht hier nicht zur Wahl */}
          <ModeWheel label={S.projectLabel} value={project.id} options={all.filter((x) => x.id !== firstId).map((x) => ({ id: x.id, name: x.name }))} onChange={(id) => (onProject(id), here(S.picked(all.find((x) => x.id === id)?.name ?? '')))} />
        </span>
        <span className="layouts__label pj__wheel pj__viewwheel">
          <span aria-hidden="true">{PSP_TEXT.view}</span>
          {/* V249: dasselbe Rad wie auf der ersten Seite (gleiche Reihenfolge der Ansichten) */}
          <ArrangedWheel wheel="projectView" label={`${PSP_TEXT.viewLabel} (2)`} value={view} onChange={(v) => (onView(v as ProjectView), here(`${PSP_TEXT.view}: ${PSP_TEXT.views[v as ProjectView]}`))} options={VIEWS.map((v) => ({ id: v, name: PSP_TEXT.views[v], hint: PSP_TEXT.viewHint[v] }))} />
        </span>
        <ProjectSearchField
          ws={ws}
          shown={project}
          say={here}
          hotkey={active}
          label={`${PROJECT_FIELD_TEXT.region} (2)`}
          onOpen={(t) => {
            if (t.project !== project.id) onProject(t.project);
            if (t.form) (onView('forms'), setLink({ form: t.form, row: t.row, at: Date.now() }));
            else if (t.view && VIEWS.includes(t.view as ProjectView)) onView(t.view as ProjectView);
          }}
        />
        <button type="button" className="help__run pj2__swap" title={S.swapHint} aria-label={S.swapHint} onClick={onSwap}>
          {S.swap}
        </button>
        {outside && <span className="pj2__note" title={S.outsideHint}>{S.outside}</span>}
        {/* V249: kurz im Kopf, damit beide Köpfe gleich hoch bleiben; die Erklärung steht im Tooltip */}
        {closed && <span className="pj2__note" title={S.locked}>🔒︎ {S.lockedShort}</span>}
        {project.id === firstId && <span className="pj2__note" role="status">{S.same}</span>}
        {msg && !copyNote && <span className="paper__msg pj2__msg" role="status">{msg}</span>}
        {copyNote}
      </header>
      {onlyLine}
      <div className={`pj2__body${dropping ? ' is-drop' : ''}`} {...dropProps} data-drop-hint={S.dropHint(project.name)}>
        <CopyCtx.Provider value={bridge}>
          <CompareCtx.Provider value={compare}>
            <ProjectViewBody key={project.id} ws={ws} p={project} view={view} dispatch={dispatch} say={say} onView={onView} onPickProject={onProject} link={link} />
          </CompareCtx.Provider>
        </CopyCtx.Provider>
      </div>
    </section>
  );
}
