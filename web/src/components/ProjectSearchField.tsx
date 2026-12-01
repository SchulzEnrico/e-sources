/**
 * V183 (F-141, Doc „V183 – Personen in der Projekt-Suche“, Option C, S8–S12): eigenes, klar erkennbares Suchfeld im
 * Project Desk – in der Kopfleiste zwischen Projektliste und Tour-Knopf. Sucht mit demselben Suchkern wie die zentrale
 * Suche (`projectSearch.ts`), aber nur im gezeigten Projekt mit Unterprojekten (S10); ohne Projekt bzw. nach
 * „In allen Projekten suchen“ in allen Projekten – das Feld sagt dann „In allen Projekten suchen …“.
 * Bedienung wie die zentrale Suche (Leitsatz „weitestgehend gleicher Aufbau“, NF-03, ARIA-Muster Combobox):
 * Alt/⌥+S springt hinein (S9; Alt/⌥+K ist „Desk wechseln“), ↑/↓ mit Umlauf, Alt+Pos1/Ende, Enter öffnet, Esc schließt bzw. leert,
 * Strg/⌃+←/→ wechselt die Chips Alle · Vorgänge · Register · Formulare · Personen (S11).
 * „Alles von …“ setzt die Marke „@<Name>“, Rückschritt direkt dahinter nimmt sie weg (S12).
 */
import { Fragment, type KeyboardEvent as ReactKeyboardEvent, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { Project, Workspace } from '../workspace/types';
import { type ProjectHit, dropMark, markOf, personMark, searchProjects, targetOf } from '../workspace/projectSearch';
import { type SearchKind, rankHits } from '../workspace/searchRank';
import { holdProjectLink, type ProjectLink } from '../workspace/projectLink';
import { dayOf } from '../workspace/notes';
import { PROJECT_FIELD_TEXT as T, PROJECT_SEARCH_TEXT } from '../workspace/terms';
import { projectHitExtra, projectHitTitle, projectHitView } from './projectHitView';
import { STEER_EVENT } from './ProjectSteer';
import { Icon } from './Icon';

export type FieldChip = 'all' | 'tasks' | 'register' | 'forms' | 'persons';
export const FIELD_CHIPS: FieldChip[] = ['all', 'tasks', 'register', 'forms', 'persons'];
/** Chip, unter dem ein Projekt-Treffer im Projekt-Suchfeld steht (S11). */
export function fieldChipOf(h: ProjectHit): Exclude<FieldChip, 'all'> {
  switch (h.kind) {
    case 'task':
      return 'tasks';
    case 'entry':
      return 'register';
    case 'person':
    case 'allOf':
      return 'persons';
    default:
      return 'forms';
  }
}

type Item = { kind: 'hit'; hit: ProjectHit } | { kind: 'scope' };

/** V247 (F-260 ZP6): je Seite eine eigene Suchleiste – `onOpen` öffnet Treffer in der eigenen Seite, `hotkey` (Vorgabe an) schaltet Alt/⌥+S für die aktive Seite. */
export function ProjectSearchField({ ws, shown, say, onOpen, hotkey = true, label }: { ws: Workspace; shown: Project | undefined; say: (t: string) => void; onOpen?: (t: ProjectLink) => void; hotkey?: boolean; label?: string }) {
  const uid = useId().replace(/:/g, '');
  const listId = `${uid}-list`;
  const optId = (i: number) => `${uid}-opt-${i}`;
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const [chip, setChip] = useState<FieldChip>('all');
  // S10: mit gezeigtem Projekt nur darin; „In allen Projekten suchen“ hebt das auf (wie S6 am Inside)
  const [wide, setWide] = useState(false);
  const scope = shown && !wide ? shown.id : undefined;
  const marked = useMemo(() => personMark(ws, query), [ws, query]);
  const hits = useMemo(() => searchProjects(ws, query, { scope }), [ws, query, scope]);
  const ranked = useMemo(() => {
    const all = hits.map((hit) => ({ hit, kind: hit.kind as SearchKind, title: projectHitTitle(hit), extra: projectHitExtra(hit) }));
    return rankHits(all, marked ? marked.rest : query);
  }, [hits, query, marked]);
  const counts = useMemo(() => {
    const n: Record<FieldChip, number> = { all: ranked.length, tasks: 0, register: 0, forms: 0, persons: 0 };
    for (const r of ranked) n[fieldChipOf(r.hit)]++;
    return n;
  }, [ranked]);
  const shownHits = chip === 'all' ? ranked : ranked.filter((r) => fieldChipOf(r.hit) === chip);
  const items: Item[] = [...shownHits.map((r) => ({ kind: 'hit' as const, hit: r.hit })), ...(shown && query.trim() ? [{ kind: 'scope' as const }] : [])];
  const show = open && query.trim() !== '';
  const cur = Math.min(sel, Math.max(items.length - 1, 0));
  const day = dayOf(Date.now());

  useEffect(() => setSel(0), [query, chip, wide]);
  useEffect(() => {
    if (!query.trim()) {
      setChip('all');
      setWide(false);
    }
  }, [query]);
  // S9: Alt/⌥+S springt ins Feld (Alt/⌥+K ist schon „Desk wechseln“; über e.code, weil ⌥S auf dem Mac ein Sonderzeichen tippt)
  useEffect(() => {
    if (!hotkey) return;
    const on = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.code !== 'KeyS') return;
      e.preventDefault();
      input.current?.focus();
      input.current?.select();
      setOpen(true);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [hotkey]);
  useEffect(() => {
    if (!show) return;
    list.current?.querySelector<HTMLElement>(`#${CSS.escape(optId(cur))}`)?.scrollIntoView({ block: 'nearest' });
  }, [cur, show]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (it: Item | undefined) => {
    if (!it) return;
    if (it.kind === 'scope') {
      setWide((w) => !w);
      setOpen(true);
      return;
    }
    const h = it.hit;
    // S12: „Alles von …“ setzt die Marke – Liste bleibt offen
    if (h.kind === 'allOf') {
      setQuery(markOf(h.person));
      setChip('all');
      setOpen(true);
      return;
    }
    // S4: Person → 10 Ressourcen im gezeigten Projekt (sonst im ersten, in dem sie vorkommt)
    const inProject = h.kind === 'person' ? (h.projects.some((p) => p.id === shown?.id) ? shown?.id : h.projects[0]?.id) : undefined;
    const t = targetOf(ws, h, inProject);
    if (!t) {
      say(T.noTarget);
      return;
    }
    setOpen(false);
    setQuery('');
    input.current?.blur(); // wie die zentrale Suche: der Fokus geht an die gefundene Zeile
    if (onOpen) return onOpen(t);
    holdProjectLink(t);
    window.dispatchEvent(new CustomEvent(STEER_EVENT));
  };

  const pick = (c: FieldChip) => {
    setChip(c);
    setOpen(true);
  };
  const onKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    const n = items.length;
    if (e.key === 'Backspace' && e.currentTarget.selectionStart === e.currentTarget.selectionEnd) {
      const next = dropMark(ws, query, e.currentTarget.selectionStart ?? -1);
      if (next !== null) {
        e.preventDefault();
        setQuery(next);
        return;
      }
    }
    if (e.ctrlKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      let i = FIELD_CHIPS.indexOf(chip);
      for (let k = 0; k < FIELD_CHIPS.length; k++) {
        i = (i + dir + FIELD_CHIPS.length) % FIELD_CHIPS.length;
        const c = FIELD_CHIPS[i];
        if (c === 'all' || counts[c] > 0) break;
      }
      pick(FIELD_CHIPS[i]);
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!n) return;
      setOpen(true);
      setSel((((cur + (e.key === 'ArrowDown' ? 1 : -1)) % n) + n) % n);
      return;
    }
    if (e.altKey && (e.key === 'Home' || e.key === 'End')) {
      e.preventDefault();
      setSel(e.key === 'Home' ? 0 : Math.max(n - 1, 0));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      choose(items[cur]);
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (show) setOpen(false);
      else if (query) setQuery('');
      else input.current?.blur();
    }
  };

  const place = scope && shown ? T.placeholder(shown.name) : T.placeholderAll;
  const status = !query.trim()
    ? ''
    : `${marked ? `${PROJECT_SEARCH_TEXT.mark(marked.person.name)}. ` : ''}${chip === 'all' ? '' : `${T.filter(T.chips[chip])} `}${shownHits.length ? T.count(shownHits.length, scope && shown ? shown.name : null) : marked ? PROJECT_SEARCH_TEXT.markNone(marked.person.name) : T.none}`;

  return (
    <div className="search pjq" role="search" aria-label={label ?? T.region}>
      <Icon name="search" size={13} className="icon pjq__glass" />
      <input
        ref={input}
        className="search__input pjq__input"
        type="search"
        value={query}
        placeholder={place}
        title={`${place.replace(' …', '')} (Alt/⌥+S)`}
        aria-label={place.replace(' …', '')}
        aria-describedby={`${uid}-help`}
        aria-keyshortcuts="Alt+S"
        role="combobox"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-expanded={show}
        aria-controls={show ? listId : undefined}
        aria-activedescendant={show && items[cur] ? optId(cur) : undefined}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => (setQuery(e.target.value), setOpen(true))}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKeyDown}
      />
      <span id={`${uid}-help`} className="sr-only">
        {T.help}
      </span>
      <span className="sr-only" role="status" aria-live="polite">
        {show ? status : ''}
      </span>
      {show && (
        <ul className="search__list pjq__list" id={listId} role="listbox" aria-label={T.listLabel} ref={list}>
          <li className="search__chips" role="presentation" aria-hidden="true">
            {FIELD_CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                tabIndex={-1}
                className={`search__chip${c === chip ? ' is-on' : ''}`}
                disabled={c !== 'all' && counts[c] === 0}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(c)}
                title={T.chipTitle}
              >
                {T.chips[c]} <span className="search__chip-n">{counts[c]}</span>
              </button>
            ))}
          </li>
          {!shownHits.length && (
            <li className="search__empty" role="presentation">
              {marked ? PROJECT_SEARCH_TEXT.markNone(marked.person.name) : T.none}
            </li>
          )}
          {items.map((it, i) => {
            const v =
              it.kind === 'hit'
                ? projectHitView(ws, it.hit, { day, inProject: true, showProject: !scope || it.hit.kind === 'person' || (it.hit.project !== null && it.hit.project.id !== shown?.id) })
                : { label: scope && shown ? T.wide(shown.name) : T.narrow(shown?.name ?? ''), body: <span className="search__title"><Icon name="project" className="icon search__icon" />{scope && shown ? T.wide(shown.name) : T.narrow(shown?.name ?? '')}</span> };
            return (
              <Fragment key={optId(i)}>
                <li
                  id={optId(i)}
                  role="option"
                  aria-selected={i === cur}
                  aria-label={v.label}
                  className={`search__hit search__hit--${it.kind === 'hit' ? it.hit.kind : 'web'}${i === cur ? ' is-sel' : ''}`}
                  onMouseMove={() => i !== cur && setSel(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(it)}
                >
                  {v.body}
                </li>
              </Fragment>
            );
          })}
        </ul>
      )}
    </div>
  );
}
