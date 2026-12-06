/**
 * V181 (F-141 / F-118, Entscheidungs-Doc „V181 – Projekte in der Suche“, Option B, S1–S10 wie Vorschlag):
 * Die zentrale Suche findet Projekte und ihre Teile – Projekt, Vorgang (mit PSP-Code), Register-Eintrag (Risiko,
 * Änderung, Anforderung, Stakeholder, Beschaffung, Protokoll), Formular bzw. Dokument aus dem Inhalt und eigene
 * Abkürzungen aus 17.1 – und sagt, wohin ein Treffer führt. Vorbild Trello (Boards und Karten in einer Suche, jede
 * Karte nennt ihr Board); Projektlisten aus MS Project/iTaskX. Reine Funktionen, Test `projectSearch.test.ts`.
 */
import type { FormDef, FormSource, Note, NoteType, Person, Project, Workspace } from './types';
import { personById, personsOf, openCount, awayState } from './persons';
import { isTask, projectsOf } from './projects';
import { isEmptyNote, notesOf, plainText, titleOf } from './notes';
import { pspTree, type PspNode } from './psp';
import { contentsNames, type ContentsView } from './contents';
import { ABBREV_BASE, ownAbbrevs } from './abbrevs';
import * as Fk from './formKit';
import { fold } from './searchRank';
import { ENTRY_KIND_TEXT } from './terms';

export type ProjectHit =
  | { kind: 'project'; project: Project }
  | { kind: 'task'; project: Project; note: Note; code: string }
  | { kind: 'entry'; project: Project; note: Note }
  | { kind: 'form'; project: Project; id: string; name: string; chapter: string; view?: ContentsView }
  | { kind: 'abbrev'; project: Project; code: string; meaning: string; row?: string }
  /** V183 (Doc „V183 – Personen in der Projekt-Suche“, Option C, S3/S5/S13): Person, Team oder Rolle aus dem Cockpit „Personen“ – eine Zeile je Person, mit den Projekten, in denen sie vorkommt. */
  | { kind: 'person'; project: Project | null; person: Person; projects: Project[] }
  /** V183 (S6/S7): Zeile eines Projektformulars (Rolle 6.2, Stakeholder 4, Ziel, Phase, DKI, Lessons Learned …); `also` = weitere Formulare mit derselben Zeile (z. B. Umfeld-Portfolio). */
  | { kind: 'row'; project: Project; form: string; formName: string; chapter: string; source: FormSource; rowId: string; title: string; text: string; also: string[] }
  /** V183 (S12): „Alles von „<Person>“ zeigen (n)“ – setzt die Marke „@<Name>“. */
  | { kind: 'allOf'; project: Project | null; person: Person; count: number };

export const PROJECT_SEARCH_MAX = 80;
/** V183: höchstens so viele Formularzeilen je Projekt (sonst verdrängen sie bei kurzen Wörtern alles andere). */
export const ROWS_PER_PROJECT = 12;
/** Formular „17.1 Abkürzungsverzeichnis/Glossar“ (F-243). */
export const ABBREV_FORM = 'abbrevs';

/** S8: abgeschlossene und abgebrochene Projekte zählen als „spät“ – ihre Treffer stehen unten. */
export const endedProject = (p: Project): boolean => p.state === 'done' || p.state === 'stopped';

/** Projekt und alle Unterprojekte (S6: Begrenzung auf das gezeigte Projekt eines Insides). */
export function projectFamily(ws: Workspace, id: string): Project[] {
  const all = projectsOf(ws);
  const out: Project[] = [];
  const add = (pid: string) => {
    const p = all.find((x) => x.id === pid);
    if (!p || out.includes(p)) return;
    out.push(p);
    for (const c of all) if (c.parent === pid) add(c.id);
  };
  add(id);
  return out;
}

/** PSP-Codes der eigenen Vorgänge eines Projekts (Id → Code wie im PSP, mit Präfix). */
export function pspCodes(ws: Workspace, p: Project): Map<string, string> {
  const m = new Map<string, string>();
  const walk = (ns: readonly PspNode[]) => {
    for (const n of ns) {
      if (n.kind === 'task' && n.owner === p.id) m.set(n.id, n.code);
      walk(n.children);
    }
  };
  walk(pspTree(ws, p.id));
  return m;
}

/** V183 (S6): Formulare, deren Zeilen die Suche nicht eigens zeigt – Ressourcen (10) und Einsatz sind Personen-Treffer bzw. „Alles von …“, 17.1 hat eigene Kürzel-Treffer (S9). */
const ROW_SKIP: readonly FormSource[] = ['persons', 'uses', 'abbrevs'];
/** Spalten, deren Wert als Titel einer Formularzeile taugt (in dieser Reihenfolge). */
const TITLE_KEYS = ['name', 'title', 'content', 'what', 'task', 'text', 'meaning'];
const PERSON_KIND: Record<Person['kind'], string> = { person: 'Person', team: 'Team', role: 'Rolle', assistant: 'Assistent' };
export const personKindOf = (p: Pick<Person, 'kind'>): string => PERSON_KIND[p.kind] ?? 'Person';

/** Lesbarer Text einer Zelle (Auswahl als Beschriftung, Person als Name); Zahlen, Daten und Verweise auf Ziele/Phasen zählen nicht. */
function cellText(ws: Workspace, c: Fk.FormCol, v: Fk.CellValue): string {
  if (typeof v !== 'string' || !v.trim()) return '';
  if (c.kind === 'person') return personById(ws, v)?.name ?? v;
  if (c.kind === 'date' || c.kind === 'goal' || c.kind === 'phase' || c.kind === 'role') return '';
  if (c.options) return c.options.find((o) => o.v === v)?.label ?? v;
  return v;
}

type RowInfo = { project: Project; form: FormDef; rowId: string; title: string; text: string; persons: string[]; also: string[] };
/**
 * V183 (S6/S7): alle Zeilen aller Formulare eines Projekts – ohne Zeilen, die selbst ein Vorgang bzw. Register-Eintrag
 * sind (die stehen schon als Vorgang/Eintrag da, S4 V181). Gleiche Quelle und Zeile in mehreren Formularen = eine Zeile;
 * das erste Formular (Tabelle vor Grafik) ist das Ziel, die anderen stehen in `also`.
 */
export function projectRows(ws: Workspace, p: Project): RowInfo[] {
  const out: RowInfo[] = [];
  const seen = new Map<string, RowInfo>();
  const forms = Fk.templateOf(ws, p).forms;
  const order = [...forms.filter((f) => f.layout === 'table' || f.layout === 'record' || f.layout === 'fields'), ...forms.filter((f) => !(f.layout === 'table' || f.layout === 'record' || f.layout === 'fields'))];
  for (const f of order) {
    if (ROW_SKIP.includes(f.source)) continue;
    const tabular = f.layout === 'table' || f.layout === 'record' || f.layout === 'fields';
    let rows: Fk.FormRow[];
    try {
      rows = Fk.rowsOf(ws, p.id, f);
    } catch {
      continue;
    }
    for (const r of rows) {
      if (r.note && r.note === r.id) continue;
      const key = `${f.source}|${r.id}`;
      const had = seen.get(key);
      if (had) {
        if (!had.also.includes(f.name) && had.form.name !== f.name) had.also.push(f.name);
        continue;
      }
      if (!tabular) continue; // nur Grafik: kein eigenes Ziel – kommt als „auch in …“ zu einer Tabelle
      const cols = Fk.columnsOf(p, f);
      const texts: { key: string; t: string }[] = [];
      const persons: string[] = [];
      // V269: auch das zweite Feld einer Zelle (z. B. Phasenziel unter dem Schwerpunkt) ist durchsuchbar
      for (const c of cols.flatMap((x): Fk.FormCol[] => [x, ...(x.join ?? [])])) {
        const v = Fk.cellValue(ws, p.id, f, r.id, c.key);
        if (c.kind === 'person' && typeof v === 'string' && v && personById(ws, v)) persons.push(v);
        const t = cellText(ws, c, v);
        if (t) texts.push({ key: c.key, t });
      }
      if (r.person && !persons.includes(r.person)) persons.push(r.person);
      if (!texts.length && !persons.length) continue;
      const main = TITLE_KEYS.map((k) => texts.find((x) => x.key === k)).find(Boolean) ?? texts[0];
      const code = texts.find((x) => x.key === 'code');
      const title = [code && code !== main ? code.t : '', main?.t ?? ''].filter(Boolean).join(' ') || f.name;
      const info: RowInfo = { project: p, form: f, rowId: r.id, title, text: texts.map((x) => x.t).join(' '), persons, also: [] };
      seen.set(key, info);
      out.push(info);
    }
  }
  return out;
}

/**
 * V183 (Formularzeilen): kurze Suchwörter (bis 3 Zeichen) müssen ein Wort beginnen – „AG“ trifft „AG-Anteil“, nicht „Tage“;
 * längere dürfen mitten im Wort stehen, wegen der deutschen Zusammensetzungen („Schornsteinfeger“ in „Bezirksschornsteinfeger“).
 */
export function hasWordStart(words: readonly string[], ...parts: (string | undefined)[]): boolean {
  const hay = fold(parts.filter(Boolean).join(' '));
  const ws = hay.split(/[\s\-–/·.,:;()„“"'+&]+/).filter(Boolean);
  return words.every((w) => (w.length > 3 ? hay.includes(w) : ws.some((x) => x.startsWith(w))));
}

/** Personen, die in einem der Projekte vorkommen (Formular 10 Ressourcen). */
function personsIn(ws: Workspace, list: readonly Project[]): Map<string, Project[]> {
  const m = new Map<string, Project[]>();
  for (const p of list) for (const id of Fk.projectPersons(ws, p.id)) m.set(id, [...(m.get(id) ?? []), p]);
  return m;
}

/** V183 (S12): Ist der Vorgang bzw. Eintrag mit der Person verbunden (zuständig, delegiert, Einsatz, Risikoeigner, beantragt von)? */
export function noteOfPerson(n: Note, id: string): boolean {
  return n.assignee === id || n.delegated?.person === id || !!n.use?.some((u) => u.person === id) || n.risk?.owner === id || n.change?.by === id;
}

/**
 * V183 (S12): Marke „@<Name>“ am Anfang der Eingabe – längster passender Personenname (Groß/klein und Akzente egal).
 * Gibt Person und den Rest der Eingabe zurück; null, wenn keine Person passt.
 */
export function personMark(ws: Workspace, query: string): { person: Person; rest: string } | null {
  const t = query.replace(/^\s+/, '');
  if (!t.startsWith('@')) return null;
  const body = fold(t.slice(1));
  let best: Person | null = null;
  for (const p of personsOf(ws)) {
    const n = fold(p.name);
    if (n && (body === n || body.startsWith(`${n} `)) && (!best || n.length > fold(best.name).length)) best = p;
  }
  return best ? { person: best, rest: body.slice(fold(best.name).length).trim() } : null;
}
/** Text der Marke für das Suchfeld (mit Leerzeichen dahinter). */
export const markOf = (p: Pick<Person, 'name'>): string => `@${p.name} `;
/** V183 (S12): Rückschritt direkt hinter der Marke nimmt sie ganz weg – liefert den neuen Text oder null. */
export function dropMark(ws: Workspace, value: string, caret: number): string | null {
  const m = personMark(ws, value);
  if (!m) return null;
  const lead = value.length - value.replace(/^\s+/, '').length;
  const end = lead + 1 + m.person.name.length;
  if (caret !== end && caret !== end + 1) return null;
  return value.slice(Math.min(value.length, end + 1)).replace(/^\s+/, '');
}

/** V183 (S13): Zusatz einer Person – offene Aufgaben und Abwesenheit (wie im Cockpit „Personen“). */
export function personState(ws: Workspace, p: Person, day: string): { open: number; awayTo?: string; awayFrom?: string } {
  const a = awayState(p, day);
  return { open: openCount(ws, p.id), ...(a.now ? { awayTo: a.now.to } : {}), ...(a.next ? { awayFrom: a.next.from } : {}) };
}

/**
 * Treffer in Projekten. `scope` (S6) = nur dieses Projekt mit Unterprojekten. Alle Wörter müssen vorkommen
 * (Groß/klein und Akzente egal). Reihenfolge je Projekt: Projekt, Vorgänge, Einträge, Formulare, Abkürzungen;
 * Projekte mit Zustand „abgeschlossen“/„abgebrochen“ nach den anderen (S8). Sortiert nach Passung wird in der Suche.
 */
export function searchProjects(ws: Workspace, query: string, opts: { scope?: string; max?: number; day?: string } = {}): ProjectHit[] {
  // V183 (S12): „@<Name>“ am Anfang = nur Elemente dieser Person, der Rest filtert weiter
  const mark = personMark(ws, query);
  const q = fold(mark ? mark.rest : query);
  const words = q.split(' ').filter(Boolean);
  if (!words.length && !mark) return [];
  const has = (...parts: (string | undefined)[]) => {
    const hay = fold(parts.filter(Boolean).join(' '));
    return words.every((w) => hay.includes(w));
  };
  const list = opts.scope ? projectFamily(ws, opts.scope) : projectsOf(ws);
  const ordered = [...list.filter((p) => !endedProject(p)), ...list.filter(endedProject)];
  const notes = notesOf(ws);
  const out: ProjectHit[] = [];
  const who = mark?.person.id;
  // S3/S14: Personen ganz oben – eine Zeile je Person; auf dem Inside (S6) nur Personen dieses Projekts
  const inProjects = personsIn(ws, ordered);
  if (!mark) {
    for (const pn of personsOf(ws)) {
      const ps = inProjects.get(pn.id) ?? [];
      if (opts.scope && !ps.length) continue;
      const members = (pn.members ?? []).map((id) => personById(ws, id)?.name ?? '');
      if (!has(pn.name, personKindOf(pn), pn.org, pn.qual, ...members)) continue;
      out.push({ kind: 'person', project: ps[0] ?? null, person: pn, projects: ps });
      const n = byPersonCount(ws, ordered, pn.id);
      if (n) out.push({ kind: 'allOf', project: ps[0] ?? null, person: pn, count: n });
    }
  }
  for (const p of ordered) {
    if (!mark && has(p.name, p.psp?.prefix, p.brief?.goal)) out.push({ kind: 'project', project: p });
    const own = notes.filter((n) => n.project === p.id && !isEmptyNote(ws, n) && (!who || noteOfPerson(n, who)));
    if (own.length) {
      const codes = pspCodes(ws, p);
      // S4: Vorgänge nur einmal – als Vorgang (nicht zusätzlich als Notiz); archivierte nach den offenen
      const live = [...own.filter((n) => n.state !== 'archived'), ...own.filter((n) => n.state === 'archived')];
      for (const n of live) {
        const code = codes.get(n.id) ?? '';
        if (!has(titleOf(n), plainText(n.text), code, ...(n.tags ?? []))) continue;
        out.push(isTask(n) ? { kind: 'task', project: p, note: n, code } : { kind: 'entry', project: p, note: n });
      }
    }
    // V183 (S6/S7): jede Zeile jedes Formulars (Rollen, Stakeholder, Ziele, Umfeld-Portfolio …)
    let rowsHere = 0;
    for (const r of projectRows(ws, p)) {
      if (who && !r.persons.includes(who)) continue;
      // Wortanfänge statt beliebiger Teile: „AG“ trifft „AG-Anteil“, nicht „Tage“
      if (!hasWordStart(words, r.text, r.form.name)) continue;
      if (++rowsHere > ROWS_PER_PROJECT) break;
      out.push({ kind: 'row', project: p, form: r.form.id, formName: r.form.name, chapter: r.form.chapter, source: r.form.source, rowId: r.rowId, title: r.title, text: r.text, also: r.also });
    }
    if (mark) continue;
    for (const c of contentsNames(ws, p)) if (has(c.chapter, c.name)) out.push({ kind: 'form', project: p, id: c.id, name: c.name, chapter: c.chapter, ...(c.view ? { view: c.view } : {}) });
    // S9: Kürzel nur bei genauer Eingabe (ein Wort) – eigene Einträge je Projekt, die Grundliste nur einmal
    if (words.length === 1) {
      // A9: ein Kürzel kann mehrere Zeilen (Bedeutungen) haben – jede ist ein Treffer
      for (const a of ownAbbrevs(p)) if (fold(a.code) === q) out.push({ kind: 'abbrev', project: p, code: a.code, meaning: a.meaning ?? '', row: a.id });
    }
  }
  if (!mark && words.length === 1 && !out.some((h) => h.kind === 'abbrev')) {
    const base = Object.entries(ABBREV_BASE).find(([k]) => fold(k) === q);
    const p = ordered[0];
    if (base && p && (opts.scope || ordered.length === 1)) out.push({ kind: 'abbrev', project: p, code: base[0], meaning: base[1] });
  }
  return out.slice(0, opts.max ?? PROJECT_SEARCH_MAX);
}

/** V183 (S12): Zahl der Elemente einer Person in den Projekten (Vorgänge, Einträge, Formularzeilen). */
export function byPersonCount(ws: Workspace, list: readonly Project[], id: string): number {
  let n = 0;
  const ids = new Set(list.map((p) => p.id));
  for (const x of notesOf(ws)) if (x.project && ids.has(x.project) && !isEmptyNote(ws, x) && noteOfPerson(x, id)) n++;
  for (const p of list) for (const r of projectRows(ws, p)) if (r.persons.includes(id)) n++;
  return n;
}

/** Treffer steht unten (S8): Projekt abgeschlossen/abgebrochen oder Eintrag archiviert. */
export function lateHit(h: ProjectHit): boolean {
  if (h.kind === 'person' || h.kind === 'allOf') return false;
  return endedProject(h.project) || ((h.kind === 'task' || h.kind === 'entry') && h.note.state === 'archived');
}

/** Wohin ein Treffer im Projekt führt (S5): Ansicht, Formular und Zeile bzw. Notiz zum Hervorheben. */
export type ProjectTarget = { project: string; view?: string; form?: string; row?: string; note?: string; code?: string };
/** Formular 10 „Ressourcen“ (S4: Person aus dem Projekt-Suchfeld). */
export const PERSONS_FORM = 'persons';

/** Ziel eines Treffers. Person (ohne `inProject`) und „Alles von …“ haben kein Ziel im Projekt → null. */
export function targetOf(ws: Workspace, h: ProjectHit, inProject?: string): ProjectTarget | null {
  if (h.kind === 'person') {
    const p = inProject ? h.projects.find((x) => x.id === inProject) : undefined;
    return p ? { project: p.id, form: PERSONS_FORM, row: h.person.id } : null;
  }
  if (h.kind === 'allOf') return null;
  const project = h.project.id;
  switch (h.kind) {
    case 'row':
      return { project, form: h.form, row: h.rowId };
    case 'project':
      return { project };
    case 'task':
      return { project, view: 'psp', note: h.note.id };
    case 'entry': {
      if (h.note.type === 'risk') return { project, view: 'risks', note: h.note.id };
      if (h.note.type === 'change') return { project, view: 'changes', note: h.note.id };
      const f = formOfNote(ws, h.project, h.note.id);
      return f ? { project, form: f.form, row: f.row } : { project, note: h.note.id };
    }
    case 'form':
      return h.view ? { project, view: h.view } : { project, form: h.id };
    case 'abbrev':
      return h.row ? { project, form: ABBREV_FORM, row: h.row } : { project, form: ABBREV_FORM, code: h.code };
  }
}

/** Erstes Formular der Vorlage, das die Notiz als Zeile führt (z. B. Beschaffung, Stakeholder). */
export function formOfNote(ws: Workspace, p: Project, noteId: string): { form: string; row: string } | null {
  for (const f of Fk.templateOf(ws, p).forms) {
    if (f.layout !== 'table' && f.layout !== 'record') continue;
    const r = Fk.rowsOf(ws, p.id, f).find((x) => x.note === noteId);
    if (r) return { form: f.id, row: r.id };
  }
  return null;
}

/** Art-Wort eines Register-Eintrags (S2). */
export const ENTRY_KIND: Record<NoteType, string> = ENTRY_KIND_TEXT.kind;
export const entryKindOf = (n: Pick<Note, 'type' | 'risk'>): string => (n.type === 'risk' && n.risk?.chance ? ENTRY_KIND_TEXT.chance : n.type ? ENTRY_KIND[n.type] : ENTRY_KIND_TEXT.task);
