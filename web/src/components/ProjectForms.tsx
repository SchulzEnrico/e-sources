/**
 * F-226 (V109, G1–G4, Doc „F-226 V108 – Projektformulare nach GPM“): Project Desk › Rad „Ansicht“ › „Formulare“.
 * Formular-Baukasten mit mitgelieferter Vorlage „GPM Level D“: Kapitel-Rad in Leitfaden-Reihenfolge, je Formular
 * eine Tabelle (Zeilen) oder Feldliste (Steckbrief). Eingabe = Ausgabe: jede Zelle schreibt direkt in das Objekt
 * dahinter (Projekt, Ziel, Stakeholder, Risiko, Vorgang, Person …). Eigene Felder, Spalten ein/aus, Vorlage
 * speichern über „Felder“. Pflichtfelder nach GPM sind markiert, „n Pflichtfelder offen“ zeigt die Lücken.
 * Tastatur (NF-03): Tab durch die Felder, Enter übernimmt, Esc verwirft, Alt+↑/↓ verschiebt die Zeile.
 * Meldungen am Ort (F-214). Logik in workspace/formKit.ts und gpm.ts.
 */
// V156 (F-232 P13): Paged.js für Seitenzahlen im Inhaltsverzeichnis – nur im Bericht-Fenster geladen
import { focusFound } from './focusFound';
import pagedUrl from '../../node_modules/pagedjs/dist/paged.polyfill.js?url';
import { qrSvg } from '../workspace/qr';
import { appBase, projectLinkUrl } from '../workspace/projectLink';
import { Fragment, type KeyboardEvent, type ReactNode, type TextareaHTMLAttributes, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { FormDef, FormFieldType, Project, Workspace } from '../workspace/types';
import * as Fk from '../workspace/formKit';
import * as Ol from '../workspace/outline';
import { OutlinePanel } from './OutlinePanel';
import { OUTLINE_TEXT } from '../workspace/terms';
import * as Ps from '../workspace/persons';
import { newId } from '../workspace/workspace';
import { ABBREV_TEXT, abbrevMap, ownAbbrevs } from '../workspace/abbrevs';
import { FORMS_TEXT as T, INK_TEXT as T_INK, PSP_TEXT, FORM_WORDS } from '../workspace/terms';
import { InkSign } from './InkChips';
import { INK_EVENT, getInk } from '../workspace/inkStore';
import { PIC_EVENT, getPic } from '../workspace/imageStore';
import * as Fm from '../workspace/fieldMedia';
import { ContentsRail } from './ProjectContents';
import type { ContentsEntry } from '../workspace/contents';
import { PaperLogo, mediaDrop, useFieldMedia } from './FieldMedia';
import { inkSvg } from '../workspace/ink';
import { ModeWheel } from './ModeWheel';
import { Icon } from './Icon';
import { DevTable } from './TimeSheet';
import { noticeLater } from '../workspace/flash';
import { SAMPLES } from '../workspace/samples';
import { refreshSample } from '../workspace/sampleRefresh';
import { SAMPLE_REFRESH_TEXT as T_SR, PROJECT_SPLIT_TEXT as T_CP } from '../workspace/terms';
import { cmpAttrs, isCopyKey, isMoveKey, startCopyDrag, useCompare, useCopyBridge } from './ProjectCopyBridge';
import { canCopyRows, compareRows, LIST_OF, NOTE_SOURCES } from '../workspace/projectCopyForms';
import { useOverflow } from './Overflow';
import { OVERFLOW_TEXT } from '../workspace/terms';
import { WorkPadButton } from './WorkPadOpen';
import { requestTour, tourAutoStart } from '../workspace/tour';
import * as Rp from '../workspace/gpmReport';
import { staffLines, wpView } from '../workspace/wpSheet';
import { LIVE_PROJECT, liveLocked } from '../workspace/liveProject';
import { PROJECTS_TEXT as T_PJ } from '../workspace/terms';
import { costCurve, earnedValue, evCurve, mtaOf, portfolioOf } from '../workspace/gpmCalc';
import { APP_VERSION } from '../workspace/feedback';
import { Field, PaperSizeWheel, ProjectSheet, paperZoom, usePaperSize } from './ProjectSheet';
import { CoverSheet } from './CoverSheet';
import { COVER_SHEET_TEXT } from '../workspace/terms';
import { eisenGeo, eisenMarks, eisenQuadAt, envPortfolioSvg, figureSvg, loadDefault, loadPersons, shPortfolioSvg, type EisenQuad } from '../workspace/gpmFigures';
import * as Sh from '../workspace/sheets';
import { deleteView } from '../workspace/notes';
import { rolesOf } from '../workspace/projects';
import * as Sp from '../workspace/sprints';
import { MoreLine } from './MoreLine';
import { useSheetFit } from './sheetFit';
import { uiLang, uiLocale } from '../workspace/lang';

/** F-234 D2: Grafik-Blatt → bedienbare Ansicht im Project Desk */
const FIGURE_VIEW: Record<string, 'psp' | 'gantt' | 'res' | undefined> = { psp: 'psp', gantt: 'gantt', phasePlan: 'gantt', load: 'res' };

/** V133 (F-232 P9): Formulare stehen auf einem hellen Blatt wie im Report – Grafiken daher in den Druckfarben */
/** V134: Gewicht einer Spalte für die feste Tabellenaufteilung auf dem Blatt (lange Texte breit, Zahlen und Kästchen schmal). */
const COL_WEIGHT: Record<string, number> = { long: 3, lines: 3, akv: 3, goal: 2, note: 2, name: 2.2, text: 1.6, person: 1.5, roles: 1.5, use: 1.5, phase: 1.4, choice: 1.3, date: 1.45, money: 1.2, number: 0.9, pct: 0.9, accept: 2, gpm: 1, bool: 0.7 };
const colWeight = (c: { key: string; kind: string }) => (c.key === 'code' ? 1 : COL_WEIGHT[c.kind] ?? 1.3);
/** V158: Gewicht nach Inhalt – Zahlen, Beträge, Prozente und Codes brechen nicht sinnvoll um, also Platz für den längsten Wert (≈ 0,15 je Zeichen + Rand). */
const fitWeight = (c: { key: string; kind: string; digits?: number }, values: unknown[]): number => {
  const base = colWeight(c);
  if (c.key !== 'code' && c.kind !== 'number' && c.kind !== 'money' && c.kind !== 'pct') return base;
  const n = values.reduce<number>((m, v) => Math.max(m, v === undefined || v === '' ? 0 : (typeof v === 'number' ? fmtNum(v, c.kind as Fk.FieldKind) : String(v)).length), 0);
  return Math.max(base, 0.19 * n + 0.5);
};
/** V159: Mindestbreite von Code-/Zahlspalten: ca. 8 px je Zeichen (aus fitWeight zurückgerechnet) + 40 px Rand und Feldabstand. */
/** Spalten, die nicht sinnvoll umbrechen (Code, Zahl, Betrag, Prozent) – Text darf schmal werden und umbrechen. */
// V269: Zellen mit weiteren Textfeldern (z. B. Code mit Name darunter) sind Textspalten – sie dürfen umbrechen;
// Zahlen mit Zahlen darunter („nach: 1.000 €“) bleiben feste Spalten
const NUM_KINDS = ['number', 'money', 'pct'];
const isFitCol = (c: { key: string; kind: string; join?: { kind: string }[]; words?: unknown }) => !c.join?.some((j) => !NUM_KINDS.includes(j.kind) && j.kind !== 'bool') && (c.key === 'code' || NUM_KINDS.includes(c.kind) || !!c.words);
const todayDay = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/**
 * V229: „Gliederung“ und „Felder“ öffnen ihr Fenster unter der Kopfleiste der Ansicht. Steckt der Knopf in der
 * aufgeklappten Leiste („n weitere“), hielt sein aria-expanded die Leiste offen – sie verdeckte das Fenster samt
 * „Schließen“. Jetzt klappt sie zu, und der Fokus geht ins geöffnete Fenster (das erste Bedienelement darin).
 */
const concealBar = (btn: HTMLElement, panelId: string, opening: boolean) => {
  const bar = btn.closest<HTMLElement>('.is-ovf-open');
  if (!bar) return;
  bar.dispatchEvent(new Event('ovf:conceal'));
  if (opening) window.setTimeout(() => document.getElementById(panelId)?.querySelector<HTMLElement>('input:not([type=file]):not(:disabled), button:not(:disabled), select:not(:disabled), [tabindex="0"]')?.focus(), 30);
};

const FORM_KEY = 'esource.formChapter.v1';
const loadForm = (): string => {
  try {
    return localStorage.getItem(FORM_KEY) ?? 'charter';
  } catch {
    return 'charter';
  }
};
/** „12.500,50 €“ → 12500.5; leer = ''; Unsinn = undefined */
const parseNum = (v: string): number | '' | undefined => {
  if (!v.trim()) return '';
  // V238 (NF-04): auf Englisch „12,500.50“ – Komma trennt Tausender, Punkt ist das Dezimalzeichen
  const t = uiLang() === 'en' ? v.replace(/,/g, '') : v.replace(/\./g, '').replace(',', '.');
  const x = Number(t.replace(/[€%\s]/g, '').replace('−', '-'));
  return Number.isFinite(x) ? x : undefined;
};
const fmtNum = (v: Fk.CellValue, kind: Fk.FieldKind, digits?: number): string => (typeof v !== 'number' ? (v === undefined ? '' : String(v)) : Fk.fmtNumber(v, kind, digits, uiLocale()));
const dmy = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}` : d);

export function ProjectForms({ ws, p, dispatch, say, inPad, openView, jump, onToc }: { ws: Workspace; p: Project; dispatch: (a: Action) => void; say: (t: string) => void; inPad?: boolean; openView?: (v: 'psp' | 'gantt' | 'res') => void; jump?: { form?: string; row?: string; code?: string; at: number; note?: string; back?: { label: string; go?: () => void } }; onToc?: (x: ContentsEntry) => void }) {
  const tpl = Fk.templateOf(ws, p);
  const [fid, setFidState] = useState(loadForm);
  const form = tpl.forms.find((f) => f.id === fid) ?? tpl.forms[0];
  const [msg, setMsg] = useState<{ text: string; undo?: () => void } | null>(null);
  // V177: „↩︎ Zurück zu …“ nach dem Sprung ins Abkürzungsverzeichnis – steht, solange dieses Formular offen ist
  const [back, setBack] = useState<{ label: string; form: string; go: () => void } | null>(null);
  useEffect(() => {
    if (!back) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (e.altKey && e.key === 'ArrowLeft' && !typing && back.form === fid) {
        e.preventDefault();
        setBack(null);
        back.go();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [back, fid]);
  const [panel, setPanel] = useState(false);
  // F-253 Schritt 2 (V226): Fenster „Gliederung“
  const [outline, setOutline] = useState(false);
  const [useTask, setUseTask] = useState('');
  const [usePerson, setUsePerson] = useState('');
  // V113: Einzelansicht (Arbeitspaket, Statusbericht) – gewählte Zeile; Ziel für neue Abnahmekriterien
  const [rec, setRec] = useState('');
  // V179 (F-243): Kürzel aus der Grundliste, zu dem „?“ gesprungen ist (hervorgehoben unter „Im Bericht kommen von selbst dazu“)
  const [abkCode, setAbkCode] = useState('');
  // V179 (Meldungen am Ort): neue Zeile in 17.1 steht am Tabellenende – die Meldung direkt darunter, nicht oben am Formular
  const [abkMsg, setAbkMsg] = useState<{ text: string; undo?: () => void } | null>(null);
  const tellAbk = (text: string, undo?: () => void) => (setAbkMsg({ text, ...(undo ? { undo } : {}) }), say(text));
  const [acceptTask, setAcceptTask] = useState('');
  // F-234 D4: Auslastungsdiagramm je Ressource (Rad), Vorgabe Projektleitung
  const [loadWho, setLoadWho] = useState('');
  const body = useRef<HTMLDivElement>(null);
  useSheetFit(body); // A444: Spalten nach dem längsten Wort, keine Silbentrennung
  const sectionRef = useRef<HTMLElement>(null);
  const by = ws.profile?.name || undefined;
  const base = inPad ? 'pjf-pad' : 'pjf';
  const tell = (text: string, undo?: () => void) => (setMsg({ text, ...(undo ? { undo } : {}) }), say(text));
  // V159: Beispiel auffrischen direkt am leeren Formular (Meldung mit Rückgängig oben im Formular)
  const sampleHere = SAMPLES.find((sm) => sm.id === p.id);
  const refreshHere = () => {
    if (!sampleHere) return;
    const at = Date.now();
    const r = refreshSample(ws, sampleHere.key, at);
    if (!r.undo) return tell(T_SR.nothing(sampleHere.name));
    const u = r.undo;
    dispatch({ type: 'sampleRefresh', key: sampleHere.key, at });
    tell(T_SR.done(sampleHere.name, r.added), () => dispatch({ type: 'sampleRefreshUndo', undo: u }));
    window.setTimeout(() => document.querySelector<HTMLElement>('.sheet__msg .note__undo')?.focus(), 60);
  };
  const run = (op: Fk.FormOp | Ol.OutlineAction) => dispatch({ type: 'form', op });
  // V250 (F-260 Schritt 3): mit zweiter Seite – Zeilen, Auswahl und ganze Formulare in das Projekt der anderen Seite übernehmen
  const bridge = useCopyBridge();
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => setPicked([]), [form.id, p.id, !!bridge]);
  // V251 (Schritt 4, ZP7): Vergleich je Zeile – Vorgangs-Formulare über die Vorgänge, Listen über compareRows (gleiche Regel wie PSP/Gantt)
  const cmp = useCompare();
  const rowCmp = useMemo(() => (cmp && LIST_OF[form.source] ? compareRows(ws, p.id, cmp.otherId, form) : null), [cmp?.otherId, ws, p.id, form]);
  const noteForm = NOTE_SOURCES.includes(form.source);
  const cmpRow = (id: string, label: (f: string) => string): Record<string, string> => {
    if (!cmp) return {};
    const text = { same: T_CP.cmpSame(cmp.other), diff: T_CP.cmpDiff(cmp.other), only: T_CP.cmpOnly(p.name) };
    if (noteForm) return cmpAttrs(cmp.mode, cmp.tasks.get(id), cmp.onlyHere.has(id), text, (f) => T_CP.cmpFields[f] ?? f);
    return rowCmp ? cmpAttrs(cmp.mode, rowCmp.a.get(id), rowCmp.onlyA.includes(id), text, label) : {};
  };
  const cmpThere = cmp?.mode === 'diff' ? (noteForm ? 0 : rowCmp?.onlyB.length ?? 0) : 0;

  useEffect(() => (setMsg(null), setAbkMsg(null)), [form.id, p.id]);
  // V159 (Enrico 14:24 „Die Meldung bleibt zu lange stehen“): Meldungen im Formular schließen nach der eingestellten
  // Dauer wie überall (mit Rückgängig länger); stand der Fokus darin, geht er zurück ins Formular
  useEffect(() => {
    if (!msg) return;
    const t = noticeLater(() => {
      const inside = document.activeElement?.closest('.sheet__msg.dc__msg');
      setMsg(null);
      if (inside) window.setTimeout(() => body.current?.querySelector<HTMLElement>('input, textarea, select, button')?.focus(), 0);
    }, msg.undo ? 2 : 1);
    return () => window.clearTimeout(t);
  }, [msg]);
  // V110: Tour „Formulare“ startet einmal von selbst, wenn man die Formulare zum ersten Mal öffnet
  useEffect(() => {
    if (!tourAutoStart('forms')) return;
    const t = window.setTimeout(() => requestTour('forms', true), 700);
    return () => window.clearTimeout(t);
  }, []);

  const setFid = (id: string) => {
    setFidState(id);
    try {
      localStorage.setItem(FORM_KEY, id);
    } catch {
      /* ohne Speicher: bis zum Neuladen */
    }
    const f = tpl.forms.find((x) => x.id === id);
    if (f) say(`${T.chapter} ${f.chapter} ${Fk.shownName(f.name)}`);
  };

  const cols = Fk.columnsOf(p, form);
  const rows = Fk.rowsOf(ws, p.id, form);
  const missing = Fk.missingOf(ws, p.id, form);
  const miss = new Set(missing.flatMap((m) => m.keys.map((k) => `${m.row}|${k}`)));
  const openCount = missing.reduce((s, m) => s + m.keys.length, 0);
  // V111: doppelte Codes am Ort zeigen (Zelle + Zähler oben)
  const dups = Fk.dupCodesOf(ws, p.id, form);
  const dupRows = new Set([...dups.values()].flat());
  // V269 (F-253 Schritt 5, Doc V225 R8): Zwischenzeilen (z. B. Oberziele in 2.2) – Code und Bezeichnung über die ganze Breite
  const bands = Fk.bandRows(form, rows);
  const bandCols = [...cols.filter((c) => c.key === 'code'), ...cols.filter((c) => c.key !== 'code' && !c.readonly && (c.kind === 'text' || c.kind === 'long')).slice(0, 1)];
  // A459: Der Name steht auch in einer zusammengefassten Zelle (Risiko: unter dem Code)
  const labelCol = (form.fold ? cols.flatMap((c): Fk.FormCol[] => [c, ...(c.join ?? [])]) : cols).find((c) => !c.readonly && (c.kind === 'text' || c.kind === 'long')) ?? cols[0];
  const rowLabel = (rowId: string, i: number) => {
    const v = labelCol ? Fk.cellValue(ws, p.id, form, rowId, labelCol.key) : undefined;
    return typeof v === 'string' && v.trim() ? v.trim().split('\n')[0].slice(0, 60) : String(i + 1);
  };
  const focusRow = (id: string) =>
    window.setTimeout(() => body.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(id)}"] input:not([type=checkbox]), [data-row="${CSS.escape(id)}"] textarea, [data-row="${CSS.escape(id)}"] select`)?.focus(), 0);

  const add = (init?: { task?: string; person?: string }) => {
    const at = Date.now();
    const id = newId();
    const r = Fk.addRow(ws, p.id, form, { id, now: at, by, init });
    if (!r) {
      tell(form.source === 'conflicts' ? T.conflictsNone : form.source === 'accept' ? T.acceptNone : T.usesNone);
      return;
    }
    run({ op: 'add', pid: p.id, form, id, at, by, init });
    tell(T.added, () => run({ op: 'remove', pid: p.id, form, row: r.id, at: Date.now() }));
    if (form.layout === 'record') setRec(r.id);
    focusRow(r.id);
  };
  const remove = (rowId: string, i: number) => {
    const at = Date.now();
    const r = Fk.removeRow(ws, p.id, form, rowId, at);
    if (!r) return;
    run({ op: 'remove', pid: p.id, form, row: rowId, at });
    tell(T.removed(rowLabel(rowId, i)), () => run({ op: 'undoRow', undo: r.undo, at: Date.now() }));
  };
  const move = (rowId: string, by1: number) => {
    run({ op: 'move', pid: p.id, form, row: rowId, by: by1, at: Date.now() });
    say(T.moved);
    focusRow(rowId);
  };
  const rowCopy = !!bridge && canCopyRows(form);
  /** markierte Zeilen, wenn die Zeile dazugehört – sonst nur diese Zeile */
  const rowsFor = (rowId: string) => (picked.includes(rowId) && picked.length > 1 ? picked : [rowId]);
  const sendRows = (rowId?: string) => {
    if (!bridge) return;
    const ids = rowId ? rowsFor(rowId) : picked;
    if (!ids.length) return;
    bridge.send({ kind: 'rows', form: form.id, ids, from: p.id });
    setPicked([]);
  };
  const formCopy = !!bridge && form.layout !== 'figure' && (canCopyRows(form) || form.source === 'charter' || form.source === 'texts');
  const rowKey = (e: KeyboardEvent, rowId: string) => {
    if (bridge && rowCopy && isCopyKey(e)) return e.preventDefault(), sendRows(rowId);
    if (bridge && rowCopy && isMoveKey(e) && NOTE_SOURCES.includes(form.source)) return e.preventDefault(), bridge.send({ kind: 'move', ids: rowsFor(rowId), from: p.id });
    if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') || !Fk.canMoveRow(form)) return;
    e.preventDefault();
    move(rowId, e.key === 'ArrowUp' ? -1 : 1);
  };
  const setValue = (rowId: string, key: string, value: Fk.CellValue) => run({ op: 'cell', pid: p.id, form, row: rowId, key, value, at: Date.now(), by });

  // V112 F-228 Stufe 2: Kopf mit Überlauf – Überschrift und Kapitel-Rad bleiben, „noch offen“ ebenfalls (Rückmeldung)
  const topRef = useRef<HTMLElement>(null);
  const topOvf = useOverflow(topRef, { label: OVERFLOW_TEXT.viewHead, keep: '.dc__head, .pjf__chapter, .pjf__open' });
  const templates = Fk.templatesOf(ws);
  const tasks = Fk.rowsOf(ws, p.id, Fk.GPM_D.forms.find((f) => f.id === 'tasks')!);
  const persons = Ps.personList(ws);
  const taskForm = Fk.GPM_D.forms.find((f) => f.id === 'tasks')!;
  const msForm = Fk.GPM_D.forms.find((f) => f.id === 'milestones')!;
  const targets = [...Fk.rowsOf(ws, p.id, msForm), ...tasks];
  const recRow = rows.find((r) => r.id === rec) ?? rows[0];
  // V146 (F-232 P10): Verweis aus dem QR-Code – Kapitel und Eintrag (z. B. 8.3 mit dem Arbeitspaket) zeigen
  useEffect(() => {
    if (!jump) return;
    // V177 (Enrico 22:00): Zurück an die Stelle – aus einem anderen Formular zurück zu diesem, sonst zur vorigen Ansicht
    if (jump.back) {
      const prev = fid;
      setBack({ label: jump.back.label, form: jump.form ?? '', go: jump.back.go ?? (() => setFid(prev)) });
    }
    if (jump.form && tpl.forms.some((f) => f.id === jump.form)) setFid(jump.form);
    if (jump.row) setRec(jump.row);
    // F-243 (V177): aus dem Abkürzungs-Tooltip – Zeile ansteuern, Meldung hier am Formular (Meldungen am Ort)
    if (jump.row && jump.form === 'abbrevs') window.setTimeout(() => focusRow(jump.row!), 80);
    // V183 (Suche, S6/S7): jede gefundene Formularzeile bekommt den Fokus, mittig im Blick (focusFound wie PSP/Register);
    // bei Feldlisten je Zeile (record) das erste Feld des gewählten Eintrags
    else if (jump.row) {
      const id = jump.row;
      const sel = `[data-row="${CSS.escape(id)}"]`;
      focusFound(() => body.current?.querySelector<HTMLElement>(`${sel} input:not([type=checkbox]), ${sel} textarea, ${sel} select, ${sel} button, ${sel} [tabindex="0"]`) ?? body.current?.querySelector<HTMLElement>('.pf__record input:not([type=checkbox]), .pf__record textarea, .pf__record select'));
    }
    // V179: Kürzel ohne eigene Zeile – Fokus auf seine Zeile in der Liste darunter (Bildschirmleser hören Kürzel und Bedeutung)
    setAbkCode(jump.form === 'abbrevs' && jump.code ? jump.code : '');
    if (jump.form === 'abbrevs' && jump.code) {
      const c = jump.code;
      window.setTimeout(() => {
        const li = body.current?.querySelector<HTMLElement>(`[data-abk="${CSS.escape(c)}"]`);
        li?.scrollIntoView({ block: 'center' });
        li?.focus({ preventScroll: true });
      }, 120);
    }
    if (jump.note) (jump.form === 'abbrevs' ? tellAbk : tell)(jump.note);
  }, [jump?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  const recAt = recRow ? rows.indexOf(recRow) : -1;
  // V144 (F-238 S6): Unterschriften als Tinte im Bericht – Striche vorab aus dem Gerätespeicher laden (Bericht bleibt synchron, kein Pop-up-Blocker)
  const inkKey = Rp.reportInkRefs(ws, p.id).join('|');
  const [inks, setInks] = useState<Map<string, string>>(() => new Map());
  useEffect(() => {
    let live = true;
    const load = () =>
      void Promise.all(inkKey.split('|').filter(Boolean).map(async (ref) => [ref, await getInk(ref)] as const)).then((all) => {
        if (!live) return;
        const m = new Map<string, string>();
        for (const [ref, r] of all) if (r) m.set(ref, inkSvg(r.strokes, r.w, r.h));
        setInks(m);
      });
    load();
    window.addEventListener(INK_EVENT, load);
    return () => {
      live = false;
      window.removeEventListener(INK_EVENT, load);
    };
  }, [inkKey]);
  // V152: Bilder der Meldungen (Anlage A) ebenso vorab laden – als Daten-URL, damit der Bericht in sich geschlossen bleibt
  const picKey = Rp.reportPicRefs(ws, p.id).join('|');
  const [pics, setPics] = useState<Map<string, string>>(() => new Map());
  useEffect(() => {
    let live = true;
    const asUrl = (b: Blob) =>
      new Promise<string | null>((ok) => {
        const r = new FileReader();
        r.onload = () => ok(typeof r.result === 'string' ? r.result : null);
        r.onerror = () => ok(null);
        r.readAsDataURL(b);
      });
    const load = () =>
      void Promise.all(picKey.split('|').filter(Boolean).map(async (ref) => [ref, await getPic(ref).then((x) => (x ? asUrl(x.blob) : null), () => null)] as const)).then((all) => {
        if (!live) return;
        const m = new Map<string, string>();
        for (const [ref, url] of all) if (url) m.set(ref, url);
        setPics(m);
      });
    load();
    window.addEventListener(PIC_EVENT, load);
    return () => {
      live = false;
      window.removeEventListener(PIC_EVENT, load);
    };
  }, [picKey]);
  const openReport = () => {
    const html = Rp.reportHtml(ws, p.id, { version: APP_VERSION, day: todayDay(), inks, base: appBase(), pics, paged: new URL(pagedUrl, window.location.href).href });
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    const w = window.open(url, '_blank');
    if (w) tell(T.reportOpened);
    else {
      // Fenster gesperrt (z. B. Pop-up-Blocker): Bericht unsichtbar laden und gleich den Druckdialog öffnen
      document.querySelector('iframe.pjf__print')?.remove();
      const fr = document.createElement('iframe');
      fr.className = 'pjf__print';
      fr.title = T.report;
      fr.setAttribute('aria-hidden', 'true');
      fr.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
      fr.srcdoc = Rp.reportHtml(ws, p.id, { version: APP_VERSION, day: todayDay(), inks, base: appBase(), pics });
      fr.onload = () => {
        fr.contentWindow?.focus();
        fr.contentWindow?.print();
      };
      document.body.append(fr);
      tell(T.reportSaved);
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 120000);
  };
  const curve = form.layout === 'chart' && form.source === 'costs' ? costCurve(ws, p.id) : null;
  const mta = form.source === 'mta' ? mtaOf(ws, p.id, Fk.evDay()) : null;
  const evc = form.source === 'ev' ? evCurve(ws, p.id, Fk.evDay()) : null;
  const dots = form.layout === 'portfolio' ? portfolioOf(p) : [];
  const dotsOpen = form.layout === 'portfolio' ? dots.filter((d) => (form.filter === 'sh' ? d.attitude === undefined || d.power === undefined : !d.side || !d.area)).length : 0;
  const eur = (v: number) => `${v.toLocaleString(uiLocale(), { maximumFractionDigits: 0 })} €`;
  // V133 (F-232 P9): Blatt wie im Report – breite Tabellen (mehr als 7 Spalten) im Querformat wie die Seiten „wide“ im Bericht
  const [size, setSize] = usePaperSize(say);
  const wide = Fk.isWideForm(form, cols.length);
  // V205: Formular „0 Deckblatt“ hat eigene Felder (COVER_KEYS) und ein eigenes Blatt wie Seite 1 im Report
  const isCover = form.id === 'cover';
  const isCharter = !isCover && form.source === 'charter' && form.layout === 'fields';
  // V137 (Enrico 12:59 „Alle Ansichten … müssen auch in ihrer Ansicht bearbeitbar sein“): Kästen der Grafik am Ort bearbeiten und verschieben (D3)
  const [figEdit, setFigEdit] = useState<{ key: string; x: number; y: number; base?: string } | null>(null);
  const figRef = useRef<HTMLElement>(null);
  const drag = useRef<{ key: string; el: SVGGElement; sx: number; sy: number; k: number; moved: boolean; dx0: number; dy0: number } | null>(null);
  const skipClick = useRef(false);
  useEffect(() => setFigEdit(null), [form.id, p.id]);
  const figKind = form.figure;
  const movable = figKind === 'goalTree' || figKind === 'psp' || figKind === 'org';
  // V139 (Enrico 13:52): Eisenhower – Einträge in ein anderes Feld ziehen (setzt wichtig/dringend), Alt+Pfeil ebenso
  const quadDrag = figKind === 'eisenhower';
  // V139 (Enrico 13:55): Rad „Einträge“ Gekürzt · Alle – bei „Alle“ wachsen die Felder mit (je Gerät gemerkt);
  // V140 (F-237 H7): dritte Stellung „Erledigte“ zeigt auch erledigte Einträge (durchgestrichen)
  const [eisenMode, setEisenModeState] = useState<'short' | 'all' | 'done'>(() => {
    try {
      const v = localStorage.getItem('esource.eisenAll.v1');
      return v === 'all' || v === 'done' ? v : 'short';
    } catch {
      return 'short';
    }
  });
  const eisenAll = eisenMode !== 'short';
  const setEisenMode = (m: 'short' | 'all' | 'done') => {
    setEisenModeState(m);
    try {
      localStorage.setItem('esource.eisenAll.v1', m);
    } catch {
      /* nur bis zum Neuladen */
    }
    say(m === 'all' ? T.figAllOn : m === 'done' ? T.figAllDoneOn : T.figAllOff);
  };
  // V140 (F-237): mehrere Matrizen in 15.2 – gewählte Matrix, Auswahl „abbilden“ bzw. „Arbeitspakete übernehmen“
  const mats = quadDrag ? Sh.projectMatrices(ws, p.id) : [];
  const mat = quadDrag ? Sh.projectMatrix(ws, p.id) : undefined;
  const matOwn = !!mat && Sh.matrixProject(mat) === p.id;
  const [eisenPick, setEisenPick] = useState<null | 'map' | 'take'>(null);
  const [pickSel, setPickSel] = useState<string[]>([]);
  const pickRef = useRef<HTMLDivElement>(null);
  useEffect(() => setEisenPick(null), [form.id, p.id]);
  const eisen = (act: Fk.EisenAct) => run({ op: 'eisen', pid: p.id, act, at: Date.now() });
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const newMatrix = () => {
    const id = newId();
    // V190 (E2): Projekt-Matrix heißt „Priorisierung der Projektaufgaben – …“ (gibt es den Namen schon, mit Nummer)
    const base = Sh.prioName(p.name);
    const taken = new Set(Sh.matricesOf(ws).map((v) => v.name));
    let name = base;
    for (let k = 2; taken.has(name); k++) name = `${base} ${k}`.slice(0, 80);
    eisen({ kind: 'new', id, name, date: today() });
    tell(T.eisenNew(name), () => eisen({ kind: 'delete', view: id }));
    window.setTimeout(() => figRef.current?.querySelector<HTMLInputElement>('.pjf__eisenmeta input')?.focus(), 30);
  };
  const openPick = (k: 'map' | 'take') => {
    setPickSel(k === 'map' ? (p.eisenMaps ?? []).filter((x) => Sh.matricesOf(ws).some((v) => v.id === x)) : []);
    setEisenPick(k);
    window.setTimeout(() => pickRef.current?.querySelector<HTMLElement>('input, button')?.focus(), 0);
  };
  const closePick = () => {
    const k = eisenPick;
    setEisenPick(null);
    window.setTimeout(() => figRef.current?.querySelector<HTMLElement>(`[data-pick="${k}"]`)?.focus(), 0);
  };
  const applyPick = () => {
    if (eisenPick === 'map') {
      const had = new Set(p.eisenMaps ?? []);
      const want = new Set(pickSel);
      const on = pickSel.filter((x) => !had.has(x));
      const off = [...had].filter((x) => !want.has(x));
      for (const v of off) eisen({ kind: 'map', view: v, on: false });
      for (const v of on) eisen({ kind: 'map', view: v, on: true });
      tell(T.eisenMapped(on.length, off.length), on.length || off.length ? () => { for (const v of on) eisen({ kind: 'map', view: v, on: false }); for (const v of off) eisen({ kind: 'map', view: v, on: true }); } : undefined);
    } else if (eisenPick === 'take' && mat) {
      const ids = pickSel;
      const was = mat.ids;
      if (ids.length) eisen({ kind: 'take', view: mat.id, ids });
      tell(T.eisenTaken(ids.length), ids.length ? () => run({ op: 'undoRow', undo: { kind: 'eisen', view: mat.id, ids: was, note: ids[0] }, at: Date.now() }) : undefined);
    }
    closePick();
  };
  const dropMatrix = () => {
    if (!mat) return;
    if (matOwn) {
      const r = deleteView(ws, mat.id);
      if (!r) return;
      const maps = p.eisenMaps;
      eisen({ kind: 'delete', view: mat.id });
      tell(T.eisenDeleted(mat.name), () => eisen({ kind: 'restore', undo: r.undo, maps, sel: mat.id }));
    } else {
      const id = mat.id;
      eisen({ kind: 'map', view: id, on: false });
      tell(T.eisenUnmapped(mat.name), () => eisen({ kind: 'map', view: id, on: true }));
    }
  };
  const addEntry = (q: EisenQuad) => {
    if (!mat) return;
    const id = newId();
    const at = Date.now();
    const init = { quad: q };
    const r = Fk.addRow(ws, p.id, form, { id, now: at, by, init });
    if (!r) return;
    run({ op: 'add', pid: p.id, form, id, at, by, init });
    tell(T.eisenAdded(T.figQuadName[q]), () => run({ op: 'remove', pid: p.id, form, row: id, at: Date.now() }));
    setFigEdit({ key: `eisenhower:${id}`, x: 0, y: 48 });
  };
  const removeEntry = (key: string) => {
    const id = key.split(':')[1];
    const n = (ws.notes ?? []).find((x) => x.id === id);
    const r = Fk.removeRow(ws, p.id, form, id, Date.now());
    if (!r || !n) return;
    run({ op: 'remove', pid: p.id, form, row: id, at: Date.now() });
    tell(T.eisenRemoved(n.title || id), () => run({ op: 'undoRow', undo: r.undo, at: Date.now() }));
    window.setTimeout(() => figRef.current?.querySelector<HTMLElement>('[data-edit^="eisenhower:"], [data-quad]')?.focus(), 30);
  };
  const setQuad = (key: string, q: EisenQuad) => {
    const id = key.split(':')[1];
    const n = (ws.notes ?? []).find((x) => x.id === id);
    if (!n) return;
    const mk = eisenMarks(q);
    if (!!n.important === mk.important && !!n.urgent === mk.urgent) return;
    const at = Date.now();
    const was = { important: !!n.important, urgent: !!n.urgent };
    run({ op: 'cell', pid: p.id, form, row: id, key: 'important', value: mk.important, at, by });
    run({ op: 'cell', pid: p.id, form, row: id, key: 'urgent', value: mk.urgent, at, by });
    tell(T.figQuad(T.figQuadName[q]), () => {
      run({ op: 'cell', pid: p.id, form, row: id, key: 'important', value: was.important, at: Date.now(), by });
      run({ op: 'cell', pid: p.id, form, row: id, key: 'urgent', value: was.urgent, at: Date.now(), by });
    });
  };
  const quadOf = (key: string): EisenQuad => {
    const n = (ws.notes ?? []).find((x) => x.id === key.split(':')[1]);
    return n?.important ? (n.urgent ? 'do' : 'plan') : n?.urgent ? 'delegate' : 'drop';
  };
  const addEisenTask = () => {
    const tf = tpl.forms.find((f) => f.id === 'tasks') ?? Fk.GPM_D.forms.find((f) => f.id === 'tasks');
    if (!tf) return;
    const id = newId();
    const at = Date.now();
    const r = Fk.addRow(ws, p.id, tf, { id, now: at, by });
    if (!r) return;
    run({ op: 'add', pid: p.id, form: tf, id, at, by });
    // V140 (F-237): das neue Arbeitspaket liegt gleich in der gewählten Matrix
    if (mat) eisen({ kind: 'take', view: mat.id, ids: [r.id] });
    tell(T.added, () => run({ op: 'remove', pid: p.id, form: tf, row: r.id, at: Date.now() }));
    // Kasten-Fenster mit Titel usw. gleich öffnen; der neue Eintrag steht unter „liegen lassen“
    setFigEdit({ key: `tasks:${r.id}`, x: 0, y: 48 });
  };
  const offNow = (key: string) => (figKind ? p.figLayout?.[figKind]?.[key] : undefined) ?? { dx: 0, dy: 0 };
  const openFig = (el: Element) => {
    const key = el.getAttribute('data-edit');
    const host = figRef.current;
    if (!key || !host) return;
    const b = el.getBoundingClientRect();
    const h = host.getBoundingClientRect();
    setFigEdit({ key, x: Math.max(0, Math.min(b.left - h.left, h.width - 340)), y: b.bottom - h.top + 6, base: el.getAttribute('data-base') ?? undefined });
  };
  const focusBox = (key: string) => window.setTimeout(() => figRef.current?.querySelector<SVGGElement>(`[data-edit="${CSS.escape(key)}"]`)?.focus(), 0);
  const moveBox = (key: string, dx: number, dy: number) => {
    if (!figKind) return;
    run({ op: 'figMove', pid: p.id, fig: figKind, key, dx, dy, at: Date.now() });
    say(T.figMoved);
  };
  const figHandlers = {
    onClick: (e: React.MouseEvent) => {
      if (skipClick.current) return void (skipClick.current = false);
      const el = (e.target as Element).closest('[data-edit]');
      if (el) openFig(el);
    },
    onDoubleClick: (e: React.MouseEvent) => {
      // V140 (F-237 H3): Doppelklick in ein leeres Stück eines Felds legt dort einen Eintrag an
      const q = (e.target as Element).closest('[data-quad]')?.getAttribute('data-quad') as EisenQuad | null;
      if (quadDrag && q && !(e.target as Element).closest('[data-edit]')) addEntry(q);
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      const qEl = (e.target as Element).closest('[data-quad]');
      if (quadDrag && qEl && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        return addEntry(qEl.getAttribute('data-quad') as EisenQuad);
      }
      const el = (e.target as Element).closest('[data-edit]');
      if (!el) return;
      const key = el.getAttribute('data-edit')!;
      if (quadDrag && (e.key === 'Delete' || e.key === 'Backspace')) {
        e.preventDefault();
        return removeEntry(key);
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openFig(el);
      } else if (quadDrag && e.altKey && e.key.startsWith('Arrow')) {
        e.preventDefault();
        const mk = eisenMarks(quadOf(key));
        if (e.key === 'ArrowUp') mk.important = true;
        if (e.key === 'ArrowDown') mk.important = false;
        if (e.key === 'ArrowRight') mk.urgent = true;
        if (e.key === 'ArrowLeft') mk.urgent = false;
        setQuad(key, mk.important ? (mk.urgent ? 'do' : 'plan') : mk.urgent ? 'delegate' : 'drop');
        focusBox(key);
      } else if (movable && e.altKey && e.key.startsWith('Arrow')) {
        e.preventDefault();
        const o = offNow(key);
        const st = e.shiftKey ? 40 : 10;
        moveBox(key, o.dx + (e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0), o.dy + (e.key === 'ArrowUp' ? -st : e.key === 'ArrowDown' ? st : 0));
        focusBox(key);
      }
    },
    onPointerDown: (e: React.PointerEvent) => {
      if (!(movable || quadDrag) || e.button !== 0) return;
      const el = (e.target as Element).closest('[data-edit]') as SVGGElement | null;
      const svg = el?.ownerSVGElement;
      if (!el || !svg) return;
      const k = svg.viewBox.baseVal.width / svg.getBoundingClientRect().width || 1;
      const key = el.getAttribute('data-edit')!;
      const o = offNow(key);
      drag.current = { key, el, sx: e.clientX, sy: e.clientY, k, moved: false, dx0: o.dx, dy0: o.dy };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const mx = e.clientX - d.sx;
      const my = e.clientY - d.sy;
      if (!d.moved && Math.hypot(mx, my) < 4) return;
      if (!d.moved) (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      d.moved = true;
      d.el.setAttribute('transform', `translate(${mx * d.k} ${my * d.k})`);
      d.el.classList.add('is-drag');
    },
    onPointerUp: (e: React.PointerEvent) => {
      const d = drag.current;
      drag.current = null;
      if (!d?.moved) return;
      skipClick.current = true;
      window.setTimeout(() => (skipClick.current = false), 60);
      d.el.removeAttribute('transform');
      d.el.classList.remove('is-drag');
      if (quadDrag) {
        const svg = d.el.ownerSVGElement;
        const b = svg?.getBoundingClientRect();
        const q = b ? eisenQuadAt((e.clientX - b.left) * d.k, (e.clientY - b.top) * d.k, eisenGeo(ws, p.id, eisenAll, mat?.id, eisenMode === 'done')) : null;
        if (q) setQuad(d.key, q);
        else say(T.figQuadOut);
        return;
      }
      moveBox(d.key, d.dx0 + (e.clientX - d.sx) * d.k, d.dy0 + (e.clientY - d.sy) * d.k);
    },
  };
  const figureBlock = () => {
    const people = form.figure === 'load' ? loadPersons(ws, p.id) : [];
    const who = people.some((x) => x.id === loadWho) ? loadWho : loadDefault(ws, p.id);
    const svg = figureSvg(ws, p.id, form.figure, { person: who, row: quadDrag ? mat?.id : recRow?.id, all: eisenAll, done: eisenMode === 'done', inks, base: appBase() });
    const target = form.figure ? FIGURE_VIEW[form.figure] : undefined;
    const editable = !!svg && (svg.includes('data-edit=') || quadDrag);
    return (
      <figure className={`pjf__figure pjf__fig is-${form.figure}`} ref={figRef}>
        {quadDrag && eisenBlock()}
        {(people.length > 1 || (target && openView) || quadDrag || (movable && p.figLayout?.[form.figure!])) && (
          <div className="pjf__figbar">
            {people.length > 1 && (
              <span className="layouts__label pj__wheel pjf__figwho">
                <span aria-hidden="true">{T.figWho}</span>
                <ModeWheel label={T.figWho} value={who} onChange={(id) => (setLoadWho(id), say(people.find((x) => x.id === id)?.name ?? ''))} options={people.map((x) => ({ id: x.id, name: x.name, hint: `${x.total.toLocaleString(uiLocale())} h` }))} />
              </span>
            )}
            {quadDrag && (
              <span className="layouts__label pj__wheel pjf__figwho">
                <span aria-hidden="true">{T.figAll}</span>
                <ModeWheel label={T.figAll} value={eisenMode} onChange={(v) => setEisenMode(v as 'short' | 'all' | 'done')} options={[{ id: 'short', name: T.figAllShort, hint: T.figAllShortHint }, { id: 'all', name: T.figAllAll, hint: T.figAllAllHint }, { id: 'done', name: T.figAllDone, hint: T.figAllDoneHint }]} />
              </span>
            )}
            <span className="pjf__figacts2">
              {quadDrag && mat && (
                <button type="button" className="help__run" title={T.figAddTaskHint} onClick={addEisenTask}>
                  <Icon name="plus" size={12} className="icon icon--inline" /> {T.figAddTask}
                </button>
              )}
              {movable && p.figLayout?.[form.figure!] && (
                <button type="button" className="help__run" onClick={() => (run({ op: 'figReset', pid: p.id, fig: form.figure!, at: Date.now() }), tell(T.figResetDone))}>
                  {T.figReset}
                </button>
              )}
              {target && openView && (
                <button type="button" className="help__run" title={T.figOpen(T.figView[target])} onClick={() => openView(target)}>
                  {T.figView2(T.figView[target])}
                </button>
              )}
            </span>
          </div>
        )}
        {quadDrag && !mat ? (
          <p className="lc__muted">{T.eisenNone}</p>
        ) : svg ? (
          target && openView && !editable ? (
            <button type="button" className="pjf__figbtn" title={T.figOpen(T.figView[target])} aria-label={T.figOpen(T.figView[target])} onClick={() => openView(target)}>
              <span className="pjf__svg" dangerouslySetInnerHTML={{ __html: svg }} />
            </button>
          ) : (
            <div className={`pjf__svg${editable ? ' is-editable' : ''}`} dangerouslySetInnerHTML={{ __html: svg }} {...(editable ? figHandlers : {})} />
          )
        ) : (
          <p className="lc__muted">{T.figNone[form.figure ?? 'goalTree']}</p>
        )}
        {figEdit && editable && (
          <FigEditor key={figEdit.key} edit={figEdit} fig={form.figure} ws={ws} p={p} tpl={tpl} run={run} tell={tell} say={say} by={by}
            onOpen={(key) => window.setTimeout(() => { const el = figRef.current?.querySelector(`[data-edit="${CSS.escape(key)}"]`); if (el) openFig(el); }, 30)}
            onClose={(back) => (setFigEdit(null), back && focusBox(figEdit.key))} />
        )}
        {/* V160 (offen aus V159): Grafik-Unterschrift in einer Zeile mit „mehr“ wie die übrigen Erklärtexte */}
        {svg && (
          <figcaption className="pjf__figcap">
            <MoreLine store="formFigCaption" className="help__text">
              {T.figCaption[form.figure ?? 'goalTree']}{editable ? ` ${movable ? T.figEditHint : quadDrag ? T.figEisenHint : T.figEditHint2}` : target && openView ? ` ${T.figOpenHint(T.figView[target])}` : ''}
            </MoreLine>
          </figcaption>
        )}
      </figure>
    );
  };
  /** V140 (F-237): Matrizen in 15.2 – Rad „Matrix“, anlegen, aus Notizen abbilden, Arbeitspakete übernehmen, Name/Person/Datum */
  const eisenBlock = () => {
    const names = [...new Set(rolesOf(p).map((r) => (r.person ? Ps.personById(ws, r.person)?.name : undefined) ?? r.name).filter(Boolean))];
    const pickList =
      eisenPick === 'map'
        ? Sh.matricesOf(ws).filter((v) => { const pj = Sh.matrixProject(v); return pj !== p.id && !Sh.subProjectIds(ws, p.id).has(pj ?? ''); }).map((v) => {
            const pj = Sh.matrixProject(v);
            const where = Sh.theMatrix(ws)?.id === v.id ? T.eisenPersonal : pj ? T.eisenOfProject((ws.projects ?? []).find((x) => x.id === pj)?.name ?? '') : T.eisenNotes;
            return { id: v.id, name: v.name, hint: `${where}${v.person ? ` · ${v.person}` : ''}` };
          })
        : eisenPick === 'take' && mat
          ? Fk.openWorkPackages(ws, p.id, true).filter((w) => !mat.ids.includes(w.id)).map((w) => ({ id: w.id, name: `${w.code ? `${w.code} ` : ''}${w.title}`, hint: w.project !== p.id ? T.eisenOfSub((ws.projects ?? []).find((x) => x.id === w.project)?.name ?? '') : '' }))
          : [];
    const commit = (k: 'name' | 'person' | 'date', v: string) => {
      if (!mat || (mat[k] ?? '') === v.trim()) return;
      if (k === 'name' && !v.trim()) return;
      eisen({ kind: 'edit', view: mat.id, [k]: v });
      tell(T.figSaved);
    };
    const field = (k: 'name' | 'person' | 'date', label: string, type: string, hint: string) => (
      <label className="pjf__eisenfield">
        <span>{label}</span>
        <input
          key={`${mat?.id}-${k}-${mat?.[k] ?? ''}`}
          type={type}
          defaultValue={mat?.[k] ?? ''}
          title={hint}
          {...(k === 'person' ? { list: `${base}-eisenwho`, placeholder: T.eisenMe } : {})}
          onBlur={(e) => commit(k, e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), commit(k, (e.target as HTMLInputElement).value))}
        />
      </label>
    );
    return (
      <div className="pjf__eisen">
        <div className="pjf__figbar" role="group" aria-label={T.eisenGroup}>
          {mats.length > 0 && mat && (
            <span className="layouts__label pj__wheel pjf__figwho">
              <span aria-hidden="true">{T.eisenWhich}</span>
              <ModeWheel label={T.eisenWhich} value={mat.id} onChange={(id) => (eisen({ kind: 'select', view: id }), say(mats.find((v) => v.id === id)?.name ?? ''))} options={mats.map((v) => { const pj = Sh.matrixProject(v); return { id: v.id, name: v.name, hint: pj === p.id ? T.eisenOwnHint : pj && Sh.subProjectIds(ws, p.id).has(pj) ? T.eisenOfSub((ws.projects ?? []).find((x) => x.id === pj)?.name ?? '') : T.eisenMapHint }; })} />
            </span>
          )}
          <span className="pjf__figacts2">
            <button type="button" className="help__run" title={T.eisenNewHint} onClick={newMatrix}>
              <Icon name="plus" size={12} className="icon icon--inline" /> {T.eisenNewBtn}
            </button>
            {/* V190 (Doc V190, E5): keine persönliche Matrix mehr in 15.2 abbilden */}
            {mat && (
              <button type="button" className="help__run" data-pick="take" aria-expanded={eisenPick === 'take'} title={T.eisenTakeHint} onClick={() => (eisenPick === 'take' ? closePick() : openPick('take'))}>
                {T.eisenTakeBtn}
              </button>
            )}
            {mat && matOwn && (
              <button type="button" className="help__run" title={matOwn ? T.eisenDeleteHint : T.eisenUnmapHint} onClick={dropMatrix}>
                {matOwn ? <><Icon name="trash" size={12} className="icon icon--inline" /> {T.eisenDeleteBtn}</> : T.eisenUnmapBtn}
              </button>
            )}
          </span>
        </div>
        {eisenPick && (
          <div className="pjf__eisenpick sunken" role="dialog" aria-label={eisenPick === 'map' ? T.eisenMapBtn : T.eisenTakeBtn} ref={pickRef} onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), closePick())}>
            <p className="help__text">{eisenPick === 'map' ? T.eisenMapIntro : T.eisenTakeIntro}</p>
            {pickList.length ? (
              <ul className="pjf__eisenlist">
                {pickList.map((x) => (
                  <li key={x.id}>
                    <label className="pjf__check">
                      <input type="checkbox" checked={pickSel.includes(x.id)} onChange={(e) => setPickSel(e.target.checked ? [...pickSel, x.id] : pickSel.filter((y) => y !== x.id))} /> {x.name}
                      {x.hint && <span className="lc__muted"> – {x.hint}</span>}
                    </label>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="lc__muted">{eisenPick === 'map' ? T.eisenMapNone : T.eisenTakeNone}</p>
            )}
            <span className="pjf__figacts2">
              {eisenPick === 'take' && pickList.length > 1 && (
                <button type="button" className="help__run" onClick={() => setPickSel(pickSel.length === pickList.length ? [] : pickList.map((x) => x.id))}>
                  {pickSel.length === pickList.length ? T.eisenNoneBtn : T.eisenAllBtn}
                </button>
              )}
              {pickList.length > 0 && (
                <button type="button" className="help__run" onClick={applyPick}>
                  {T.eisenApply}
                </button>
              )}
              <button type="button" className="help__run" onClick={closePick}>
                {T.eisenCancel}
              </button>
            </span>
          </div>
        )}
        {mat && (
          <div className="pjf__eisenmeta">
            {field('name', T.eisenName, 'text', T.eisenNameHint)}
            {field('person', T.eisenPerson, 'text', T.eisenPersonHint)}
            {field('date', T.eisenDate, 'date', T.eisenDateHint)}
            <datalist id={`${base}-eisenwho`}>
              {names.map((n) => <option key={n} value={n} />)}
            </datalist>
          </div>
        )}
      </div>
    );
  };
  /** V144 (F-238 S6, F-232 P8): Freigabe wie im Steckbrief – je Unterschrift Tinte (oder Knopf „Unterschreiben“), Linie
   *  mit der Rolle und – in 8.3 – das Datum darunter. Meldung mit Rückgängig an der Formular-Meldung. */
  const releaseRow = (rowId: string, list: Fk.FormCol[], span: number) => {
    const byKey = new Map(list.map((c) => [c.key, c]));
    // V145: Namen wie im Bericht (reportSigns) – AP-Verantwortlich aus dem Arbeitspaket, Projektleitung aus der Rolle „lead“
    const known = Rp.reportSigns(ws, p, form, rowId);
    const owner = form.source === 'wp' ? Ps.personById(ws, String(Fk.cellValue(ws, p.id, form, rowId, 'assignee') ?? ''))?.name : known.find((g) => g.label.endsWith('AP-Verantwortlich'))?.name;
    const lead = known.find((g) => g.label.endsWith('Projektleitung'))?.name ?? Rp.leadName(ws, p);
    const all: { ink: 'inkOwner' | 'inkPl' | 'inkPo' | 'inkSm'; date?: string; label: string; name?: string }[] = [
      { ink: 'inkOwner', date: 'releaseOwner', label: T.signOwner, name: owner },
      { ink: 'inkPl', date: 'releasePl', label: T.signPl, name: lead },
    ];
    // Statusbericht (12): nur die Projektleitung unterschreibt (wie Abb. 15)
    // V217 (F-104): Sprint-Bericht (12.2) – Product Owner, Retrospektive (12.3) – Scrum Master
    const sprintSign = form.source === 'sprints' ? known[0] : undefined;
    const signs =
      form.source === 'sprints'
        ? sprintSign
          ? [{ ink: Sp.SPRINT_SIGN[form.id as keyof typeof Sp.SPRINT_SIGN].key, label: sprintSign.label, name: sprintSign.name }]
          : []
        : form.source === 'reports'
          ? all.filter((g) => g.ink === 'inkPl')
          : all;
    return (
      <tr className="paper__release">
        <th scope="row">{T.release}</th>
        <td colSpan={span} className="paper__sub">
          <div className="paper__signs">
            {signs.map((g) => {
              const ref = Fk.cellValue(ws, p.id, form, rowId, g.ink);
              const inkRef = typeof ref === 'string' && ref ? ref : undefined;
              const dc = g.date ? byKey.get(g.date) : undefined;
              const put = (v: string | null) => run({ op: 'ink', pid: p.id, form, row: rowId, key: g.ink, ref: v, at: Date.now() });
              return (
                <div key={g.ink} className={`paper__sign${inkRef ? ' has-ink' : ''}`}>
                  <InkSign
                    label={g.label}
                    inkRef={inkRef}
                    name={g.name}
                    save={put}
                    onRemove={() => (put(null), tell(T_INK.signRemoved, () => put(inkRef ?? null)))}
                    onDone={(t) => tell(t, inkRef ? undefined : () => put(null))}
                  />
                  {g.name && <span className="paper__signname">{g.name}</span>}
                  <span className="paper__signline">{g.label}</span>
                  {dc && <Cell ws={ws} p={p} form={form} rowId={rowId} col={dc} miss={miss.has(`${rowId}|${dc.key}`)} label={T.signDate(g.label)} onSet={setValue} />}
                </div>
              );
            })}
          </div>
        </td>
      </tr>
    );
  };
  /** Feldliste wie im Report: zweispaltige Tabelle Bezeichnung | Wert */
  /** V142 (Report Abb. 11): Arbeitspaketbeschreibung als Blatt mit vier Spalten – kurze Angaben paarweise, lange über die ganze
   *  Breite, Kopf dunkel mit dem Namen des Formulars, Projektname und -nummer aus dem Steckbrief. */
  const sheetKv = (rowId: string, list: Fk.FormCol[], layout: readonly (readonly string[])[]) => {
    const byKey = new Map(list.map((c) => [c.key, c]));
    const used = new Set(layout.flat());
    const rest = list.filter((c) => !used.has(c.key)).map((c) => [c.key]);
    const cell = (c: Fk.FormCol, span = false) => {
      const m = miss.has(`${rowId}|${c.key}`);
      return (
        <>
          <th scope="row" className={m ? 'is-miss' : undefined}>
            {c.label}
            {c.required && <span className="pjf__req" title={T.required} aria-label={T.required}>*</span>}
          </th>
          <td colSpan={span ? 3 : undefined} className={`pjf__cell is-${c.kind}${m ? ' is-miss' : ''}`}>
            <Cell ws={ws} p={p} form={form} rowId={rowId} col={c} miss={m} label={c.label} onSet={setValue} />
            {c.help && <span className="pjf__help">{c.help}</span>}
          </td>
        </>
      );
    };
    const wv = form.source === 'wp' ? wpView(ws, p, rowId) : undefined;
    const calc = (k: string, span = false) => {
      const [label, value, help] = (
        {
          '=project': [T.sheetProject, wv?.project ?? ''],
          '=projectNo': [T.sheetProjectNo, wv?.projectNo ?? ''],
          '=part': [T.wpPart, wv?.part ?? ''],
          '=lead': [T.wpLead, wv?.lead ?? ''],
          '=duration': [T.wpDuration, wv?.duration ?? '', T.wpFromGantt],
          '=preds': [T.wpPreds, (wv?.preds ?? []).join('\n'), T.wpFromNet],
          '=succs': [T.wpSuccs, (wv?.succs ?? []).join('\n'), T.wpFromNet],
          '=staff': [T.wpStaff, wv ? staffLines(wv).join('\n') : '', T.wpFromUse],
        } as Record<string, [string, string, string?]>
      )[k] ?? [k, ''];
      return (
        <>
          <th scope="row">{label}</th>
          <td colSpan={span ? 3 : undefined} className="pjf__static">
            <span className="pjf__lines">{value || '–'}</span>
            {help && <span className="pjf__help">{help}</span>}
          </td>
        </>
      );
    };
    return (
      <table className="paper__table pjf__kv pjf__sheet">
        <colgroup>
          <col className="pjf__sheetL" />
          <col />
          <col className="pjf__sheetL" />
          <col />
        </colgroup>
        <thead>
          <tr>
            {/* V146 (F-232 P10, Report S. 19): QR-Code oben links – führt zu diesem Arbeitspaket in E-Sources */}
            {form.source === 'wp' && appBase() ? (
              <>
                <td className="pjf__sheetqr" dangerouslySetInnerHTML={{ __html: qrSvg(projectLinkUrl(appBase(), { project: p.id, form: form.id, row: rowId }), 74, T.qrLabel) }} />
                <th colSpan={3} scope="col" className="pjf__sheethead">{Fk.shownName(form.name)}</th>
              </>
            ) : (
              <th colSpan={4} scope="col" className="pjf__sheethead">{Fk.shownName(form.name)}</th>
            )}
          </tr>
        </thead>
        <tbody>
          {[...layout, ...rest].map((keys) => {
            // V148: gerechnete Angaben (Projektname, Teilaufgabe, Projektleiter, Dauer, Vorgänger/Nachfolger, Personal) als Text
            const parts = keys.map((k) => (k.startsWith('=') ? k : byKey.get(k))).filter((c): c is Fk.FormCol | string => !!c);
            if (!parts.length) return null;
            if (form.source === 'wp' && keys.join('|') === 'releasePl|releaseOwner') return <Fragment key="release">{releaseRow(rowId, list, 3)}</Fragment>;
            const one = (c: Fk.FormCol | string, span: boolean) => (typeof c === 'string' ? <Fragment key={c}>{calc(c, span)}</Fragment> : <Fragment key={c.key}>{cell(c, span)}</Fragment>);
            return <tr key={keys.join('|')}>{parts.length === 1 ? one(parts[0], true) : parts.map((c) => one(c, false))}</tr>;
          })}
        </tbody>
      </table>
    );
  };
  const kv = (rowId: string, list: Fk.FormCol[]) => (
    <table className="paper__table pjf__kv">
      <colgroup>
        <col className="paper__colL" />
        <col />
      </colgroup>
      <tbody>
        {list.map((c) => (
          <tr key={c.key} className={miss.has(`${rowId}|${c.key}`) ? 'is-miss' : undefined}>
            <th scope="row">
              {c.label}
              {c.required && <span className="pjf__req" title={T.required} aria-label={T.required}>*</span>}
            </th>
            <td className={`pjf__cell is-${c.kind}${miss.has(`${rowId}|${c.key}`) ? ' is-miss' : ''}`}>
              <Cell ws={ws} p={p} form={form} rowId={rowId} col={c} miss={miss.has(`${rowId}|${c.key}`)} label={c.label} onSet={setValue} />
              {c.help && <span className="pjf__help">{c.help}</span>}
            </td>
          </tr>
        ))}
        {(form.source === 'wpReports' || form.source === 'reports' || (form.source === 'sprints' && form.id in Sp.SPRINT_SIGN)) && releaseRow(rowId, list, 1)}
      </tbody>
    </table>
  );

  // V159/V162: Blätter-Leiste – unter dem Blatt (Name darunter) und, Wunsch Enrico 15:53, auch darüber (Name darüber)
  const pagerNav = (top: boolean) => {
        const i = tpl.forms.findIndex((f) => f.id === form.id);
        const prev = i > 0 ? tpl.forms[i - 1] : undefined;
        const next = i >= 0 && i < tpl.forms.length - 1 ? tpl.forms[i + 1] : undefined;
        const go = (id: string) => {
          setFid(id);
          window.setTimeout(() => {
            sectionRef.current?.scrollIntoView({ block: 'start' });
            sectionRef.current?.querySelector<HTMLElement>('.pjf__chapter [role="slider"]')?.focus({ preventScroll: true });
          }, 0);
        };
        // V162 (Enrico 15:46): wie auf allen Webseiten – nur Pfeile (Anfang · zurück · Seitenzahl · weiter · Ende),
        // darunter allein der Name des offenen Formulars
        const n = tpl.forms.length;
        const first = n > 0 && i > 0 ? tpl.forms[0] : undefined;
        const last = n > 0 && i < n - 1 ? tpl.forms[n - 1] : undefined;
        const btn = (to: typeof prev, cls: string, label: string, d: string) => (
          <button type="button" className={`pjf__pgbtn ${cls}`} disabled={!to} aria-label={to ? `${label}: ${to.chapter} ${Fk.shownName(to.name)}` : label} title={to ? `${label}: ${to.chapter} ${Fk.shownName(to.name)}` : label} onClick={() => to && go(to.id)}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
          </button>
        );
        return (
          <nav className={`pjf__pager${top ? ' is-top' : ''}`} aria-label={top ? T.pagerTop : T.pager}>
            {top && <p className="pjf__pgname">{Fk.shownName(form.name)}</p>}
            <div className="pjf__pgrow">
              {btn(first, 'is-first', T.pageFirst, 'M8 3 3 8l5 5M13 3 8 8l5 5')}
              {btn(prev, 'is-prev', T.pagePrev, 'M10 3 5 8l5 5')}
              <span className="pjf__pgnum" aria-live="polite" title={T.pageOf(i + 1, n)}>
                <span className="sr-only">{T.pageNow} </span>
                {form.chapter}
              </span>
              {btn(next, 'is-next', T.pageNext, 'M6 3l5 5-5 5')}
              {btn(last, 'is-last', T.pageLast, 'M3 3l5 5-5 5M8 3l5 5-5 5')}
            </div>
            {!top && <p className="pjf__pgname">{Fk.shownName(form.name)}</p>}
          </nav>
        );
  };
  return (
    <section className="dc pjs pjf" aria-labelledby={`${base}-head`} ref={sectionRef}>
      <header className={`dc__top${topOvf.cls}`} ref={topRef}>
        {/* V137 (Enrico 13:00 „Der Kapitel Scroll Button verspringt immer … muss nach ganz links“): Kapitel-Rad vorn, damit es beim Drehen nicht wandert */}
        <span className="layouts__label pj__wheel pjf__chapter">
          <span aria-hidden="true">{T.chapter}</span>
          <ModeWheel
            label={T.chapter}
            value={form.id}
            onChange={setFid}
            wrap
            options={tpl.forms.map((f) => ({ id: f.id, name: `${f.chapter} ${Fk.shownName(f.name)}`, hint: [f.icb ? `ICB4 ${f.icb}` : '', f.stage ? `Stufe ${f.stage}` : ''].filter(Boolean).join(' · ') }))}
          />
        </span>
        <h4 id={`${base}-head`} className="dc__head">{T.head(p.name)}</h4>
        {templates.length > 1 && (
          <span className="layouts__label pj__wheel">
            <span aria-hidden="true">{T.template}</span>
            <ModeWheel
              label={T.template}
              value={tpl.id}
              onChange={(id) => (run({ op: 'template', pid: p.id, template: id, at: Date.now() }), tell(T.templateSet(templates.find((t) => t.id === id)?.name ?? '')))}
              options={templates.map((t) => ({ id: t.id, name: Fk.shownName(t.name), hint: T.templateHint }))}
            />
          </span>
        )}
        {/* F-253 Schritt 2 (V226): Gliederung der Vorlage – neben dem Vorlagen-Wechsel */}
        <button type="button" className="help__run pjf__outlinebtn" aria-expanded={outline} aria-controls={outline ? `${base}-outline` : undefined} title={OUTLINE_TEXT.buttonHint} onClick={(e) => (setOutline(!outline), setPanel(false), concealBar(e.currentTarget, `${base}-outline`, !outline))}>
          {OUTLINE_TEXT.button}
        </button>
        {Fk.canAddRow(form) && form.source !== 'uses' && form.source !== 'accept' && form.source !== 'wpReports' && (
          <button type="button" className="help__run pjf__addrow" title={T.addRowHint} onClick={() => add()}>
            <Icon name="plus" size={13} className="icon icon--inline" /> {T.addRow}
          </button>
        )}
        {form.layout !== 'figure' && <button type="button" className="help__run pjf__fieldsbtn" aria-expanded={panel} aria-controls={panel ? `${base}-fields` : undefined} title={T.fieldsHint} onClick={(e) => (setPanel(!panel), setOutline(false), concealBar(e.currentTarget, `${base}-fields`, !panel))}>
          {T.fields}
        </button>}
        {/* V250: ganzes Formular bzw. Kapiteltext in das Projekt der anderen Seite – anhängen oder ersetzen (Steckbrief: nur anhängen) */}
        {formCopy && bridge && (
          <span className="pjf__copyform" role="group" data-xfer aria-label={T_CP.formCopyLabel(bridge.target.name)}>
            <span aria-hidden="true" title={T_CP.formCopyLabel(bridge.target.name)}>{'⇄\uFE0E'} <span className="xfer__word">{T_CP.formCopy}:</span></span>
            <button type="button" className="help__run" title={`${T_CP.formCopyLabel(bridge.target.name)} – ${T_CP.formAppendHint}`} onClick={() => bridge.send({ kind: 'form', form: form.id, mode: 'append', from: p.id })}>
              {T_CP.formAppend}
            </button>
            {form.source !== 'charter' && (
              <button type="button" className="help__run" title={`${T_CP.formCopyLabel(bridge.target.name)} – ${T_CP.formReplaceHint}`} onClick={() => bridge.send({ kind: 'form', form: form.id, mode: 'replace', from: p.id })}>
                {T_CP.formReplace}
              </button>
            )}
          </span>
        )}
        <span className={`pjf__open${openCount ? ' is-open' : ''}`} title={T.openHint}>
          {openCount ? T.open(openCount) : T.allSet}
        </span>
        {dups.size > 0 && (
          <span className="pjf__open pjf__dup is-open" role="status" title={T.dupHint([...dups.keys()].join(', '))}>
            {T.dup(dups.size)}
          </span>
        )}
        <button type="button" className="help__run pjf__report" title={T.reportHint} onClick={openReport}>
          <Icon name="export" size={13} className="icon icon--inline" /> {T.report}
        </button>
        {!inPad && <WorkPadButton tab="forms" project={p.id} />}
        {topOvf.knob}
        <button type="button" className="help__run pjf__tour" title={T.tourHint} aria-label={T.tourHint} onClick={() => requestTour('forms')}>
          <Icon name="tour" size={13} className="icon icon--inline" /> {T.tour}
        </button>
      </header>
      <MoreLine store="forms" className="help__text dc__why">
        {form.chapter} {Fk.shownName(form.name)}
        {/* V249 (Enrico 21:31 „Sie stehen nicht auf gleicher Höhe“): Hinweise zu einem Blatt stehen in dieser einen Zeile (mit „mehr“),
            nicht als eigener Absatz über dem Blatt – so beginnen alle Blätter an derselben Stelle, auch nebeneinander */}
        {form.icb ? ` · ICB4 ${form.icb}` : ''} – {isCover ? `${COVER_SHEET_TEXT.note} ` : isCharter ? `${T.sheetCharter} ` : ''}{PSP_TEXT.viewHint.forms}. <span className="pjf__keys">{T.keysHint}</span>
      </MoreLine>
      {back && back.form === form.id && (
        <p className="pjf__back">
          <button
            type="button"
            className="note__undo"
            title={ABBREV_TEXT.backHint}
            onClick={() => {
              const b = back;
              setBack(null);
              b.go();
            }}
          >
            {back.label}
          </button>
        </p>
      )}
      {msg && (
        <p className="sheet__msg dc__msg" role="status">
          {msg.text}
          {msg.undo && <button type="button" className="note__undo" onClick={() => (msg.undo!(), setMsg(null), say(T.undone))}>{T.undo}</button>}
        </p>
      )}
      {panel && <FieldsPanel id={`${base}-fields`} ws={ws} p={p} form={form} run={run} tell={tell} onClose={() => setPanel(false)} />}
      {outline && <OutlinePanel id={`${base}-outline`} ws={ws} p={p} run={run} tell={tell} onClose={() => (setOutline(false), window.setTimeout(() => { const b = sectionRef.current?.querySelector<HTMLElement>('.pjf__outlinebtn'); (b && b.offsetParent ? b : sectionRef.current?.querySelector<HTMLElement>(`.dc__top [aria-label^="${OVERFLOW_TEXT.viewHead}"]`) ?? b)?.focus(); }, 0))} />}
      {form.source === 'uses' && (
        <form className="dc__new" aria-label={T.addRowHint} onSubmit={(e) => (e.preventDefault(), useTask && usePerson && add({ task: useTask, person: usePerson }))}>
          <label>
            <span className="fbq__label">{T.usesTask}</span>
            <select value={useTask} onChange={(e) => setUseTask(e.target.value)}>
              <option value="">{T.none}</option>
              {tasks.map((t, i) => (
                <option key={t.id} value={t.id}>{String(Fk.cellValue(ws, p.id, Fk.GPM_D.forms.find((f) => f.id === 'tasks')!, t.id, 'code') ?? '')} {String(Fk.cellValue(ws, p.id, Fk.GPM_D.forms.find((f) => f.id === 'tasks')!, t.id, 'title') ?? i + 1)}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="fbq__label">{T.usesPerson}</span>
            <select value={usePerson} onChange={(e) => setUsePerson(e.target.value)}>
              <option value="">{T.none}</option>
              {persons.map((x) => (
                <option key={x.id} value={x.id}>{x.name}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="fbq__save" disabled={!useTask || !usePerson}>{T.usesAdd}</button>
        </form>
      )}
      {form.source === 'wpReports' && (
        <form className="dc__new" aria-label={T.wpReportAdd} onSubmit={(e) => (e.preventDefault(), add(acceptTask ? { task: acceptTask } : undefined))}>
          <label>
            <span className="fbq__label">{T.wpReportAt}</span>
            <select value={acceptTask} onChange={(e) => setAcceptTask(e.target.value)}>
              <option value="">{T.none}</option>
              {tasks.map((t, i) => (
                <option key={t.id} value={t.id}>{String(Fk.cellValue(ws, p.id, taskForm, t.id, 'code') ?? '')} {String(Fk.cellValue(ws, p.id, taskForm, t.id, 'title') ?? i + 1)}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="fbq__save" disabled={!tasks.length}>{T.wpReportAdd}</button>
        </form>
      )}
      {form.source === 'accept' && (
        <form className="dc__new" aria-label={T.addRowHint} onSubmit={(e) => (e.preventDefault(), add(acceptTask ? { task: acceptTask } : undefined))}>
          <label>
            <span className="fbq__label">{T.acceptAt}</span>
            <select value={acceptTask} onChange={(e) => setAcceptTask(e.target.value)}>
              <option value="">{T.none}</option>
              {targets.map((t, i) => (
                <option key={t.id} value={t.id}>{String(Fk.cellValue(ws, p.id, taskForm, t.id, 'code') ?? '')} {String(Fk.cellValue(ws, p.id, taskForm, t.id, 'title') ?? i + 1)}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="fbq__save" disabled={!targets.length}>{T.acceptAdd}</button>
        </form>
      )}
      <div className={inPad ? undefined : 'paper__side'}>
      {!inPad && <ContentsRail ws={ws} p={p} current={form.id} onOpen={(x) => (x.kind === 'form' ? setFid(x.id) : onToc?.(x))} />}
      <div className="paper__main">
      {pagerNav(true)}
      {isCover ? (
        <>
          <CoverSheet p={p} dispatch={dispatch} say={say} />
        </>
      ) : isCharter ? (
        <>
          <ProjectSheet ws={ws} p={p} dispatch={dispatch} say={say} />
        </>
      ) : (
      <div className="paper__wrap">
        <div className="paper__bar">
          <PaperSizeWheel size={size} setSize={setSize} />
          <span className="lc__muted paper__hint" title={wide ? T.sheetWide : T.sheetHint}>{wide ? T.sheetWide : T.sheetHint}</span>
        </div>
        <article className={`paper paper--form${wide ? ' is-wide' : ''}`} style={paperZoom(size, p)} aria-label={T.sheetTitle(`${form.chapter} ${Fk.shownName(form.name)}`, p.name)}>
          <header className="paper__head">
            <span className="paper__chapter">{Fk.shownName(form.name)}{form.icb ? ` [${form.icb}]` : ''}</span>
            <span className="paper__project"><PaperLogo p={p} dispatch={dispatch} say={say} />{p.name}</span>
          </header>
          <h2 className="paper__h">{form.chapter} {Fk.shownName(form.name)}</h2>
          {/* F-253 (V226): Untertitel im Wortlaut des Leitfadens */}
          {form.sub && <p className="paper__sub">{Fk.shownName(form.sub)}</p>}
          {/* F-253 Schritt 3 (V227): Gedankenstütze über einem Textkapitel – nur am Bildschirm, nicht im Bericht */}
          {form.guide?.length ? (
            <aside className="pjf__guide" aria-label={OUTLINE_TEXT.guide} title={OUTLINE_TEXT.guideHint}>
              <b className="pjf__guide-h">{OUTLINE_TEXT.guide}</b>
              <ul>
                {form.guide.map((g) => (
                  <li key={g}>{Fk.shownName(g)}</li>
                ))}
              </ul>
            </aside>
          ) : null}
          {form.suggest?.length ? <SuggestBlock p={p} form={form} dispatch={dispatch} /> : null}
          {form.note?.pos === 'above' && <NoteBlock p={p} form={form} dispatch={dispatch} />}
      {form.layout === 'chart' && curve && (
        <figure className="pjf__figure">
          {curve.months.length ? (
            <>
              <div className="pjf__svg" dangerouslySetInnerHTML={{ __html: Rp.curveSvg(curve, Rp.printColorsOf(p), 720, 260) }} />
              <figcaption className="help__text">
                {T.chartSum(eur(curve.total), curve.hours.toLocaleString(uiLocale()), curve.unplanned)}
                {curve.actual > 0 && ` · ${T.chartActual(eur(curve.actual))}`}
              </figcaption>
            </>
          ) : (
            <p className="lc__muted">{T.chartNone}</p>
          )}
        </figure>
      )}
      {evc && (
        <figure className="pjf__figure">
          {evc.bac > 0 && evc.pv.length > 1 ? (
            <>
              <div className="pjf__svg" dangerouslySetInnerHTML={{ __html: Rp.evSvg(evc, { ...Rp.printColorsOf(p), bar: 'var(--muted)' }, 720, 300) }} />
              <figcaption className="help__text">{T.evSum(evc.points.length - 1, evc.points.filter((x) => x.est).length)}</figcaption>
            </>
          ) : (
            <p className="lc__muted">{T.evNone}</p>
          )}
        </figure>
      )}
      {mta && (
        <figure className="pjf__figure">
          {mta.rows.some((r) => r.series.some(Boolean)) ? (
            <>
              <div className="pjf__svg" dangerouslySetInnerHTML={{ __html: Rp.mtaSvg(mta, Rp.mtaNames(ws, p.id), Rp.printColorsOf(p)) }} />
              <figcaption className="help__text">{T.mtaSum(mta.points.length, !!p.baseline)}</figcaption>
            </>
          ) : (
            <p className="lc__muted">{T.mtaNone}</p>
          )}
        </figure>
      )}
      {form.layout === 'portfolio' && (
        <figure className="pjf__figure">
          {/* V141 (Enrico 15:03): Rad „Einträge“ Gekürzt · Alle wie in der Eisenhower-Matrix (gemeinsam gemerkt) */}
          <span className="layouts__label pj__wheel pjf__figwho">
            <span aria-hidden="true">{T.figAll}</span>
            <ModeWheel label={T.figAll} value={eisenAll ? 'all' : 'short'} onChange={(v) => setEisenMode(v as 'short' | 'all')} options={[{ id: 'short', name: T.figAllShort, hint: T.figAllShortHint }, { id: 'all', name: T.figAllAll, hint: T.figAllAllHint }]} />
          </span>
          <div className="pjf__svg is-portfolio" dangerouslySetInnerHTML={{ __html: form.filter === 'sh' ? shPortfolioSvg(p, dots, undefined, eisenAll) : envPortfolioSvg(p, dots, undefined, eisenAll) }} />
          <figcaption className="help__text">
            {T.portfolioHint[form.filter ?? 'env']}
            {dotsOpen > 0 && <> {T.portfolioOpen(dotsOpen)}</>}
          </figcaption>
        </figure>
      )}
      {form.figure && form.layout !== 'record' && figureBlock()}
      {/* V187 (Z15–Z17): Auswertung Plan gegen Ist oben in Formular 14 „Lessons Learned“ */}
      {form.source === 'lessons' && <DevTable ws={ws} pid={p.id} dispatch={dispatch} />}
      {/* V250: Mehrfachauswahl – Leiste direkt über der Tabelle (Meldung am Ort) */}
      {bridge && picked.length > 0 && (
        <div className="pjf__picked" role="group" aria-label={T_CP.pickCount(picked.length)}>
          <span>{T_CP.pickCount(picked.length)}</span>
          <button type="button" className="help__run" onClick={() => sendRows()}>
            {'⇄\uFE0E'} {T_CP.pickCopy(picked.length, bridge.target.name)}
          </button>
          <button type="button" className="help__run" onClick={() => setPicked([])}>
            {T_CP.pickClear}
          </button>
        </div>
      )}
      <div ref={body} className="pjf__body">
        {form.layout === 'figure' ? null : form.layout === 'record' ? (
          !recRow ? (
            <p className="lc__muted">
              {T.recordNone[form.source] ?? T.empty}
              {/* V159: im Beispiel fehlen Daten, die erst nach der Anlage ins Beispiel kamen – hier gleich auffrischen */}
              {sampleHere && (
                <>
                  {' '}{T_SR.emptyHint}{' '}
                  <button type="button" className="help__run" title={T_SR.hint(sampleHere.name)} onClick={refreshHere}>
                    <Icon name="restore" size={13} className="icon icon--inline" /> {T_SR.button}
                  </button>
                </>
              )}
            </p>
          ) : (
            <>
              <div className="pjf__recbar">
                <button type="button" className="remind__x" aria-label={T.recordPrev} title={T.recordPrev} disabled={recAt <= 0} onClick={() => setRec(rows[recAt - 1].id)}>
                  <Icon name="chevronUp" size={12} />
                </button>
                <label>
                  <span className="sr-only">{T.recordPick(T.recordWhat[form.source] ?? '')}</span>
                  <select value={recRow.id} onChange={(e) => setRec(e.target.value)} aria-label={T.recordPick(T.recordWhat[form.source] ?? '')}>
                    {rows.map((r, i) => (
                      <option key={r.id} value={r.id}>
                        {form.source === 'reports'
                          ? `${Rp.displayValue(ws, p, { key: 'date', label: '', kind: 'date' }, Fk.cellValue(ws, p.id, form, r.id, 'date'))}`
                          : form.source === 'wpReports'
                          ? `${String(Fk.cellValue(ws, p.id, form, r.id, 'task') ?? '')} – ${Rp.displayValue(ws, p, { key: 'date', label: '', kind: 'date' }, Fk.cellValue(ws, p.id, form, r.id, 'date'))}`
                          : form.source === 'sprints'
                          ? `${String(Fk.cellValue(ws, p.id, form, r.id, 'name') ?? '')}${Fk.cellValue(ws, p.id, form, r.id, 'state') === 'active' ? T.runningTag : ''}`
                          : form.source === 'teamRoles'
                          ? `${Ps.personById(ws, String(Fk.cellValue(ws, p.id, form, r.id, 'person') ?? ''))?.name ?? `${i + 1}`}`
                          : `${'  '.repeat(r.depth ?? 0)}${String(Fk.cellValue(ws, p.id, form, r.id, 'code') ?? '')} ${rowLabel(r.id, i)}`}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="button" className="remind__x" aria-label={T.recordNext} title={T.recordNext} disabled={recAt >= rows.length - 1} onClick={() => setRec(rows[recAt + 1].id)}>
                  <Icon name="chevronDown" size={12} />
                </button>
                <span className="lc__muted">{T.recordOf(recAt + 1, rows.length)}</span>
{form.source !== 'sprints' && (
                <button type="button" className="remind__x" aria-label={`${T.remove}: ${rowLabel(recRow.id, recAt)}`} title={T.remove} onClick={() => remove(recRow.id, recAt)}>
                  <Icon name="trash" size={12} />
                </button>
                )}
              </div>
              {form.source === 'reports' && <p className="help__text">{T.reportFrozen}</p>}
              {form.figure && figureBlock()}
              <div className="pjf__fields is-kv" data-row={recRow.id} key={recRow.id}>
                {form.source === 'wp' ? sheetKv(recRow.id, cols, WP_SHEET) : kv(recRow.id, cols)}
              </div>
            </>
          )
        ) : form.layout === 'fields' ? (
          <div className="pjf__fields is-kv" data-row={rows[0]?.id}>
            {kv(rows[0]?.id ?? p.id, cols)}
          </div>
        ) : !rows.length ? (
          form.layout === 'chart' ? null : <p className="lc__muted">{form.source === 'persons' ? T.personsNone : form.source === 'conflicts' && (p.goals?.length ?? 0) < 2 ? T.conflictsNone : T.empty}</p>
        ) : (
          <div className="pjs__left">
            {form.layout === 'chart' && <p className="fbq__label pjf__tabhead">{form.source === 'mta' ? T.mtaTable : T.chartTable}</p>}
            {(() => {
              /* V159 (Zellen lesbar auch in schmalen Fenstern): jede Spalte hat eine Mindestbreite nach ihrem Gewicht –
                 reicht das Blatt nicht, rollt die Tabelle seitlich, statt Zahlen und Codes abzuschneiden */
              // V269: Zahl als Wort (Skala) – Breite nach dem längsten einzelnen Wort (umbrechen nur zwischen Wörtern), sonst „hoc-h“
              const shown = (c: Fk.FormCol, v: Fk.CellValue) => (c.scale ? [...c.scale.words, T.none].flatMap((x) => x.split(' ')).reduce((a, x) => (x.length > a.length ? x : a), '') : v);
              // Gewicht so, dass fitPx ≈ Wortbreite (ca. 5,4 px je Zeichen in der Blattschrift) + Auswahlpfeil ergibt – nicht die 8 px je Ziffer der Zahlenregel
              const scaleW = (c: Fk.FormCol) => (((String(shown(c, undefined)).length * 5.4 + 26 - 40) / 7) * 0.19 + 0.5);
              // Zahlen mit Zahlen darunter: Breite nach dem längsten Betrag (die Vorsilbe „nach:“ darf darüber umbrechen)
              const fitVals = (c: Fk.FormCol) => rows.flatMap((r) => {
                const own = Fk.cellValue(ws, p.id, form, r.id, c.key);
                if (!isFitCol(c)) return [own]; // Textspalten: nur der eigene Wert bestimmt das Gewicht
                const more = (c.join ?? []).map((j) => { const v = Fk.cellValue(ws, p.id, form, r.id, j.key); return typeof v === 'number' ? `${fmtNum(v, j.kind)}${j.kind === 'money' ? ' €' : ''}` : v; });
                return [typeof own === 'number' && c.join?.length ? `${fmtNum(own, c.kind)}${c.kind === 'money' ? ' €' : ''}` : own, ...more];
              });
              // Ja/Nein als Wort („abgenommen“): längstes Wort (auch der Felder darunter) + Kästchen
              const wordW = (c: Fk.FormCol) => {
                // Zeichen: Wort + 3 für das Kästchen; Vorsilben stehen in schmalen Zellen in eigener Zeile
                const longest = Math.max(...[c, ...(c.join ?? [])].flatMap((x) => [...(x.words ?? []).map((y) => y.length + 3), (x.lead ?? '').length, 'prefix' in x ? String(x.prefix ?? '').length : 0]));
                return ((longest * 5.4 + 14 - 40) / 7) * 0.19 + 0.5;
              };
              const w = cols.map((c) => (c.scale ? scaleW(c) : c.words ? wordW(c) : fitWeight(c, fitVals(c))));
              const fitPx = (x: number) => Math.round(Math.max(48, ((x - 0.5) / 0.19) * 7 + 40)); // V269: 7 statt 8 px je Zeichen (Ziffern ≈ 5,7 px) – breite Report-Tabellen passen aufs Blatt
              const restSum = w.reduce((a, x, i) => a + (isFitCol(cols[i]) ? 0 : x), 0) || 1;
              // V164 (V159 offen: Text neben vielen Betragsspalten brach fast buchstabenweise um): Textspalten mindestens
              // nach Gewicht, wenn es nur wenige Textspalten gibt (≤ 3: Text 72 px, Name ~100 px, lange Texte 135 px) –
              // bei vielen Textspalten (z. B. Chancen und Risiken) bleibt es bei 48 px, damit sie wie bisher aufs Blatt passt
              const nText = cols.filter((c) => !isFitCol(c)).length;
              const textPx = (x: number) => (nText <= 3 && cols.length <= 7 ? Math.round(Math.max(72, Math.min(120, 45 * x))) : 48); // V269: lange Texte höchstens 120 px Mindestbreite (vorher 135) – Report-Tabellen passen ins Hochformat
              // Feste Spalten (Zahlen, Code, Aktionen 26 px) zuerst; Textspalten teilen sich den Rest nach Gewicht
              // (`calc`), jede mindestens `textPx` – vorher waren es Prozent der ganzen Tabelle, die Text auf ~50 px drückten
              const fixedPx = w.reduce((a, x, i) => a + (isFitCol(cols[i]) ? fitPx(x) : 0), 0) + 26;
              const minPx = Math.round(fixedPx + w.reduce((a, x, i) => a + (isFitCol(cols[i]) ? 0 : textPx(x)), 0) + 8);
              const textW = (x: number) => `max(${textPx(x)}px, calc((100% - ${fixedPx}px) * ${(x / restSum).toFixed(4)}))`;
              return (
            <table className="pc__table pjf__table is-fixed" aria-labelledby={`${base}-head`} style={{ minWidth: `${minPx}px` }}>
              {cmpThere > 0 && cmp && <caption className="lc__muted pj2__only">{T_CP.cmpRowsThere(cmpThere, cmp.other)}</caption>}
              {/* V134 (Enrico 11:25 „muss in der Breite zur Seite passen … bei allen anderen auch“): feste Aufteilung nach Spaltenart, Summe = Blattbreite */}
              <colgroup>
                {/* V158: Zahlen- und Code-Spalten mindestens so breit wie ihr längster Wert – man kann immer alles lesen */}
                {/* V159: Code-/Zahlspalten fest in px (so breit wie ihr längster Wert), die übrigen teilen sich den Rest */}
                {cols.map((c, i) => <col key={c.key} style={{ width: isFitCol(c) ? `${fitPx(w[i])}px` : textW(w[i]) }} />)}
                <col className="pjf__actcol" />
              </colgroup>
              <thead>
                <tr>
                  {cols.map((c) => (
                    <th key={c.key} scope="col" title={c.help}>
                      {/* V158: nach „/“ darf umbrechen (sonst „INTERN/E | XTERN“) */}
                      {c.label.replace(/\//g, '/\u200b')}
                      {(c.required || (form.fold && c.join?.some((x) => x.required))) && <span className="pjf__req" aria-label={T.required}>*</span>}
                    </th>
                  ))}
                  <th scope="col"><span className="sr-only">{T.rowMenu('')}</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const lbl = rowLabel(r.id, i);
                  const band = bands.has(r.id);
                  return (
                    <tr key={r.id} data-row={r.id} className={band ? 'pjf__band' : undefined} onKeyDown={(e) => rowKey(e, r.id)} {...cmpRow(r.id, (f) => cols.find((c) => c.key === f)?.label ?? f)}>
                      {band ? (
                        <td className="pjf__cell pjf__bandCell" colSpan={cols.length}>
                          <span className="pjf__bandIn">
                            {bandCols.map((c) => (
                              <span key={c.key} className={`pjf__bandPart is-${c.key === 'code' ? 'code' : 'text'}${miss.has(`${r.id}|${c.key}`) ? ' is-miss' : ''}`}>
                                <Cell ws={ws} p={p} form={form} rowId={r.id} col={c} miss={miss.has(`${r.id}|${c.key}`)} label={`${c.label} – ${lbl}`} onSet={setValue} />
                              </span>
                            ))}
                          </span>
                        </td>
                      ) : cols.map((c, j) => (
                        <td key={c.key} className={`pjf__cell is-${c.kind}${miss.has(`${r.id}|${c.key}`) ? ' is-miss' : ''}${c.key === 'code' && dupRows.has(r.id) ? ' is-dup' : ''}`} title={c.key === 'code' && dupRows.has(r.id) ? T.dupCell(String(Fk.cellValue(ws, p.id, form, r.id, 'code') ?? '')) : undefined} style={j === cols.indexOf(labelCol!) && r.depth ? { paddingLeft: `${8 + r.depth * 14}px` } : undefined}>
                          {/* V269 (Doc V225 R8/R9): Vorsilbe vor dem Hauptfeld („präventiv:“), weitere Felder in derselben Zelle
                              („Ziel:“ unter dem Tätigkeitsschwerpunkt, Name unter dem Code) – jedes bleibt am Blatt bearbeitbar */}
                          {c.lead ? (
                            <span className="pjf__join">
                              <span className="pjf__joinLbl" aria-hidden="true">{c.lead}</span>
                              <Cell ws={ws} p={p} form={form} rowId={r.id} col={c} miss={miss.has(`${r.id}|${c.key}`)} label={`${c.label} – ${lbl}`} onSet={setValue} />
                            </span>
                          ) : (
                            <Cell ws={ws} p={p} form={form} rowId={r.id} col={c} miss={miss.has(`${r.id}|${c.key}`)} label={`${c.label} – ${lbl}`} onSet={setValue} />
                          )}
                          {c.join?.map((jc) => (
                            <span key={jc.key} className="pjf__join">
                              {jc.prefix && <span className="pjf__joinLbl" aria-hidden="true">{jc.prefix}</span>}
                              <Cell ws={ws} p={p} form={form} rowId={r.id} col={jc} miss={miss.has(`${r.id}|${jc.key}`)} label={`${jc.label} – ${lbl}`} onSet={setValue} />
                            </span>
                          ))}
                        </td>
                      ))}
                      <td className="pjf__acts">
                        {rowCopy && bridge && (
                          <>
                            <input type="checkbox" className="pjf__pick" checked={picked.includes(r.id)} aria-label={`${T_CP.rowPick}: ${lbl}`} title={T_CP.rowPick} onChange={(e) => setPicked((x) => (e.target.checked ? [...x, r.id] : x.filter((y) => y !== r.id)))} />
                            <button type="button" className="remind__x pjf__copyrow" draggable aria-label={`${T_CP.rowCopy(bridge.target.name)}: ${lbl}`} title={`${T_CP.rowCopy(bridge.target.name)}${NOTE_SOURCES.includes(form.source) ? `\n${T_CP.moveKey}` : ''}`} onClick={() => sendRows(r.id)} onDragStart={(e) => startCopyDrag(e, { kind: 'rows', form: form.id, ids: rowsFor(r.id), from: p.id })}>
                              {'⇄\uFE0E'}
                            </button>
                          </>
                        )}
                        {Fk.canMoveRow(form) && (
                          <>
                            <button type="button" className="remind__x" aria-label={`${T.up}: ${lbl}`} title={T.up} disabled={i === 0} onClick={() => move(r.id, -1)}>
                              <Icon name="chevronUp" size={12} />
                            </button>
                            <button type="button" className="remind__x" aria-label={`${T.down}: ${lbl}`} title={T.down} disabled={i === rows.length - 1} onClick={() => move(r.id, 1)}>
                              <Icon name="chevronDown" size={12} />
                            </button>
                          </>
                        )}
                        {Fk.canRemoveRow(form) && (
                          <button type="button" className="remind__x" aria-label={`${T.remove}: ${lbl}`} title={T.remove} onClick={() => remove(r.id, i)}>
                            <Icon name="trash" size={12} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              {form.source !== 'ev' && (() => {
                // V269 (Doc V225 R9): Summenzeile nach `FormDef.sum` wie im Bericht (z. B. RW vor/nach Maßnahme)
                const sr = Fk.sumRow(ws, p.id, form, cols, rows, uiLocale(), FORM_WORDS.tr('Summe'));
                return sr ? (
                  <tfoot>
                    <tr className="pjf__sum">
                      {cols.map((c) => (
                        <td key={c.key} className={`pjf__cell is-${c.kind}`}>
                          <span className="pjf__ro pjf__ro--sum">{sr[c.key] ?? ''}</span>
                        </td>
                      ))}
                      <td />
                    </tr>
                  </tfoot>
                ) : null;
              })()}
              {form.source === 'ev' && rows.length > 0 && (() => {
                // V115: Summenzeile wie im Bericht – Kennzahlen für das ganze Projekt zum Stichtag
                const day = Fk.evDay();
                const t = earnedValue(ws, p.id, day).total;
                const money = (v: number) => `${Fk.fmtNumber(Math.round(v), 'money', undefined, uiLocale())} €`;
                const sum: Record<string, string> = { code: '', title: `Projekt (Stichtag ${dmy(day)})`, bac: money(t.bac), pv: money(t.pv), ev: money(t.ev), ac: money(t.ac), sv: money(t.sv), cv: money(t.cv), spi: t.spi !== undefined ? Fk.fmtNumber(t.spi, 'number', 2) : T.none, cpi: t.cpi !== undefined ? Fk.fmtNumber(t.cpi, 'number', 2) : T.none, eac: money(t.eac) };
                return (
                  <tfoot>
                    <tr className="pjf__sum">
                      {cols.map((c) => (
                        <td key={c.key} className={`pjf__cell is-${c.kind}`}>
                          <span className="pjf__ro">{sum[c.key] ?? ''}</span>
                        </td>
                      ))}
                      <td />
                    </tr>
                  </tfoot>
                );
              })()}
            </table>
              );
            })()}
          </div>
        )}
        {form.source === 'abbrevs' && (
          <AbbrevDerived
            ws={ws}
            p={p}
            code={abkCode}
            msg={abkMsg && (
              <p className="sheet__msg dc__msg pjf__abkd-msg" role="status">
                {abkMsg.text}
                {abkMsg.undo && <button type="button" className="note__undo" onClick={() => (abkMsg.undo!(), setAbkMsg(null), say(T.undone))}>{T.undo}</button>}
              </p>
            )}
            onAdapt={(code, meaning) => {
              const at = Date.now();
              const id = newId();
              run({ op: 'add', pid: p.id, form, id, at, by, init: { code, meaning } });
              setAbkCode('');
              tellAbk(ABBREV_TEXT.adapted(code), () => {
                run({ op: 'remove', pid: p.id, form, row: id, at: Date.now() });
                // Fokus zurück auf die Zeile in der Liste (sie steht nach dem Rückgängig wieder dort), nicht ins Leere
                window.setTimeout(() => body.current?.querySelector<HTMLElement>(`[data-abk="${CSS.escape(code)}"]`)?.focus(), 60);
              });
              // Fokus gleich in die Bedeutung (zweites Feld der Zeile) – dort passt man an
              window.setTimeout(() => {
                const fields = body.current?.querySelectorAll<HTMLElement>(`[data-row="${CSS.escape(id)}"] input:not([type=checkbox]), [data-row="${CSS.escape(id)}"] textarea`);
                (fields?.[1] ?? fields?.[0])?.focus();
              }, 60);
            }}
          />
        )}
      </div>
          {form.note?.pos === 'below' && <NoteBlock p={p} form={form} dispatch={dispatch} />}
          {form.sign && <SignBlock p={p} form={form} dispatch={dispatch} />}
          <p className="paper__caption">{T.sheetCaption(Fk.shownName(form.name))}</p>
        </article>
      </div>
      )}
      {/* V159 (Enrico 14:39 „am Ende des Dokuments … vor und zurück … einfach blättern“): wie auf Webseiten am Blattende */}
      {pagerNav(false)}
      </div>
      </div>
    </section>
  );
}

/**
 * V179 (Browser-Prüfung F-243): unter den eigenen Zeilen von 17.1 die Kürzel, die der Bericht von selbst aufnimmt
 * (Grundliste A10, Erklärungen im Text) – wie im Report „AP – Arbeitspaket“, blass als „gerechnet“. „?“ an einem solchen
 * Kürzel springt hierher (Fokus auf der Zeile); kommt es im Bericht nicht vor, steht es oben mit Vermerk. „Anpassen“
 * übernimmt die Zeile als eigene (eigene gewinnen, A9).
 */
function AbbrevDerived({ ws, p, code, msg, onAdapt }: { ws: Workspace; p: Project; code: string; msg?: ReactNode; onAdapt: (code: string, meaning: string) => void }) {
  const rows = useMemo(() => Rp.reportGlossRows(ws, p.id, todayDay()).filter((r) => !r.own), [p]); // eslint-disable-line react-hooks/exhaustive-deps
  const own = new Set(ownAbbrevs(p).map((a) => a.code));
  const meaning = code && !own.has(code) && !rows.some((r) => r.code === code) ? abbrevMap(p).get(code) : undefined;
  const list = [...(meaning ? [{ code, meaning, missing: true }] : []), ...rows.map((r) => ({ ...r, missing: false }))];
  const head = 'pjf-abkd-head';
  return (
    <section className="pjf__abkd" aria-labelledby={head} data-noabk="">
      {msg}
      <p className="fbq__label pjf__tabhead" id={head}>{ABBREV_TEXT.derived}</p>
      <p className="paper__calc">{ABBREV_TEXT.derivedHint}</p>
      {list.length ? (
        <ul className="abklist pjf__abkd-list">
          {list.map((r) => (
            <li key={r.code} data-abk={r.code} tabIndex={-1} className={r.code === code ? 'is-hl' : undefined} aria-label={ABBREV_TEXT.sayFound(r.code, r.meaning)}>
              <span className="abklist__k">{r.code}</span> – <span className="abklist__v">{r.meaning}</span>
              {r.missing && <span className="paper__calc"> · {ABBREV_TEXT.notInReport}</span>}
              <button type="button" className="help__run pjf__abkd-adapt" aria-label={ABBREV_TEXT.adaptLabel(r.code)} title={ABBREV_TEXT.adaptLabel(r.code)} onClick={() => onAdapt(r.code, r.meaning)}>
                {ABBREV_TEXT.adapt}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="lc__muted">{ABBREV_TEXT.derivedNone}</p>
      )}
    </section>
  );
}

/** V137: Felder je Kasten im Blatt (Kurzfassung des Formulars dahinter). */
const FIG_FIELDS: Record<string, string[]> = {
  charter: ['name', 'no', 'goal'],
  goals: ['code', 'text', 'measure', 'level', 'owner'],
  nongoals: ['code', 'text', 'consequence'],
  tasks: ['title', 'assignee', 'phase', 'hours', 'cost'],
  // V138: im Balkenplan zusätzlich die Termine
  ganttTasks: ['title', 'duration', 'notBefore', 'due', 'assignee', 'phase'],
  roles: ['name', 'person', 'parent', 'kind', 'link', 'org'],
  // V138: Phasenplan, Balkenplan, Eisenhower (Nachrichtenquadrat und Belbin öffnen genau das angeklickte Feld)
  phases: ['name', 'start', 'end', 'focus', 'share'],
  milestones: ['code', 'title', 'due', 'phase'],
  eisenhower: ['code', 'title', 'important', 'urgent', 'quadrant'],
};
/** V138: Formulare, deren Zeilen im Blatt nicht gelöscht werden (Eisenhower = Sicht auf die Arbeitspakete; Einzelfelder) */
const FIG_NO_REMOVE = new Set(['messages', 'teamRoles']);

/**
 * V137 (Enrico 12:59): Bearbeiten in der Grafik – Felder des Kastens am Ort (unter dem Kasten), dazu „Unterpunkt anlegen“
 * und Löschen mit Rückgängig. Esc schließt und gibt den Fokus an den Kasten zurück (NF-03), Meldungen im Fenster (F-214).
 */
function FigEditor({ edit, fig, ws, p, tpl, run, tell, say, by, onOpen, onClose }: { edit: { key: string; x: number; y: number; base?: string }; fig?: string; ws: Workspace; p: Project; tpl: ReturnType<typeof Fk.templateOf>; run: (o: Fk.FormOp) => void; tell: (t: string, undo?: () => void) => void; say: (t: string) => void; by?: string; onOpen: (key: string) => void; onClose: (back: boolean) => void }) {
  // „Formular:Zeile“ oder (V138) „Formular:Zeile:Feld“ – dann nur dieses eine Feld (Nachrichtenquadrat, Belbin)
  const [fid, row, field] = edit.key.split(':');
  const form = tpl.forms.find((f) => f.id === fid) ?? Fk.GPM_D.forms.find((f) => f.id === fid);
  const box = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState('');
  useEffect(() => {
    window.setTimeout(() => {
      const el = box.current?.querySelector<HTMLElement>('input:not([type=checkbox]), textarea, select');
      el?.focus();
      // V140: Vorgabetext eines neuen Eintrags („Neuer Eintrag“ …) markieren – Tippen ersetzt ihn
      if (el instanceof HTMLInputElement && /^Neue[rs]? /.test(el.value)) el.select();
    }, 0);
  }, []);
  if (!form) return null;
  const keys = field ? [field] : ((fig === 'gantt' && fid === 'tasks' ? FIG_FIELDS.ganttTasks : FIG_FIELDS[fid]) ?? []);
  // V138: auch Felder, die das Formular nicht als Spalte zeigt (z. B. Dauer im Balkenplan)
  const all = Fk.columnsOf(p, { ...form, columns: [...form.columns, ...keys.filter((k) => !form.columns.some((c) => c.key === k)).map((key) => ({ key }))] }, true);
  const cols = all.filter((c) => keys.includes(c.key)).sort((a, b) => keys.indexOf(a.key) - keys.indexOf(b.key));
  const rows = Fk.rowsOf(ws, p.id, form);
  if (fid !== 'charter' && !rows.some((r) => r.id === row)) return null;
  const set = (r: string, key: string, value: Fk.CellValue) => (run({ op: 'cell', pid: p.id, form, row: r, key, value, at: Date.now(), by }), setNote(T.figSaved));
  const name = field ? (cols[0]?.label ?? field) : String(Fk.cellValue(ws, p.id, form, row, cols[0]?.key === 'code' ? (cols[1]?.key ?? '') : (cols[0]?.key ?? '')) ?? '');
  const child = (rkind?: 'staff' | 'external') => {
    const id = newId();
    const init = { parent: row, ...(rkind ? { rkind } : {}) };
    const r = Fk.addRow(ws, p.id, form, { id, now: Date.now(), by, init });
    if (!r) return;
    run({ op: 'add', pid: p.id, form, id, at: Date.now(), by, init });
    tell(T.added, () => run({ op: 'remove', pid: p.id, form, row: r.id, at: Date.now() }));
    onOpen(`${fid}:${r.id}`);
  };
  const remove = () => {
    const r = Fk.removeRow(ws, p.id, form, row, Date.now());
    if (!r) return;
    run({ op: 'remove', pid: p.id, form, row, at: Date.now() });
    tell(T.removed(name || row), () => run({ op: 'undoRow', undo: r.undo, at: Date.now() }));
    onClose(false);
  };
  return (
    <div
      ref={box}
      className="pjf__figedit sunken"
      role="dialog"
      aria-label={T.figEditTitle(name || Fk.shownName(form.name))}
      style={{ left: edit.x, top: edit.y }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), onClose(true));
      }}
    >
      <p className="fbq__label">{T.figEditTitle(`${form.chapter} ${Fk.shownName(form.name)}`)}</p>
      {/* V148 (offen seit V138): im schreibgeschützten Live-Projekt der Hinweis am Ort, nicht erst nach dem Abweisen */}
      {p.id === LIVE_PROJECT && liveLocked() && (
        <p className="pj__readonly" role="note">
          <Icon name="lock" size={13} className="icon icon--inline" /> <strong>{T_PJ.liveLocked}</strong> {T_PJ.liveEditHint}
        </p>
      )}
      <table className="paper__table pjf__kv">
        <tbody>
          {cols.map((c) => (
            <tr key={c.key}>
              <th scope="row">{c.label}</th>
              <td className={`pjf__cell is-${c.kind}`}>
                <Cell ws={ws} p={p} form={form} rowId={fid === 'charter' ? p.id : row} col={c} miss={false} label={field ? `${c.label} – ${form.name}` : `${c.label} – ${name}`} onSet={set} />
              </td>
            </tr>
          ))}
          {fig && edit.base && !field && TONE_FIGS.has(fig) && <ToneRow p={p} fig={fig} k={edit.key} base={edit.base} name={name || form.name} run={run} setNote={setNote} />}
        </tbody>
      </table>
      {note && <p className="sheet__msg" role="status">{note}</p>}
      <div className="pjf__figacts">
        {T.figChild[fid] && <button type="button" className="help__run" onClick={() => child()}><Icon name="plus" size={12} className="icon icon--inline" /> {T.figChild[fid]}</button>}
        {fid === 'roles' && (
          <>
            <button type="button" className="help__run" onClick={() => child('staff')}><Icon name="plus" size={12} className="icon icon--inline" /> {T.figStaff}</button>
            <button type="button" className="help__run" onClick={() => child('external')}><Icon name="plus" size={12} className="icon icon--inline" /> {T.figExternal}</button>
          </>
        )}
        {/* V138 (Enrico 13:17 „Knöpfe überall gut aufteilen“): Anlegen links, Löschen und Schließen rechts abgesetzt */}
        <span className="pjf__figacts-end" />
        {fid !== 'charter' && !field && !FIG_NO_REMOVE.has(fid) && <button type="button" className="help__run" onClick={remove}><Icon name="trash" size={12} className="icon icon--inline" /> {T.remove}</button>}
        <button type="button" className="help__run" onClick={() => (onClose(true), say(T.figClose))}>{T.figClose}</button>
      </div>
    </div>
  );
}

/** V155 (F-236 B Schritt 3, G5): Grafiken, deren Kästen eine eigene Farbe bekommen können */
const TONE_FIGS = new Set(['goalTree', 'psp', 'org', 'phasePlan']);
/** Farbe eines Kastens im Bearbeiten-Fenster: Regel-Farbe der Layout-Vorlage oder eigene, mit Hinweis und Zurücksetzen am Ort */
function ToneRow({ p, fig, k, base, name, run, setNote }: { p: Project; fig: string; k: string; base: string; name: string; run: (o: Fk.FormOp) => void; setNote: (t: string) => void }) {
  const own = p.figTone?.[fig]?.[k];
  const value = own ?? base;
  const [draft, setDraft] = useState<string | null>(null);
  const [hex, setHex] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  const [undo, setUndo] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const commit = (c: string | null) => {
    const v = c && c.toLowerCase() === base.toLowerCase() ? null : c;
    if ((v ?? null) === (own ?? null)) return;
    run({ op: 'figTone', pid: p.id, fig, key: k, color: v, at: Date.now() });
    setUndo(own ?? '');
    setNote(v === null ? T.figToneBack : T.figToneSaved);
  };
  const pick = (v: string) => {
    setDraft(v);
    window.clearTimeout(timer.current);
    // Farbwähler meldet jede Bewegung – erst nach einer kurzen Pause speichern (ein Eintrag, ein Rückgängig)
    timer.current = window.setTimeout(() => (setDraft(null), commit(v)), 400);
  };
  const id = `fgtone-${k.replace(/[^\w-]/g, '')}`;
  // V157: Knopf verschwindet bzw. wird gesperrt – Fokus bleibt am Ort (Farbfeld) statt auf den Seitenanfang zu springen
  const refocus = () => window.setTimeout(() => document.getElementById(id)?.focus(), 0);
  return (
    <tr className={own ? 'is-differs' : undefined}>
      <th scope="row"><label htmlFor={id}>{T.figTone}</label></th>
      <td className="pjf__tone">
        <input type="color" aria-label={T.figTonePick(name)} value={draft ?? value} onChange={(e) => pick(e.target.value)} />
        <input
          id={id}
          className={`lay__hex${bad ? ' is-bad' : ''}`}
          value={hex ?? draft ?? value}
          maxLength={7}
          spellCheck={false}
          aria-label={T.figToneHex(name)}
          aria-invalid={bad || undefined}
          onChange={(e) => (setHex(e.target.value), setBad(false))}
          onBlur={(e) => {
            if (hex === null) return;
            const c = /^#?[0-9a-f]{6}$/i.test(e.target.value.trim()) ? `#${e.target.value.trim().replace('#', '').toLowerCase()}` : null;
            if (!c) return setBad(true);
            setHex(null);
            commit(c);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.preventDefault(), e.currentTarget.blur());
            else if (e.key === 'Escape' && hex !== null) (e.stopPropagation(), setHex(null), setBad(false));
          }}
        />
        <span className={own ? 'lay__mark' : 'lc__muted'}>{own ? `● ${T.figToneDiffers}` : T.figToneRule}</span>
        <button type="button" className="lay__reset" disabled={!own} title={T.figToneResetHint} onClick={() => (commit(null), refocus())}>↺ {T.figToneReset}</button>
        {undo !== null && (
          <button type="button" className="fmedia__undo" onClick={() => (run({ op: 'figTone', pid: p.id, fig, key: k, color: undo || null, at: Date.now() }), setUndo(null), setNote(undo ? T.figToneSaved : T.figToneBack), refocus())}>
            {T.figToneUndo}
          </button>
        )}
        {bad && <span className="lay__warn" role="status">{T.figToneBad}</span>}
      </td>
    </tr>
  );
}

/** V142/V148 (Report Abb. 11): Anordnung der Arbeitspaketbeschreibung – Paare nebeneinander, einzelne über die ganze
 *  Breite, Reihenfolge wie auf dem Blatt des Reports. Schlüssel mit „=“ sind gerechnete Angaben (`wpView`). */
const WP_SHEET: readonly (readonly string[])[] = [
  ['title', 'code'],
  ['=project', '=projectNo'],
  ['=part', 'phase'],
  ['=lead', 'assignee'],
  ['start', 'end'],
  ['=duration'],
  ['risks'],
  ['=preds'],
  ['inputs'],
  ['=succs'],
  ['activities'],
  ['results'],
  ['=staff', 'material'],
  ['hours', 'cost'],
  ['annex', 'method'],
  ['progress'],
  ['goal'],
  ['releasePl', 'releaseOwner'],
];

/** V154 (F-232 P12): mehrzeilige Zelle mit Medien (Knopf, Ziehen, Einfügen); Esc verwirft, Strg/⌘+Enter übernimmt. */
/**
 * F-253 Schritt 5 (V267, Doc V225 R7): Erläuterungs-Absatz am Blatt (z. B. „Begründung der Gliederungsart des PSP“) –
 * eigener Absatz über oder unter dem Inhalt, Gedankenstütze nur am Bildschirm, Text in `Project.texts`.
 */
function NoteBlock({ p, form, dispatch }: { p: Project; form: FormDef; dispatch: (a: Action) => void }) {
  const note = form.note!;
  const id = `pjf-note-${form.id}`;
  return (
    <section className={`pjf__note is-${note.pos}`} aria-labelledby={id}>
      <h3 className="pjf__note-h" id={id}>{Fk.shownName(note.label)}</h3>
      {note.guide?.length ? (
        <aside className="pjf__guide" aria-label={OUTLINE_TEXT.guide} title={OUTLINE_TEXT.guideHint}>
          <b className="pjf__guide-h">{OUTLINE_TEXT.guide}</b>
          <ul>
            {note.guide.map((g) => (
              <li key={g}>{Fk.shownName(g)}</li>
            ))}
          </ul>
        </aside>
      ) : null}
      <LongCell
        common={{ 'aria-labelledby': id, className: 'pjf__note-text', placeholder: T.notePlaceholder }}
        rows={4}
        value={p.texts?.[Fk.noteKey(form.id)] ?? ''}
        label={note.label}
        onSave={(text) => dispatch({ type: 'form', op: { op: 'note', pid: p.id, form: form.id, text, at: Date.now() } })}
      />
    </section>
  );
}

/** V268 (F-253 Schritt 5, Doc V225 R7): Meldung am Ort mit Rückgängig (für Unterschrift und Vorschlag). */
function useSpot() {
  const [msg, setMsg] = useState<{ text: string; undo?: () => void } | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = window.setTimeout(() => setMsg(null), msg.undo ? 8000 : 4000);
    return () => window.clearTimeout(t);
  }, [msg]);
  const view = msg && (
    <p className="sheet__msg dc__msg pjf__spot" role="status">
      {msg.text}
      {msg.undo && <button type="button" className="note__undo" onClick={() => (msg.undo!(), setMsg(null))}>{T.undo}</button>}
    </p>
  );
  return { tell: (text: string, undo?: () => void) => setMsg({ text, undo }), view };
}

/** V268: Textkapitel mit Vorschlag aus dem Steckbrief (z. B. 1.1 aus Nutzen, Erfolgskriterien, Business Case) –
 *  nur solange das Kapitel leer ist; übernommen wird auf Knopfdruck, danach gehört der Text dem Kapitel. */
function SuggestBlock({ p, form, dispatch }: { p: Project; form: FormDef; dispatch: (a: Action) => void }) {
  const spot = useSpot();
  const text = p.texts?.[form.id] ?? '';
  const fields = (form.suggest ?? []).map((k) => `„${Fk.shownField('charter', k)?.label ?? k}“`).join(', ');
  const put = (t: string) => dispatch({ type: 'form', op: { op: 'text', pid: p.id, key: form.id, text: t, at: Date.now() } });
  if (text.trim() && !spot.view) return null;
  return (
    <div className="pjf__suggest">
      {!text.trim() && (
        <button
          type="button"
          className="fbq__save"
          title={T.suggestHint(fields)}
          onClick={() => {
            const s = Fk.suggestText(p, form);
            if (!s) return spot.tell(T.suggestEmpty(fields));
            put(s);
            spot.tell(T.suggestDone, () => put(''));
          }}
        >
          {T.suggest}
        </button>
      )}
      {spot.view}
    </div>
  );
}

/** V268 (F-253 Schritt 5, Doc V225 R7): Unterschriftsblock unter einem Blatt (z. B. 16 Eigenständigkeitserklärung) –
 *  Ort, Datum, Name und Unterschrift in Tinte wie bei der Freigabe; ohne Tinte steht der Name in Schreibschrift. */
function SignBlock({ p, form, dispatch }: { p: Project; form: FormDef; dispatch: (a: Action) => void }) {
  const spot = useSpot();
  const sign = form.sign!;
  const label = Fk.shownName(sign.label);
  const get = (part: Fk.SignPart) => p.texts?.[Fk.signKey(form.id, part)] ?? '';
  const put = (part: Fk.SignPart) => (v: string | number | null) => dispatch({ type: 'form', op: { op: 'text', pid: p.id, key: Fk.signKey(form.id, part), text: v === null ? '' : String(v), at: Date.now() } });
  const ink = get('ink') || undefined;
  const id = `pjf-sign-${form.id}`;
  return (
    <section className="pjf__signblock" aria-labelledby={id}>
      <h3 className="pjf__note-h" id={id}>{T.signBlock}</h3>
      <div className="paper__signs">
        <div className="pjf__signplace">
          <Field label={`${label}: ${T.signPlace}`} value={get('place')} placeholder={T.signPlace} onSave={put('place')} />
          <span className="paper__signline">{T.signPlace}</span>
        </div>
        <div className="pjf__signplace">
          <Field label={`${label}: ${T.signWhen}`} value={get('date')} kind="date" onSave={put('date')} />
          <span className="paper__signline">{T.signWhen}</span>
        </div>
        <div className={`paper__sign${ink ? ' has-ink' : ''}`}>
          <InkSign
            label={label}
            inkRef={ink}
            name={get('name') || undefined}
            save={(ref) => put('ink')(ref)}
            onRemove={() => (put('ink')(null), spot.tell(T_INK.signRemoved, () => put('ink')(ink ?? null)))}
            onDone={(t) => spot.tell(t, ink ? undefined : () => put('ink')(null))}
          />
          <Field label={`${label}: ${T.signWho}`} value={get('name')} placeholder={T.signWho} onSave={put('name')} />
          <span className="paper__signline">{label}</span>
        </div>
      </div>
      {spot.view}
    </section>
  );
}

function LongCell({ common, rows, value, label, onSave }: { common: Record<string, unknown>; rows: number; value: string; label: string; onSave: (v: string) => void }) {
  const { text, media } = Fm.splitMedia(value);
  const [draft, setDraft] = useState<string | null>(null);
  const val = draft ?? text;
  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    if (draft !== text) onSave(Fm.joinMedia(draft, media));
  };
  const fm = useFieldMedia({ label, media, onChange: (m) => (setDraft(null), onSave(Fm.joinMedia(val, m))) });
  return (
    <>
      <textarea
        {...common}
        rows={rows}
        value={val}
        maxLength={Fm.textRoom(media, 2000)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && draft !== null) {
            e.preventDefault();
            e.stopPropagation();
            setDraft(null);
          } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            commit();
          }
        }}
        {...mediaDrop(fm.add)}
      />
      {fm.tools}
    </>
  );
}

/** V158: einzeiliger Text als Feld, das umbricht und in der Höhe mitwächst (Zeilenumbrüche werden zu Leerzeichen). */
export function GrowText({ value, onChange, ...rest }: { value: string; onChange: (v: string) => void } & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`; // A444: mit Rand, sonst war die letzte Zeile unten angeschnitten
    };
    fit();
    // nur auf Breitenänderungen reagieren (Spalte schmaler/breiter), nicht auf die eigene Höhe
    let w = el.clientWidth;
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => el.clientWidth !== w && ((w = el.clientWidth), fit()));
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [value]);
  return <textarea ref={ref} rows={1} data-single="1" className="pjf__grow" value={value} onChange={(e) => onChange(e.target.value.replace(/\r?\n/g, ' '))} {...rest} />;
}

/** Eine Zelle: Eingabe je nach Art; übernimmt bei Enter bzw. beim Verlassen, Esc verwirft. */
function Cell({ ws, p, form, rowId, col, miss, label, onSet }: { ws: Workspace; p: Project; form: FormDef; rowId: string; col: Fk.FormCol; miss: boolean; label: string; onSet: (row: string, key: string, v: Fk.CellValue) => void }) {
  const v = Fk.cellValue(ws, p.id, form, rowId, col.key);
  const auto = Fk.cellAuto(ws, p.id, form, rowId, col.key);
  const shown = col.kind === 'date' ? (typeof v === 'string' ? v : '') : fmtNum(v, col.kind);
  const [draft, setDraft] = useState<string | null>(null);
  const val = draft ?? shown;
  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    if (draft === shown) return;
    if (col.kind === 'number' || col.kind === 'money' || col.kind === 'pct') {
      const n = parseNum(draft);
      if (n === undefined) return;
      onSet(rowId, col.key, n);
    } else onSet(rowId, col.key, draft);
  };
  const keys = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.key === 'Escape' && draft !== null) {
      e.preventDefault();
      e.stopPropagation();
      setDraft(null);
    } else if (e.key === 'Enter' && (e.currentTarget.tagName === 'INPUT' || e.currentTarget.dataset.single === '1' || e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      commit();
    }
  };
  const common = { 'aria-label': label, 'aria-invalid': miss || undefined, 'aria-required': col.required || undefined } as const;
  if (col.readonly) {
    const text = v === undefined || v === '' ? T.none : col.kind === 'money' ? `${fmtNum(v, 'money')} €` : col.kind === 'date' && typeof v === 'string' ? dmy(v) : typeof v === 'number' ? `${fmtNum(v, col.kind, col.digits)}${col.kind === 'pct' ? ' %' : ''}` : col.options?.find((o) => o.v === v)?.label ?? String(v);
    return <span className="pjf__ro" aria-label={`${label}: ${text}`}>{text}</span>;
  }
  // V269 (Doc V225 R9): Zahl als Wort – Auswahl der Wörter (z. B. Einstellung „positiv“, Macht „hoch“), gespeichert bleibt die Zahl
  if (col.scale && col.kind === 'number') {
    const cur = typeof v === 'number' ? String(v) : '';
    const opts = col.scale.words.map((w, i) => ({ v: String(col.scale!.from + i), label: w }));
    const curLabel = opts.find((o) => o.v === cur)?.label ?? (cur || T.none);
    return (
      <span className="pjf__sel">
        <span className="pjf__selText" aria-hidden="true">{curLabel}</span>
        <select {...common} value={cur} onChange={(e) => onSet(rowId, col.key, e.target.value === '' ? undefined : Number(e.target.value))}>
          <option value="">{T.none}</option>
          {cur && !opts.some((o) => o.v === cur) && <option value={cur}>{cur}</option>}
          {opts.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
        </select>
      </span>
    );
  }
  if (col.kind === 'bool') {
    const box = <input type="checkbox" {...common} checked={v === true} onChange={(e) => onSet(rowId, col.key, e.target.checked)} />;
    // V269 (Doc V225 R8): Wort statt Haken wie im Report („offen“/„abgenommen“) – der Haken bleibt zum Umschalten
    return col.words ? <label className="pjf__word">{box}<span>{col.words[v === true ? 1 : 0]}</span></label> : box;
  }
  if (col.kind === 'choice' || col.kind === 'person' || col.kind === 'goal' || col.kind === 'phase' || col.kind === 'role') {
    const options =
      col.kind === 'choice'
        ? (col.options ?? [])
        : col.kind === 'person'
          ? Ps.personList(ws).map((x) => ({ v: x.id, label: x.name }))
          : col.kind === 'goal'
            ? (p.goals ?? []).filter((g) => g.id !== rowId).map((g) => ({ v: g.id, label: `${g.code ? `${g.code} ` : ''}${g.text.split('\n')[0].slice(0, 50)}` }))
            : col.kind === 'role'
              ? (p.roles ?? []).filter((r) => r.id !== rowId).map((r) => ({ v: r.id, label: r.name }))
              : (p.phases ?? []).map((x) => ({ v: x.id, label: x.name }));
    const cur = typeof v === 'string' ? v : '';
    // V158: der gewählte Text steht sichtbar und bricht um (eine Auswahlliste schneidet sonst ab); die Liste liegt darüber
    const curLabel = cur ? (options.find((o) => o.v === cur)?.label ?? cur) : T.none;
    return (
      <span className="pjf__sel">
        <span className="pjf__selText" aria-hidden="true">{curLabel}</span>
        <select {...common} value={cur} onChange={(e) => onSet(rowId, col.key, e.target.value)}>
          <option value="">{T.none}</option>
          {cur && !options.some((o) => o.v === cur) && <option value={cur}>{cur}</option>}
          {options.map((o) => (
            <option key={o.v} value={o.v}>{o.label}</option>
          ))}
        </select>
      </span>
    );
  }
  // V158: Text in Tabellen bricht um und wächst mit – man kann immer alles lesen (Enter übernimmt wie bisher)
  if (col.kind === 'text')
    return (
      <span className="pjf__in">
        <GrowText {...common} value={val} maxLength={300} onChange={(x) => setDraft(x)} onBlur={commit} onKeyDown={keys} />
        {auto && <span className="pjf__auto" title={T.autoHint[col.key] ?? T.auto}>{T.auto}</span>}
      </span>
    );
  if (col.kind === 'long' || col.kind === 'lines') return <LongCell common={common} rows={form.layout === 'fields' ? 3 : 2} value={typeof v === 'string' ? v : ''} label={label} onSave={(x) => onSet(rowId, col.key, x)} />;
  return (
    <span className="pjf__in">
      <input
        {...common}
        type={col.kind === 'date' ? 'date' : 'text'}
        inputMode={col.kind === 'number' || col.kind === 'money' || col.kind === 'pct' ? 'decimal' : undefined}
        value={val}
        maxLength={30}
        title={col.kind === 'date' && typeof v === 'string' ? dmy(v) : undefined}
        onChange={(e) => (col.kind === 'date' ? onSet(rowId, col.key, e.target.value) : setDraft(e.target.value))}
        onBlur={commit}
        onKeyDown={keys}
      />
      {auto && <span className="pjf__auto" title={T.autoHint[col.key] ?? T.auto}>{T.auto}</span>}
    </span>
  );
}

const FIELD_TYPES: FormFieldType[] = ['text', 'number', 'date', 'choice', 'bool', 'person'];

/** „Felder“: Spalten zeigen/ausblenden, eigene Felder anlegen/löschen, Vorlage speichern bzw. löschen. */
function FieldsPanel({ id, ws, p, form, run, tell, onClose }: { id: string; ws: Workspace; p: Project; form: FormDef; run: (o: Fk.FormOp | Ol.OutlineAction) => void; tell: (t: string, undo?: () => void) => void; onClose: () => void }) {
  const all = Fk.columnsOf(p, form, true);
  const hidden = new Set(Fk.hiddenOf(p, form));
  const own = p.forms?.extra?.[form.id] ?? [];
  const [name, setName] = useState('');
  const [type, setType] = useState<FormFieldType>('text');
  const [options, setOptions] = useState('');
  const [req, setReq] = useState(false);
  const [tname, setTname] = useState('');
  const taken = !!name.trim() && all.some((c) => c.label.toLowerCase() === name.trim().toLowerCase());
  const ttaken = !!tname.trim() && Fk.templatesOf(ws).some((t) => t.name.toLowerCase() === tname.trim().toLowerCase());
  const addField = () => {
    const n = name.trim();
    if (!n || taken) return;
    run({ op: 'addField', pid: p.id, form: form.id, def: { id: newId(), name: n, type, ...(type === 'choice' ? { options: options.split(',') } : {}), ...(req ? { required: true } : {}) }, at: Date.now() });
    tell(T.fieldAdded(n));
    setName('');
    setOptions('');
    setReq(false);
  };
  const removeField = (fid: string, n: string) => {
    const r = Fk.removeField(ws, p.id, form.id, fid);
    if (!r) return;
    run({ op: 'removeField', pid: p.id, form: form.id, field: fid, at: Date.now() });
    tell(T.fieldRemoved(n), () => run({ op: 'undoField', undo: r.undo, at: Date.now() }));
  };
  const saveTpl = () => {
    const n = tname.trim();
    if (!n || ttaken) return;
    run({ op: 'saveTemplate', pid: p.id, name: n, id: newId(), at: Date.now() });
    tell(T.templateSaved(n));
    setTname('');
  };
  const removeTpl = (tid: string, n: string) => {
    const r = Fk.removeTemplate(ws, tid);
    if (!r) return;
    run({ op: 'removeTemplate', id: tid });
    tell(T.templateRemoved(n), () => run({ op: 'undoTemplate', ...r.undo, at: Date.now() }));
  };
  return (
    <div id={id} className="pjf__panel" role="group" aria-label={T.fieldsHead} onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), onClose())}>
      <fieldset>
        <legend>{T.colsShow}</legend>
        {all.map((c) => {
          const locked = !!c.required && !c.custom;
          return (
            <label key={c.key} className="pjf__check" title={locked ? T.colLocked : c.help}>
              <input type="checkbox" checked={!hidden.has(c.key)} disabled={locked} onChange={(e) => run({ op: 'hide', pid: p.id, form, key: c.key, hidden: !e.target.checked, at: Date.now() })} /> {c.label}
            </label>
          );
        })}
      </fieldset>
      <fieldset>
        <legend>{T.ownFields}</legend>
        {!own.length && <p className="lc__muted">{T.ownNone}</p>}
        <ul className="pjf__own">
          {own.map((f) => (
            <li key={f.id}>
              {f.name} <span className="lc__muted">({T.fieldTypes[f.type]}{f.required ? `, ${T.fieldRequired}` : ''})</span>
              <button type="button" className="remind__x" aria-label={T.fieldRemove(f.name)} title={T.fieldRemove(f.name)} onClick={() => removeField(f.id, f.name)}>
                <Icon name="trash" size={12} />
              </button>
            </li>
          ))}
        </ul>
        <form className="dc__new" onSubmit={(e) => (e.preventDefault(), addField())}>
          <label>
            <span className="fbq__label">{T.fieldName}</span>
            <input type="text" value={name} maxLength={60} aria-invalid={taken || undefined} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            <span className="fbq__label">{T.fieldType}</span>
            <select value={type} onChange={(e) => setType(e.target.value as FormFieldType)}>
              {FIELD_TYPES.map((t) => (
                <option key={t} value={t}>{T.fieldTypes[t]}</option>
              ))}
            </select>
          </label>
          {type === 'choice' && (
            <label>
              <span className="fbq__label">{T.fieldOptions}</span>
              <input type="text" value={options} maxLength={400} onChange={(e) => setOptions(e.target.value)} />
            </label>
          )}
          <label className="pjf__check">
            <input type="checkbox" checked={req} onChange={(e) => setReq(e.target.checked)} /> {T.fieldRequired}
          </label>
          <button type="submit" className="fbq__save" disabled={!name.trim() || taken || (type === 'choice' && !options.split(',').some((o) => o.trim()))}>{T.fieldAdd}</button>
          {taken && <span className="pjf__warn" role="status">{T.fieldTaken}</span>}
        </form>
      </fieldset>
      <fieldset>
        <legend>{T.saveTemplate}</legend>
        <p className="help__text">{T.saveTemplateHint}</p>
        <form className="dc__new" onSubmit={(e) => (e.preventDefault(), saveTpl())}>
          <label>
            <span className="fbq__label">{T.templateName}</span>
            <input type="text" value={tname} maxLength={60} aria-invalid={ttaken || undefined} onChange={(e) => setTname(e.target.value)} />
          </label>
          <button type="submit" className="fbq__save" disabled={!tname.trim() || ttaken}>{T.saveTemplate}</button>
          {ttaken && <span className="pjf__warn" role="status">{T.templateTaken}</span>}
        </form>
        <ul className="pjf__own">
          {(ws.formTemplates ?? []).map((t) => (
            <li key={t.id}>
              {t.name}
              <button type="button" className="remind__x" aria-label={T.templateRemove(t.name)} title={T.templateRemove(t.name)} onClick={() => removeTpl(t.id, t.name)}>
                <Icon name="trash" size={12} />
              </button>
            </li>
          ))}
        </ul>
      </fieldset>
      <button type="button" className="help__run" onClick={onClose}>{T.close}</button>
    </div>
  );
}
