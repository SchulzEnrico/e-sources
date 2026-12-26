import { searchDocs, sizeText, type DocFile } from '../workspace/docs';
import { docText, docTextRev, onDocText, snippetOf } from '../workspace/docText';
import { DOC_TEXT } from '../workspace/terms';
import { FIXED_TEXT } from '../workspace/terms';
/**
 * F-34, F-141: zentrales Suchfeld in der Werkzeugleiste. Findet Panels und Lesezeichen; ein Treffer
 * öffnet das Lesezeichen in seinem Panel bzw. holt das Panel nach vorn.
 *
 * Barrierefreiheit (NF-03), nach dem ARIA-Muster „Combobox mit Listbox“: Der Fokus bleibt im
 * Eingabefeld, der gewählte Treffer wird über aria-activedescendant angesagt.
 * Tastatur: Strg/⌘+K oder „/“ springt ins Feld · ↓/↑ wählt (am Ende geht es vorne weiter) ·
 * Bild↓/Bild↑ springt 5 weiter · Pos1/Ende erster/letzter Treffer (mit Alt) · Enter öffnet ·
 * Esc leert, ein zweites Esc verlässt das Feld · Tab verlässt das Feld und schließt die Liste.
 */
import { ScopeNote } from './DeskProject';
import { scopeProject, toggleShowAll } from '../workspace/deskProject';
import { type ProjectHit, dropMark, lateHit, markOf, personMark, searchProjects } from '../workspace/projectSearch';
import { projectHitExtra, projectHitTitle, projectHitView } from './projectHitView';
import { dayOf } from '../workspace/notes';
import { PROJECT_SEARCH_TEXT, SEARCH_ROW_TEXT } from '../workspace/terms';
import { projectById } from '../workspace/projects';
import { SiteIcon, useDisplay } from './SiteIcon';
import { Fragment, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react';
import { type PanelHit, type SearchHit, SEARCH_MAX, bookmarkOf, searchAll, searchPanels } from '../workspace/bookmarks';
import { hostOf, tabLabel } from '../workspace/workspace';
import { opensOutside } from '../workspace/sourceOpen';
import { type How, HOW_IN, HOW_NAME } from '../workspace/launcher';
import type { Decision, Workspace } from '../workspace/types';
import { searchDecisions } from '../workspace/decisions';
import { type HelpEntry, type QuestionHit, QUESTION_TEXT, asksQuestion, searchHelp, searchQuestions } from '../workspace/help';
import { Icon } from './Icon';
import { DocKindIcon } from './DocLook';
import { WEB_TEXT } from '../workspace/terms';
import { helpIcon } from '../workspace/icons';
import { PIC_TEXT, picFor } from '../workspace/termPics';
import { searchCases } from '../workspace/cases';
import { CASE_TEXT } from '../workspace/terms';
import { Dot } from './Cases';
import { type NoteHit, VIEW_BASE, searchNotes, stateOf, tabShowing } from '../workspace/notes';
import * as No from '../workspace/notes';
import { padShowing } from '../workspace/pads';
import { CALC_TEXT, DECISION_TEXT, NOTE_TEXT, PAD_TEXT, SEARCH_TEXT } from '../workspace/terms';
import { type SearchChip, type SearchKind, SEARCH_CHIPS, byChip, chipCounts, chipStep, rankHits, titleSays } from '../workspace/searchRank';
import { isTaskSheet } from '../workspace/taskDesk';
import { type Calc, calcOf } from '../workspace/calc';
import { unitsOf } from '../workspace/units';
import { datesOf } from '../workspace/dates';
import { timesOf } from '../workspace/times';
import { percentOf } from '../workspace/percent';
import { isoDay } from '../workspace/kanbanViews';
import { uiLang } from '../workspace/lang';

interface Props {
  ws: Workspace;
  /** Name des aktiven Panels (dort öffnen Lesezeichen, die keinem Panel zugeordnet sind). */
  activeName: string | null;
  /** swap = Strg/⌘: Source, die außerhalb aufgeht, auf die andere Art öffnen (F-149). */
  onOpen: (hit: SearchHit, swap?: boolean) => void;
  /** F-149: Voreinstellung für Sources, die sich nicht einbetten lassen. */
  launchHow: How;
  /** F-141: Panel nach vorn holen; mit tabId auch diesen Tab zeigen. */
  onShowPanel: (panelId: string, tabId?: string) => void;
  /** F-156: Funktion ausführen (Enter auf einem Funktions-Treffer). */
  onRun: (entry: HelpEntry) => void;
  /** F-156: Hilfe an dieser Stelle öffnen (Umschalt+Enter, oder Enter bei Begriffen). */
  onHelp: (id: string) => void;
  /** F-189: im Web suchen (neuer Browser-Tab); mit Name der Suchmaschine. */
  onWebSearch?: (query: string) => void;
  engineName?: string;
  /** F-116: Case wählen, seine benannten Portale gehen auf. */
  onPickCase?: (caseId: string) => void;
  /** F-206: Notiz bzw. Ansicht in einem Tab zeigen. */
  onOpenNote?: (hit: NoteHit) => void;
  /** V108 (F-222 E6): Entscheidung im Cockpit „Entscheidungen“ öffnen. */
  onOpenDecision?: (id: string) => void;
  /** V189 (F-148 D1, W13): Dokument öffnen */
  onOpenDoc?: (id: string) => void;
  /** V181 (F-141/F-118, S4/S5): Projekt-Treffer an seiner Stelle öffnen; asNote = Alt/⌥+Enter (Vorgang als Notiz). */
  onOpenProject?: (hit: ProjectHit, asNote: boolean) => void;
  /** V183 (S4): Person im Cockpit „Personen“ öffnen (Zeile gewählt, Fokus darauf). */
  onOpenPerson?: (id: string) => void;
}

/** Name eines offenen Tabs: Titel des Lesezeichens, sonst die Domain; ohne Doppelte. */
function tabNames(ws: Workspace, h: PanelHit): string[] {
  return [...new Set(h.tabs.map((t) => bookmarkOf(ws, t.url, h.panel.id)?.title || tabLabel(t)))];
}

type CaseHit = ReturnType<typeof searchCases>[number];
/** „jetzt“ für das Rechnen mit Uhrzeiten: Minuten seit Mitternacht */
const minuteNow = () => new Date().getHours() * 60 + new Date().getMinutes();

type Item = { kind: 'calc'; hit: Calc } | { kind: 'project'; hit: ProjectHit } | { kind: 'wide'; hit: string } | { kind: 'case'; hit: CaseHit } | { kind: 'web'; hit: string } | { kind: 'panel'; hit: PanelHit } | { kind: 'bookmark'; hit: SearchHit } | { kind: 'help'; hit: HelpEntry } | { kind: 'question'; hit: QuestionHit } | { kind: 'note'; hit: NoteHit } | { kind: 'decision'; hit: Decision } | { kind: 'doc'; hit: DocFile };

type Ranked = Item & { sk: SearchKind; title: string; extra: string[] };

export function Search(props: Props) {
  const { ws, activeName, onOpen, onShowPanel, onRun, onHelp, launchHow } = props;
  const uid = useId().replace(/:/g, '');
  const listId = `${uid}-list`;
  const optId = (i: number) => `${uid}-opt-${i}`;
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const display = useDisplay();
  const list = useRef<HTMLUListElement>(null);
  // V228 (Enrico 01.12. 09:20/09:26/09:32): Das Suchfeld steckt in der Kopfleiste; unten daran hängt eine rote Lasche wie
  // ein „Remove before flight“-Anhänger (Ende nach unten rechts). Ziehen an der Lasche, Klick, Hovern oder per Tastatur
  // Fokus + Enter (bzw. Strg/⌘+K oder /) zieht das Feld nach unten heraus; Esc schiebt es zurück, Fokus auf die Lasche.
  const [hover, setHover] = useState(false);
  const [focusIn, setFocusIn] = useState(false);
  const tag = useRef<HTMLButtonElement>(null);
  const hoverTimer = useRef(0);
  const dragY = useRef<number | null>(null);
  const out = hover || focusIn || open;
  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);
  // Maus über einem Portal (iframe) oder irgendwo sonst: Leiste bekommt kein „verlassen“ mit – darum selbst prüfen
  useEffect(() => {
    if (!hover) return;
    const away = (e: PointerEvent) => box.current && !box.current.contains(e.target as Node) && onHover(false);
    const gone = () => onHover(false);
    window.addEventListener('pointermove', away);
    window.addEventListener('blur', gone);
    return () => {
      window.removeEventListener('pointermove', away);
      window.removeEventListener('blur', gone);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hover]);
  /** Lasche herausziehen und ins Feld springen – nach dem Zeichnen, vorher ist das Feld noch verborgen. */
  const pull = (select = false) => {
    setOpen(true);
    setHover(true);
    requestAnimationFrame(() => {
      input.current?.focus();
      if (select) input.current?.select();
    });
  };
  const onHover = (on: boolean) => {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setHover(on), on ? 120 : 450);
  };

  // F-149: Sources, die außerhalb aufgehen, nur einmal zeigen (das Portal spielt für sie keine Rolle)
  const hits = useMemo(() => {
    const seen = new Set<string>();
    return searchAll(ws, query).filter((h) => {
      if (!opensOutside(ws, h.bookmark.url)) return true;
      if (seen.has(h.bookmark.id)) return false;
      seen.add(h.bookmark.id);
      return true;
    });
  }, [ws, query]);
  const panelHits = useMemo(() => searchPanels(ws, query), [ws, query]);
  const scope = scopeProject(); // V117 (PD5): neue Begrenzung = neu suchen
  // V181 (S4): Notizen eines Projekts (Vorgänge, Register-Einträge) erscheinen nur einmal – unter „Projekte“
  const noteHits = useMemo(() => (props.onOpenNote ? searchNotes(ws, query).filter((h) => !(props.onOpenProject && h.kind === 'note' && h.note.project)) : []), [ws, query, props.onOpenNote, props.onOpenProject, scope]); // eslint-disable-line react-hooks/exhaustive-deps
  // V181 (F-141/F-118, Doc „Projekte in der Suche“ S1–S9): Projekte und ihre Teile; auf dem Inside nur das gezeigte (S6)
  const projectHits = useMemo(() => (props.onOpenProject ? searchProjects(ws, query, { scope }) : []), [ws, query, props.onOpenProject, scope]);
  const decisionHits = useMemo(() => (props.onOpenDecision ? searchDecisions(ws, query) : []), [ws, query, props.onOpenDecision]);
  // V190 (W7): Volltext aus Word, Excel und Text – auf diesem Gerät gelesen; neu suchen, sobald Texte da sind
  const [textRev, setTextRev] = useState(docTextRev());
  useEffect(() => onDocText(() => setTextRev(docTextRev())), []);
  const docHits = useMemo(() => (props.onOpenDoc ? searchDocs(ws, query, docText) : []), [ws, query, props.onOpenDoc, textRev]); // eslint-disable-line react-hooks/exhaustive-deps
  const caseHits = useMemo(() => (props.onPickCase ? searchCases(ws, query) : []), [ws, query, props.onPickCase]);
  const helpHits = useMemo(() => searchHelp(query, 4), [query]);
  // F-186: Fragen als Vorschläge; beginnt die Eingabe mit „wie“, „warum“ …, stehen sie ganz oben
  const qHits = useMemo(() => searchQuestions(query, 3), [query]);
  const qFirst = asksQuestion(query);
  // V84 (F-206 N6): alle Arten in einer Liste, beste Passung oben; Chip filtert nach Art
  const [chip, setChip] = useState<SearchChip>('all');
  const marked = useMemo(() => personMark(ws, query), [ws, query]);
  const ranked = useMemo(() => {
    const all: Ranked[] = [
      ...caseHits.map((hit) => ({ kind: 'case' as const, hit, sk: 'case' as const, title: hit.c.name, extra: hit.spaces.map((s) => s.name) })),
      ...panelHits.map((hit) => ({ kind: 'panel' as const, hit, sk: 'portal' as const, title: hit.panel.name, extra: [hit.area ?? '', hit.sphere ?? '', hit.scenario ?? '', ...tabNames(ws, hit)] })),
      ...projectHits.map((hit) => ({ kind: 'project' as const, hit, sk: hit.kind as SearchKind, title: projectHitTitle(hit), extra: projectHitExtra(hit), late: lateHit(hit) })),
      ...hits.map((hit) => ({ kind: 'bookmark' as const, hit, sk: 'source' as const, title: hit.bookmark.title || hostOf(hit.bookmark.url), extra: [hit.bookmark.url, hit.category ?? ''] })),
      ...noteHits.map((hit) =>
        hit.kind === 'view'
          ? { kind: 'note' as const, hit, sk: (isTaskSheet(hit.view) ? 'board' : 'view') as SearchKind, title: hit.view.name, extra: [] }
          : { kind: 'note' as const, hit, sk: 'note' as const, title: hit.title || NOTE_TEXT.untitled, extra: [hit.snippet ?? ''] },
      ),
      ...decisionHits.map((hit) => ({ kind: 'decision' as const, hit, sk: 'decision' as const, title: hit.title, extra: [hit.question ?? ''] })),
      ...docHits.map((hit) => ({ kind: 'doc' as const, hit, sk: 'doc' as const, title: hit.name, extra: hit.tags ?? [] })),
      ...qHits.map((hit) => ({ kind: 'question' as const, hit, sk: 'question' as const, title: hit.q, extra: [hit.entry.name, hit.entry.text] })),
      ...helpHits.map((hit) => ({ kind: 'help' as const, hit, sk: (hit.group === 'Begriffe' ? 'term' : 'function') as SearchKind, title: hit.name, extra: [hit.text] })),
    ];
    // V183 (S12): mit der Marke „@<Name>“ nur die Elemente dieser Person
    const pool = marked ? all.filter((x) => x.kind === 'project') : all;
    return rankHits(pool.map((x) => ({ ...x, kind: x.sk, item: x as Item })), marked ? marked.rest : query, qFirst).map((x) => ({ item: x.item, sk: x.sk, title: x.title }));
  }, [caseHits, panelHits, projectHits, hits, noteHits, docHits, helpHits, qHits, qFirst, query, ws, marked]);
  const counts = useMemo(() => chipCounts(ranked.map((r) => ({ kind: r.sk }))), [ranked]);
  const shownHits = useMemo(() => byChip(ranked.map((r) => ({ ...r, kind: r.sk })), chip), [ranked, chip]);
  // A525 (F-111): „12,5*4“ rechnet; ohne „=“ gehen eigene Inhalte vor, die genau so heißen (z. B. eine Notiz „1/2“).
  // A530: Treffer, die nur ungefähr passen, nicht mehr – „KW 3“ stand sonst unter fünf anderen.
  const calc = useMemo(() => datesOf(query, uiLang(), isoDay()) ?? timesOf(query, uiLang(), minuteNow()) ?? percentOf(query, uiLang()) ?? calcOf(query, uiLang()) ?? unitsOf(query, uiLang()), [query]);
  const calcLead = !!calc && (calc.forced || !shownHits.some((r) => r.item.kind !== 'help' && r.item.kind !== 'question' && titleSays(query, r.title)));
  const [copied, setCopied] = useState<'' | 'ok' | 'fail'>('');
  useEffect(() => setCopied(''), [query]);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(''), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);
  const items: Item[] = useMemo(
    () => [
      ...(calc && calcLead ? [{ kind: 'calc' as const, hit: calc }] : []),
      ...shownHits.map((r) => r.item),
      ...(calc && !calcLead ? [{ kind: 'calc' as const, hit: calc }] : []),
      // V181 (S6): auf dem Inside – mit der Tastatur erreichbar – in allen Projekten suchen
      ...(scope && query.trim() && (chip === 'all' || chip === 'projects' || chip === 'notes') ? [{ kind: 'wide' as const, hit: scope }] : []),
      // F-189: zuletzt immer „Im Web suchen“
      ...(props.onWebSearch && query.trim() ? [{ kind: 'web' as const, hit: query.trim() }] : []),
    ],
    [shownHits, query, props.onWebSearch, scope, chip, calc, calcLead],
  );
  const kindAt = (i: number): SearchKind | 'web' => shownHits[i - (calcLead ? 1 : 0)]?.sk ?? 'web';
  /** Treffer ohne „Im Web suchen“ (im gewählten Chip). */
  const found = shownHits.length;
  const show = open && query.trim() !== '';
  const cur = Math.min(sel, Math.max(items.length - 1, 0));

  useEffect(() => setSel(0), [query]);
  // V84: Feld geleert → Filter wieder „Alle“ (nicht beim Öffnen über „Notiz suchen …“ – da ändert sich der Text nicht)
  useEffect(() => {
    if (!query.trim()) setChip('all');
  }, [query]);

  /** V84 (N6): Chip wählen – Auswahl zurück auf den ersten Treffer, Ansage über role=status */
  const pickChip = (c: SearchChip) => {
    setChip(c);
    setSel(0);
    setOpen(true);
  };

  // V84 (N4/N6): „Notiz suchen …“ im Menü „Notizen & Aufgaben“ schickt esource:find – Suche mit Chip „Notizen“
  useEffect(() => {
    const onFind = (e: Event) => {
      const kind = (e as CustomEvent<{ kind?: string }>).detail?.kind;
      setChip(SEARCH_CHIPS.includes(kind as SearchChip) ? (kind as SearchChip) : 'all');
      setSel(0);
      pull(true);
    };
    window.addEventListener('esource:find', onFind);
    return () => window.removeEventListener('esource:find', onFind);
  }, []);

  // Gewählten Treffer sichtbar halten, wenn die Liste scrollt.
  useEffect(() => {
    if (!show) return;
    list.current?.querySelector<HTMLElement>(`#${CSS.escape(optId(cur))}`)?.scrollIntoView({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur, show]);

  // Strg/⌘+K oder „/“ (außerhalb von Eingabefeldern) springt ins Suchfeld.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) {
        e.preventDefault();
        pull(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Klick außerhalb schließt die Liste.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open]);

  const choose = (it: Item | undefined, help = false, swap = false, alt = false) => {
    if (!it) return;
    // A525 (F-111): Ergebnis in die Zwischenablage – Liste und Feld bleiben, die Meldung steht am Treffer
    if (it.kind === 'calc') {
      const fail = () => setCopied('fail');
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(it.hit.copy).then(() => setCopied('ok'), fail);
      else fail();
      return;
    }
    // V181 (S6): Begrenzung aufheben – Liste bleibt offen, neu gesucht wird von selbst
    if (it.kind === 'wide') {
      toggleShowAll();
      setSel(0);
      setOpen(true);
      return;
    }
    // V183 (S12): „Alles von …“ setzt die Marke „@<Name>“ – die Liste bleibt offen und zeigt nur ihre Elemente
    if (it.kind === 'project' && it.hit.kind === 'allOf') {
      setQuery(markOf(it.hit.person));
      setSel(0);
      setOpen(true);
      return;
    }
    setOpen(false);
    setChip('all');
    input.current?.blur();
    if (it.kind === 'project' && it.hit.kind === 'person') {
      setQuery('');
      props.onOpenPerson?.(it.hit.person.id);
    } else if (it.kind === 'web') {
      setQuery('');
      props.onWebSearch?.(it.hit);
    } else if (it.kind === 'case') {
      setQuery('');
      props.onPickCase?.(it.hit.c.id);
    } else if (it.kind === 'project') {
      setQuery('');
      props.onOpenProject?.(it.hit, alt);
    } else if (it.kind === 'panel') onShowPanel(it.hit.panel.id, it.hit.tabs[0]?.id);
    else if (it.kind === 'bookmark') onOpen(it.hit, swap);
    else if (it.kind === 'note') {
      setQuery('');
      props.onOpenNote?.(it.hit);
    } else if (it.kind === 'decision') {
      setQuery('');
      props.onOpenDecision?.(it.hit.id);
    } else if (it.kind === 'doc') {
      props.onOpenDoc?.(it.hit.id);
    }
    // F-186: Frage → Antwort in der Hilfe zeigen
    else if (it.kind === 'question') {
      setQuery('');
      onHelp(it.hit.entry.id);
    }
    // F-156: Funktion ausführen; Begriffe und Umschalt+Enter öffnen die Hilfe an dieser Stelle
    else {
      // Funktion oder Hilfe: Suchtext leeren, sonst steht „Tour“ o. Ä. danach noch im Feld
      setQuery('');
      if (help || !it.hit.run) onHelp(it.hit.id);
      else onRun(it.hit);
    }
  };

  const move = (to: number) => {
    const n = items.length;
    if (!n) return;
    setOpen(true);
    setSel(((to % n) + n) % n);
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    // V183 (S12): Rückschritt direkt hinter der Marke „@<Name>“ nimmt sie ganz weg
    if (e.key === 'Backspace' && e.currentTarget.selectionStart === e.currentTarget.selectionEnd) {
      const next = dropMark(ws, query, e.currentTarget.selectionStart ?? -1);
      if (next !== null) {
        e.preventDefault();
        setQuery(next);
        return;
      }
    }
    const n = items.length;
    // V84 (N6): Strg/⌃+←/→ wechselt den Chip (ohne Strg bleiben ←/→ im Text)
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.ctrlKey && !e.altKey && !e.metaKey && query.trim()) {
      e.preventDefault();
      pickChip(chipStep(chip, e.key === 'ArrowRight' ? 1 : -1, counts));
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        // Liste zu: erst öffnen, Auswahl bleibt auf dem ersten Treffer
        if (!show) setOpen(true);
        else move(cur + 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (!show) setOpen(true);
        else move(cur - 1);
        break;
      case 'PageDown':
        if (show && n) {
          e.preventDefault();
          setSel(Math.min(cur + 5, n - 1));
        }
        break;
      case 'PageUp':
        if (show && n) {
          e.preventDefault();
          setSel(Math.max(cur - 5, 0));
        }
        break;
      case 'Home':
      case 'End':
        // Pos1/Ende bewegen den Cursor im Text; mit Alt springen sie in der Liste.
        if (show && n && e.altKey) {
          e.preventDefault();
          setSel(e.key === 'Home' ? 0 : n - 1);
        }
        break;
      case 'Enter':
        if (show && items[cur]) {
          e.preventDefault();
          choose(items[cur], e.shiftKey, e.ctrlKey || e.metaKey, e.altKey);
        }
        break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        e.nativeEvent.stopImmediatePropagation();
        if (show) setOpen(false);
        else if (query) setQuery('');
        else if (chip !== 'all') setChip('all');
        else {
          // V228: Lasche wieder einschieben, Fokus zurück auf die Lasche
          setOpen(false);
          setHover(false);
          tag.current?.focus();
        }
        break;
      case 'Tab':
        setOpen(false);
        break;
    }
  };

  const status = !query.trim()
    ? ''
    : `${marked ? `${PROJECT_SEARCH_TEXT.mark(marked.person.name)}. ` : ''}${chip === 'all' ? '' : `${SEARCH_TEXT.filter(SEARCH_TEXT.chips[chip])} `}${
        calc ? `${CALC_TEXT.say(calc.sum, calc.shown)} ${copied ? CALC_TEXT[copied] : ''} ` : ''
      }${
        found === 0
          ? calc
            ? ''
            : `${SEARCH_ROW_TEXT.none}${props.onWebSearch ? SEARCH_ROW_TEXT.noneWeb : ''}`
          : `${SEARCH_TEXT.countLine(counts)}${SEARCH_ROW_TEXT.best(helpHits.length > 0)}`
      }`;

  const option = (i: number, label: string, children: ReactNode, title?: string, k: SearchKind | 'web' = 'web') => (
    <li
      key={optId(i)}
      id={optId(i)}
      role="option"
      aria-selected={i === cur}
      aria-label={label}
      className={`search__hit search__hit--${k}${i === cur ? ' is-sel' : ''}`}
      title={title}
      // Maus wählt nur bei echter Bewegung, damit ein ruhender Zeiger die Tastatur-Auswahl nicht überschreibt.
      onMouseMove={() => i !== cur && setSel(i)}
      // Mausklick darf den Fokus nicht aus dem Feld nehmen.
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => choose(items[i], e.shiftKey, e.ctrlKey || e.metaKey, e.altKey)}
    >
      {children}
    </li>
  );

  /** V84 (N6): Art-Kennung – Wort am Treffer (Symbol steht vorn im Titel, farbige Kante über die Klasse) */
  const kindTag = (k: SearchKind) => (
    <span className="search__kind" aria-hidden="true">
      {SEARCH_TEXT.kind[k]}
    </span>
  );

  const renderItem = (it: Item, i: number): ReactNode => {
    const k = kindAt(i);
    const opt = (label: string, children: ReactNode, title?: string) => option(i, label, children, title, k);
    switch (it.kind) {
      case 'question': {
        const h = it.hit;
        return opt(
          QUESTION_TEXT.option(h),
          <>
            <span className="search__title">
              <Icon name={helpIcon(h.entry.id)} className="icon search__icon" />
              {h.q}
              {kindTag('question')}
            </span>
            <span className="search__where">
              <span className="search__help-text">{h.entry.text}</span>
              <span className="search__cat">{QUESTION_TEXT.hint}</span>
            </span>
          </>,
          h.entry.text,
        );
      }
      case 'case': {
        const h = it.hit;
        return opt(
          CASE_TEXT.searchHitOf(h.c.name, h.spaces.map((s) => s.name).join(', ')),
          <>
            <span className="search__title">
              <Dot color={h.c.color} /> {h.c.name}
              {kindTag('case')}
            </span>
            <span className="search__where">
              <span className="search__cat">
                {h.spaces.length ? `${h.spaces.map((s) => s.name).join(', ')} · ` : ''}{CASE_TEXT.searchHit}
              </span>
            </span>
          </>,
          CASE_TEXT.caseTerm,
        );
      }
      case 'panel': {
        const h = it.hit;
        const names = tabNames(ws, h);
        return opt(
          SEARCH_ROW_TEXT.portalSay(h.panel.name, h.tabs.length ? names : [], h.area ?? '', h.scenario ?? ''),
          <>
            <span className="search__title">
              <Icon name="portal" className="icon search__icon" />
              {h.panel.name}
              {/* Über einen offenen Tab gefunden: diesen nennen (Klick zeigt ihn) */}
              {h.tabs.length > 0 && (
                <span className="search__tab">
                  {names.slice(0, 2).join(', ')}
                  {names.length > 2 ? ` +${names.length - 2}` : ''}
                </span>
              )}
              {kindTag('portal')}
            </span>
            <span className="search__where">
              {h.area && <span className="search__panel">{h.area}</span>}
              {[h.sphere, h.scenario].filter(Boolean).map((x) => (
                <span key={x} className="search__cat">
                  {x}
                </span>
              ))}
              <span className="search__host">
                {SEARCH_ROW_TEXT.tabs(h.panel.tabs.length)}
              </span>
            </span>
          </>,
        );
      }
      case 'bookmark': {
        const h = it.hit;
        const out = opensOutside(ws, h.bookmark.url);
        const where = out ? `↗︎ ${HOW_NAME[launchHow]}` : h.panel ? h.panel.name : SEARCH_ROW_TEXT.libraryTo(activeName ?? null);
        const title = h.bookmark.title || hostOf(h.bookmark.url);
        const opens = out ? `${HOW_IN[launchHow]}, ${SEARCH_ROW_TEXT.ctrlEnter(HOW_IN[launchHow === 'tab' ? 'window' : 'tab'])}` : h.panel ? SEARCH_ROW_TEXT.inPortal(h.panel.name) : (activeName ?? SEARCH_ROW_TEXT.activePortal);
        return opt(
          SEARCH_ROW_TEXT.sourceSay(title, opens, h.category ?? ''),
          <>
            <span className="search__title">
              <Icon name={out ? 'launcher' : 'source'} className="icon search__icon" />
              <SiteIcon url={h.bookmark.url} size={14} on={display.favicons} />
              {title}
              {kindTag('source')}
            </span>
            <span className="search__where">
              <span className={out ? 'search__panel search__out' : 'search__panel'}>{where}</span>
              {h.category && <span className="search__cat">{h.category}</span>}
              <span className="search__host">{hostOf(h.bookmark.url)}</span>
            </span>
          </>,
          out ? `${h.bookmark.url}\n${SEARCH_ROW_TEXT.noEmbed(HOW_NAME[launchHow === 'tab' ? 'window' : 'tab'])}` : h.bookmark.url,
        );
      }
      case 'doc': {
        const d = it.hit;
        const kind = DOC_TEXT.kinds[d.kind] ?? '';
        return opt(
          DOC_TEXT.searchLabel(d.name, kind),
          <>
            <span className="search__title">
              <span className="search__icon">
                <DocKindIcon ws={ws} kind={d.kind} size={16} />
              </span>
              {d.name}
              {kindTag('doc')}
            </span>
            <span className="search__where">
              <span className="search__panel">{DOC_TEXT.searchWhere(kind, sizeText(d.size))}</span>
              {snippetOf(docText(d.id) ?? '', query) && <span className="search__snip">{snippetOf(docText(d.id) ?? '', query)}</span>}
            </span>
          </>,
        );
      }
      case 'decision': {
        const d = it.hit;
        const where = DECISION_TEXT.searchWhere(ws.projects?.find((x) => x.id === d.projectId)?.name);
        const state = DECISION_TEXT.states[d.state] ?? '';
        return opt(
          DECISION_TEXT.searchLabel(d.title, state, where),
          <>
            <span className="search__title">
              <Icon name="sliders" className="icon search__icon" />
              {d.title}
              {kindTag('decision')}
            </span>
            <span className="search__where">
              <span className="search__panel">{where}</span>
              <span className="search__cat">{state}</span>
            </span>
          </>,
        );
      }
      case 'note': {
        const h = it.hit;
        const ref = h.kind === 'note' ? { note: h.note.id } : { view: h.view.id };
        const shown = tabShowing(ws, ref);
        // F-206 Schritt 3: Notes öffnen im Pad (alte Notiz-Tabs bis zum Umstieg noch im Portal)
        const inPad = shown ? null : padShowing(ws, ref);
        const where = shown
          ? `${ws.panels.find((p) => p.id === shown.panel)?.name ?? ''} · ${NOTE_TEXT.searchShown}`
          : inPad
            ? `${PAD_TEXT.searchPad(No.viewById(ws, inPad.sheet)?.name ?? '')} · ${NOTE_TEXT.searchShown}`
            : PAD_TEXT.searchToPad;
        if (h.kind === 'view') {
          const kind = VIEW_BASE[h.view.kind];
          return opt(
            NOTE_TEXT.searchView(h.view.name, kind, where),
            <>
              <span className="search__title">
                <Icon name={h.view.kind === 'eisenhower' ? 'matrix' : h.view.kind === 'block' ? 'note' : h.view.kind} className="icon search__icon" />
                {h.view.name}
                {kindTag(isTaskSheet(h.view) ? 'board' : 'view')}
              </span>
              <span className="search__where">
                <span className="search__panel">{where}</span>
                <span className="search__cat">{kind}</span>
              </span>
            </>,
          );
        }
        const state = NOTE_TEXT.states[stateOf(ws, h.note).state] ?? '';
        return opt(
          NOTE_TEXT.searchNote(h.title || NOTE_TEXT.untitled, state, where),
          <>
            <span className="search__title">
              <Icon name="note" className="icon search__icon" />
              {h.title || NOTE_TEXT.untitled}
              {kindTag('note')}
            </span>
            <span className="search__where">
              <span className="search__panel">{where}</span>
              <span className="search__cat">{state}</span>
              {h.snippet && <span className="search__host">{h.snippet}</span>}
            </span>
          </>,
        );
      }
      case 'help': {
        const h = it.hit;
        const does = SEARCH_ROW_TEXT.helpDoes(!!h.run);
        // V175 (F-157 B3): in der Suche nur der Hinweis „mit Bild“ – das Bild selbst steht in der Hilfe
        const withPic = h.group === 'Begriffe' && !!picFor(h.name);
        return opt(
          `${h.group === 'Begriffe' ? SEARCH_ROW_TEXT.term : SEARCH_ROW_TEXT.function} ${h.name}${h.keys ? SEARCH_ROW_TEXT.keys(h.keys) : ''}${withPic ? `, ${PIC_TEXT.withPic}` : ''}: ${h.text} ${does}.`,
          <>
            <span className="search__title">
              <Icon name={helpIcon(h.id)} className="icon search__icon" />
              {h.name}
              {h.keys && <kbd className="search__kbd">{h.keys}</kbd>}
              {kindTag(k as SearchKind)}
            </span>
            <span className="search__where">
              <span className="search__help-text">{h.text}</span>
              <span className="search__cat">
                {withPic && `${PIC_TEXT.withPic} · `}
                {SEARCH_ROW_TEXT.helpKeys(!!h.run)}
              </span>
            </span>
          </>,
          h.text,
        );
      }
      case 'project': {
        // V183: gemeinsame Darstellung mit dem Projekt-Suchfeld (projectHitView.tsx)
        const v = projectHitView(ws, it.hit, { day: dayOf(Date.now()) });
        return opt(v.label, v.body);
      }
      case 'wide':
        return opt(
          `${PROJECT_SEARCH_TEXT.wide((projectById(ws, it.hit)?.name ?? ''))}.`,
          <span className="search__title">
            <Icon name="project" className="icon search__icon" />
            {PROJECT_SEARCH_TEXT.wide((projectById(ws, it.hit)?.name ?? ''))}
          </span>,
        );
      case 'calc':
        return opt(
          CALC_TEXT.say(it.hit.sum, it.hit.shown),
          <>
            <span className="search__title">
              <Icon name="calc" className="icon search__icon" />
              {it.hit.shown}
              <span className="search__cat">{copied ? CALC_TEXT[copied] : CALC_TEXT.hint}</span>
            </span>
            <span className="search__where">
              <span className="search__host search__sum">{it.hit.sum} =</span>
            </span>
          </>,
        );
      case 'web':
        return opt(
          `${WEB_TEXT.searchFor(it.hit, props.engineName ?? 'Google')}. ${SEARCH_ROW_TEXT.webSay}`,
          <span className="search__title">
            <Icon name="search" className="icon search__icon" />
            {WEB_TEXT.searchFor(it.hit, props.engineName ?? 'Google')}
            <span className="search__cat">{SEARCH_ROW_TEXT.ownWindow}</span>
          </span>,
        );
    }
  };

  return (
    <div
      ref={box}
      className={`search-tab${out ? ' is-out' : ''}${show ? ' is-list' : ''}`}
      onPointerEnter={(e) => e.pointerType === 'mouse' && onHover(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && onHover(false)}
    >
      <div className="search-tab__clip">
        <div className="search-tab__sled">
      <div
        className="search"
        id={`${uid}-panel`}
        onFocus={() => setFocusIn(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setFocusIn(false)}
      >
      <input
        ref={input}
        className="search__input"
        type="search"
        value={query}
        placeholder={chip === 'all' ? SEARCH_ROW_TEXT.placeholder : SEARCH_TEXT.placeholder(SEARCH_TEXT.chips[chip])}
        title={SEARCH_ROW_TEXT.title}
        aria-label={SEARCH_ROW_TEXT.label}
        aria-describedby={`${uid}-help`}
        role="combobox"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-expanded={show}
        aria-controls={show ? listId : undefined}
        aria-activedescendant={show && items[cur] ? optId(cur) : undefined}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      <span id={`${uid}-help`} className="sr-only">
        {SEARCH_ROW_TEXT.help}
      </span>
      {/* Ansage für Bildschirmleser, wie viele Treffer es gibt */}
      <span className="sr-only" role="status" aria-live="polite">
        {show ? status : ''}
      </span>
      {show && (
        <ul className="search__list" id={listId} role="listbox" aria-label={FIXED_TEXT.searchHits} ref={list}>
          {/* V84 (N6): Chip-Zeile – Filter nach Art mit Trefferzahl; Tastatur Strg/⌃+←/→ im Feld (Ansage über role=status),
              darum hier nur für die Maus (Fokus bleibt im Feld) */}
          <li className="search__chips" role="presentation" aria-hidden="true">
            {SEARCH_CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                tabIndex={-1}
                className={`search__chip search__chip--${c}${c === chip ? ' is-on' : ''}`}
                disabled={c !== 'all' && counts[c] === 0}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pickChip(c)}
                title={SEARCH_TEXT.chipTitle}
              >
                {SEARCH_TEXT.chips[c]} <span className="search__chip-n">{counts[c]}</span>
              </button>
            ))}
            {/* V117 (Inside, PD5): auf einem gebundenen Desk Notizen nur des gezeigten Projekts */}
            <ScopeNote ws={ws} className="search__scope" />
          </li>
          {found === 0 && !calc && (
            <li className="search__empty" role="presentation">
              {chip === 'all' || counts.all === 0 ? SEARCH_ROW_TEXT.none : SEARCH_TEXT.noneIn(SEARCH_TEXT.chips[chip], counts.all)}
            </li>
          )}
          {items.map((it, i) => (
            <Fragment key={optId(i)}>
              {/* „Im Web suchen“ immer unten, abgesetzt */}
              {it.kind === 'web' && found > 0 && <li className="search__sep" role="presentation" />}
              {renderItem(it, i)}
            </Fragment>
          ))}
          {hits.length >= SEARCH_MAX && (
            <li className="search__empty" role="presentation">
              {FIXED_TEXT.searchMax(SEARCH_MAX)}
            </li>
          )}
        </ul>
      )}
    </div>
          {/* V228 (Enrico 09:35): Öse am rechten Ende des Felds, der Schlüsselring geht hindurch */}
          <span className="search-tab__hole" aria-hidden="true" />
          <span className="search-tab__ring" aria-hidden="true" />
          {/* Die Lasche hängt am rechten Ende des Felds; Ziehen nach unten, Klick, Hovern oder Enter zieht das Feld aus der Leiste */}
          <button
            ref={tag}
            type="button"
            className="search-tab__tag"
            tabIndex={out ? -1 : 0}
            aria-label={SEARCH_TEXT.tagLabel}
            aria-description={SEARCH_TEXT.tagHint}
            aria-expanded={out}
            aria-controls={`${uid}-panel`}
            aria-keyshortcuts="Control+K Meta+K /"
            onClick={() => pull()}
            onPointerDown={(e) => {
              dragY.current = e.clientY;
              e.currentTarget.setPointerCapture?.(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (dragY.current !== null && e.clientY - dragY.current > 14) {
                dragY.current = null;
                pull();
              }
            }}
            onPointerUp={() => (dragY.current = null)}
          >
            <span className="search-tab__text" aria-hidden="true">
              {SEARCH_TEXT.tag}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
