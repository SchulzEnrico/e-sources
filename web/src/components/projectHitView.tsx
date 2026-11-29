import { ProjectLogo } from './FieldMedia';
/**
 * V183 (F-141, Doc „V183 – Personen in der Projekt-Suche“, Option C): Darstellung eines Projekt-Treffers – gemeinsam für
 * die zentrale Suche und das Projekt-Suchfeld im Project Desk (Leitsatz „weitestgehend gleicher Aufbau“).
 * Liefert Titel, Beiwerk (für die Passung), Ansage und die sichtbare Zeile.
 */
import type { ReactNode } from 'react';
import type { Workspace } from '../workspace/types';
import { type ProjectHit, entryKindOf, personKindOf, personState } from '../workspace/projectSearch';
import { PROJECT_SEARCH_TEXT, SEARCH_TEXT } from '../workspace/terms';
import { titleOf } from '../workspace/notes';
import { NOTE_TEXT } from '../workspace/terms';
import type { IconName } from '../workspace/icons';
import { Icon } from './Icon';

const P = PROJECT_SEARCH_TEXT;
/** 2026-12-21 → 21.12. */
const dm = (day: string) => `${day.slice(8, 10)}.${day.slice(5, 7)}.`;

/** Art-Wort einer Formularzeile: Rolle (6.2), Stakeholder (4), sonst der Name des Formulars. */
export function rowWord(h: Extract<ProjectHit, { kind: 'row' }>): string {
  return h.source === 'roles' ? P.role : h.source === 'stakeholders' ? P.stakeholder : h.formName;
}

export function projectHitTitle(h: ProjectHit): string {
  switch (h.kind) {
    case 'project':
      return h.project.name;
    case 'task':
    case 'entry':
      return titleOf(h.note) || NOTE_TEXT.untitled;
    case 'form':
      return h.chapter ? `${h.chapter} ${h.name}` : h.name;
    case 'abbrev':
      return h.code;
    case 'person':
      return h.person.name;
    case 'row':
      return h.title;
    case 'allOf':
      return P.allOf(h.person.name, h.count);
  }
}
export function projectHitExtra(h: ProjectHit): string[] {
  switch (h.kind) {
    case 'project':
      return [h.project.psp?.prefix ?? '', h.project.brief?.goal ?? ''];
    case 'task':
      return [h.code, h.project.name];
    case 'abbrev':
      return [h.meaning, h.project.name];
    case 'person':
      return [h.person.org ?? '', h.person.qual ?? '', ...h.projects.map((p) => p.name)];
    case 'row':
      return [h.text, h.formName, h.project.name];
    case 'allOf':
      return [h.person.name];
    default:
      return [h.project.name];
  }
}

function catOf(ws: Workspace, h: ProjectHit, day: string): string[] {
  switch (h.kind) {
    case 'project':
      return h.project.state ? [P.state(h.project.state)] : [];
    case 'task':
    case 'entry':
      return h.note.state === 'archived' ? [P.archived] : [];
    case 'abbrev':
      return [h.meaning];
    case 'person': {
      // S13 (Enrico: „doch. anzeigen“): offene Aufgaben und Abwesenheit wie im Cockpit „Personen“
      const st = personState(ws, h.person, day);
      return [P.open(st.open), ...(st.awayTo ? [P.awayTo(dm(st.awayTo))] : st.awayFrom ? [P.awayFrom(dm(st.awayFrom))] : [])];
    }
    case 'row':
      return h.also.length ? [P.also(h.also)] : [];
    default:
      return [];
  }
}

const ICON: Record<ProjectHit['kind'], IconName> = { project: 'project', task: 'psp', entry: 'list', form: 'table', abbrev: 'tag', person: 'catPeople', row: 'fields', allOf: 'filter' };

/**
 * Ansage (`label`) und sichtbare Zeile eines Projekt-Treffers. `inProject` = Projekt-Suchfeld (S4: Person → 10 Ressourcen),
 * `showProject` = Projektname zeigen (im Projekt-Suchfeld mit einem gewählten Projekt nicht nötig).
 */
export function projectHitView(ws: Workspace, h: ProjectHit, o: { day: string; inProject?: boolean; showProject?: boolean }): { label: string; body: ReactNode } {
  const word = h.kind === 'entry' ? entryKindOf(h.note) : h.kind === 'person' ? personKindOf(h.person) : h.kind === 'row' ? rowWord(h) : SEARCH_TEXT.kind[h.kind];
  const title = projectHitTitle(h);
  const where = h.kind === 'person' ? P.inProjects(h.projects.map((p) => p.name)) : h.kind === 'allOf' ? '' : P.inProject(h.project.name);
  const whereShort = h.kind === 'person' ? P.inProjects(h.projects.map((p) => p.name)) : h.kind === 'allOf' || !h.project ? '' : P.where(h.project.name);
  const cats = catOf(ws, h, o.day);
  const opens =
    h.kind === 'person'
      ? o.inProject ? P.opens.personIn : P.opens.person
      : h.kind === 'allOf'
        ? P.opens.allOf
        : h.kind === 'row'
          ? P.opens.form
          : P.opens[h.kind === 'entry' ? (h.note.type === 'risk' || h.note.type === 'change' ? 'register' : 'form') : h.kind];
  const showWhere = o.showProject !== false || h.kind === 'person';
  const label = `${h.kind === 'allOf' ? '' : `${word} `}${title}${cats.length ? `, ${cats.join(', ')}` : ''}${showWhere && where ? `, ${where}` : ''}. ${opens}.`;
  const body = (
    <>
      <span className="search__title">
        {/* V189 (F-249, W22): Projekt-Treffer mit Logo bzw. Initialen-Kreis */}
        {h.kind === 'project' ? <ProjectLogo p={h.project} size={16} /> : <Icon name={ICON[h.kind]} className="icon search__icon" />}
        {h.kind === 'task' && h.code && <span className="search__code">{h.code}</span>}
        {h.kind === 'row' && h.chapter && <span className="search__code">{h.chapter}</span>}
        {title}
        {h.kind !== 'allOf' && (
          <span className="search__kind" aria-hidden="true">
            {word}
          </span>
        )}
      </span>
      {(showWhere && whereShort) || cats.length || h.kind === 'task' ? (
        <span className="search__where">
          {showWhere && whereShort && <span className="search__panel">{whereShort}</span>}
          {cats.map((c) => (
            <span key={c} className="search__cat">
              {c}
            </span>
          ))}
          {h.kind === 'task' && <span className="search__cat">{P.keys.task}</span>}
        </span>
      ) : null}
    </>
  );
  return { label, body };
}
