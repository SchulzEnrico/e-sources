/**
 * F-180: Dialog „Sortierhilfe“. Sources ohne Kategorie, nach Domain gebündelt, mit Vorschlag:
 * „Alle Vorschläge übernehmen“ sortiert alles auf einmal; sonst eine Entscheidung je Gruppe
 * (Kategorie wählen oder neu eintippen, Enter). Nach jedem Schritt springt der Fokus zur nächsten
 * Gruppe, das Ergebnis wird angesagt (NF-03). Native <dialog>, Esc schließt.
 */
import { Icon } from './Icon';
import { useEffect, useMemo, useRef, useState } from 'react';
import { categoryHints, sortGroups } from '../workspace/sortHelp';
import { SORT_OWN_TEXT, TERMS } from '../workspace/terms';
import { SortOwn } from './SortOwn';
import type { Action } from '../workspace/useWorkspace';
import type { Workspace } from '../workspace/types';
import { backdropClose } from '../workspace/backdrop';

interface Props {
  ws: Workspace;
  onSort: (ids: string[], name: string) => void;
  onSortAll: () => void;
  onClose: () => void;
  /** V224: für „Meine Vorschläge“ (Zuordnungen, eingebaute Namen) */
  dispatch: (a: Action) => void;
}

const sources = (k: number) => `${k} ${k === 1 ? 'Source' : 'Sources'}`;

export function SortHelp({ ws, onSort, onSortAll, onClose, dispatch }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [said, setSaid] = useState('');
  const all = useMemo(() => sortGroups(ws), [ws]);
  const groups = all.filter((g) => !skipped.has(g.domain));
  const withSuggestion = all.filter((g) => g.suggestion);
  const suggested = withSuggestion.reduce((n, g) => n + g.items.length, 0);
  const listId = 'sorthelp-cats';
  // V223: eigene Vorschlagsliste beim Tippen (Combobox nach ARIA), statt der kaum sichtbaren datalist
  const [hintFor, setHintFor] = useState<string | null>(null);
  const [hintAt, setHintAt] = useState(-1);
  const [hintBox, setHintBox] = useState<{ top: number; left: number; width: number } | null>(null);
  const place = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setHintBox({ top: r.bottom + 2, left: r.left, width: r.width });
  };
  // V224: Fenstergröße geändert → Liste schließen, sonst bliebe sie an der alten Stelle stehen; Tippen oder ↓ öffnet sie neu
  useEffect(() => {
    if (!hintFor) return;
    const shut = () => setHintFor(null);
    window.addEventListener('resize', shut);
    return () => window.removeEventListener('resize', shut);
  }, [hintFor]);
  const typedElsewhere = (domain: string) => Object.entries(draft).filter(([d]) => d !== domain).map(([, v]) => v);

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    d.querySelector<HTMLElement>('.sorthelp__all, .sorthelp__input')?.focus();
    return () => (back?.isConnected ? back : document.querySelector<HTMLElement>('button[aria-label="Einstellungen"]'))?.focus?.();
  }, []);

  /** Nach einer Entscheidung: Fokus auf die Gruppe, die an diese Stelle rückt. */
  const focusAt = (i: number) =>
    window.setTimeout(() => {
      const inputs = dlg.current?.querySelectorAll<HTMLInputElement>('.sorthelp__input');
      const el = inputs?.[Math.min(i, (inputs?.length ?? 1) - 1)] ?? dlg.current?.querySelector<HTMLElement>('.sorthelp__done');
      el?.focus();
    }, 0);

  const sortGroup = (i: number) => {
    const g = groups[i];
    const name = (draft[g.domain] ?? g.suggestion ?? '').trim();
    if (!name) return setSaid(`Für ${g.domain} bitte eine Kategorie wählen oder eintippen.`);
    onSort(g.items.map((b) => b.id), name);
    setSaid(`${sources(g.items.length)} von ${g.domain} → ${name}.`);
    focusAt(i);
  };
  const skip = (i: number) => {
    const g = groups[i];
    setSkipped((s) => new Set(s).add(g.domain));
    setSaid(`${g.domain} übersprungen.`);
    focusAt(i);
  };

  const left = groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <dialog
      ref={dlg}
      className="help sorthelp"
      aria-labelledby="sorthelp-title"
      aria-describedby="sorthelp-intro"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      {...backdropClose(onClose)}
    >
      <header className="help__head">
        <h2 id="sorthelp-title">Sortierhilfe</h2>
        <button type="button" className="help__x" onClick={onClose} title="Schließen (Esc)" aria-label="Sortierhilfe schließen">
          <Icon name="close" size={14} />
        </button>
      </header>
      <p className="help__intro" id="sorthelp-intro">
        {TERMS.sortHelp}.
      </p>
      <div className="help__body sorthelp__body">
        <p className="sr-only" role="status" aria-live="polite">
          {said}
        </p>
        {all.length === 0 ? (
          <p className="sorthelp__empty">Alles einsortiert – jede Source hat eine Kategorie.</p>
        ) : (
          <>
            {withSuggestion.length > 0 && (
              <button
                type="button"
                className="sorthelp__all"
                onClick={() => {
                  onSortAll();
                  setSaid(`${sources(suggested)} nach Vorschlag einsortiert.`);
                  focusAt(0);
                }}
              >
                Alle Vorschläge übernehmen ({sources(suggested)})
              </button>
            )}
            <p className="sorthelp__left">
              {sources(left)} ohne Kategorie in {groups.length} {groups.length === 1 ? 'Gruppe' : 'Gruppen'}
              {skipped.size ? ` (${skipped.size} übersprungen)` : ''}.
            </p>
            <ul className="sorthelp__list" onScroll={() => setHintFor(null)}>
              {groups.map((g, i) => {
                const inputId = `sorthelp-${i}`;
                const value = draft[g.domain] ?? g.suggestion ?? '';
                const typed = hintFor === g.domain && draft[g.domain] !== undefined ? value : '';
                const hints = hintFor === g.domain ? categoryHints(ws, typed, typedElsewhere(g.domain)) : [];
                const open = hints.length > 0;
                return (
                  <li key={g.domain} className="sorthelp__group">
                    <div className="sorthelp__head">
                      <label htmlFor={inputId} className="sorthelp__domain">
                        {g.domain} <span className="sorthelp__count">· {sources(g.items.length)}</span>
                      </label>
                      <span className="sorthelp__titles">{g.items.slice(0, 3).map((b) => b.title).join(' · ')}{g.items.length > 3 ? ' …' : ''}</span>
                    </div>
                    <div className="sorthelp__row">
                      <span className="sorthelp__combo">
                        <input
                          id={inputId}
                          className="sorthelp__input"
                          role="combobox"
                          aria-autocomplete="list"
                          aria-expanded={open}
                          aria-controls={open ? `${listId}-${i}` : undefined}
                          aria-activedescendant={open && hintAt >= 0 ? `${listId}-${i}-${hintAt}` : undefined}
                          autoComplete="off"
                          placeholder="Kategorie wählen oder neu eintippen"
                          value={value}
                          aria-description={`${g.suggestion ? `Vorschlag ${g.learned ? 'aus deiner Library' : 'für bekannte Seiten'}: ${g.suggestion}. ` : ''}Beim Tippen erscheinen passende Kategorien; Pfeil runter öffnet die Liste, Enter übernimmt bzw. sortiert ein.`}
                          onChange={(e) => {
                            setDraft((d) => ({ ...d, [g.domain]: e.target.value }));
                            setHintFor(g.domain);
                            place(e.currentTarget);
                            setHintAt(-1);
                          }}
                          onBlur={() => setHintFor((h) => (h === g.domain ? null : h))}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                              e.preventDefault();
                              if (!open) {
                                setHintFor(g.domain);
                            place(e.currentTarget);
                                setHintAt(e.key === 'ArrowDown' ? 0 : hints.length - 1);
                                return;
                              }
                              const n = hints.length;
                              if (n) setHintAt((a) => (e.key === 'ArrowDown' ? (a + 1) % n : (a - 1 + n) % n));
                              return;
                            }
                            if (e.key === 'Escape' && open) {
                              e.preventDefault();
                              e.stopPropagation();
                              setHintFor(null);
                              return;
                            }
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (open && hintAt >= 0 && hints[hintAt]) {
                                setDraft((d) => ({ ...d, [g.domain]: hints[hintAt].name }));
                                setHintFor(null);
                                setSaid(`${hints[hintAt].name} gewählt – Enter sortiert ein.`);
                                return;
                              }
                              setHintFor(null);
                              sortGroup(i);
                            }
                          }}
                        />
                        {open && (
                          <ul id={`${listId}-${i}`} className="sorthelp__hints" style={hintBox ?? undefined} role="listbox" aria-label={`Kategorien für ${g.domain}`}>
                            {hints.map((h, k) => (
                              <li
                                key={h.name}
                                id={`${listId}-${i}-${k}`}
                                role="option"
                                aria-selected={k === hintAt}
                                className={k === hintAt ? 'is-on' : undefined}
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setDraft((d) => ({ ...d, [g.domain]: h.name }));
                                  setHintFor(null);
                                }}
                              >
                                {h.name}
                                <span className="sorthelp__hintwhy">{h.mine ? 'in deiner Library' : 'Vorschlag'}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </span>
                      <button type="button" onClick={() => sortGroup(i)}>
                        Einsortieren
                      </button>
                      <button type="button" className="sorthelp__skip" onClick={() => skip(i)} aria-label={`${g.domain} überspringen`}>
                        Überspringen
                      </button>
                    </div>
                    {g.suggestion && <span className="sorthelp__why">{g.from === 'site' ? SORT_OWN_TEXT.whySite : g.from === 'library' ? SORT_OWN_TEXT.whyLibrary : SORT_OWN_TEXT.whyKnown}</span>}
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <SortOwn ws={ws} dispatch={dispatch} say={setSaid} />
        <div className="focusrule__foot">
          <button type="button" className="sorthelp__done" onClick={onClose}>
            Fertig
          </button>
        </div>
      </div>
    </dialog>
  );
}
