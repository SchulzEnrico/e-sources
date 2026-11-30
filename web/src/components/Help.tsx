/**
 * F-156: Hilfe (?) – alle Funktionen und Begriffe mit Tastenkürzeln an einer Stelle (Glossar).
 * Native <dialog> mit showModal: Fokus bleibt im Dialog, Esc schließt, danach springt der Fokus
 * zurück zum Auslöser (NF-03). `at` öffnet die Hilfe an einem Eintrag und hebt ihn hervor.
 */
import { type KeyboardEvent as ReactKeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { HELP, type HelpEntry, QUESTION_TEXT, searchHelp, searchQuestions } from '../workspace/help';
import { Icon } from './Icon';
import { helpIcon } from '../workspace/icons';
import { exampleFor, glossary, glossFilter, glossLetters } from '../workspace/glossary';
import { findShown, PIC_TEXT, picFor, showMeSelector } from '../workspace/termPics';
import { TermPic } from './TermPic';
import { ModeWheel } from './ModeWheel';
import { backdropClose } from '../workspace/backdrop';

/** V173 (F-208): zuletzt gewählte Sicht der Hilfe, je Gerät */
const MODE_KEY = 'esource.helpMode.v1';
type HelpMode = 'all' | 'gloss';
const readMode = (): HelpMode => {
  try {
    return localStorage.getItem(MODE_KEY) === 'gloss' ? 'gloss' : 'all';
  } catch {
    return 'all';
  }
};
export const GLOSS_TEXT = {
  wheel: 'Zeigen',
  all: 'Funktionen',
  allHint: 'alle Funktionen und Begriffe nach Gruppen, mit Tastenkürzeln und „Ausführen“',
  gloss: 'Glossar A–Z',
  glossHint: 'alle Begriffe von A bis Z mit kurzer Erklärung',
  letters: 'Anfangsbuchstaben',
  jump: (l: string, n: number) => `Zu ${l === '#' ? 'Zeichen und Zahlen' : `„${l}“`} springen (${n} ${n === 1 ? 'Begriff' : 'Begriffe'})`,
  count: (n: number) => `${n} ${n === 1 ? 'Begriff' : 'Begriffe'}`,
  inHelp: 'In der Hilfe',
  inHelpHint: (t: string) => `„${t}“ in der Hilfe unter „Begriffe“ zeigen`,
};

interface Props {
  /** Eintrag, an dem die Hilfe aufgeht (aus der Suche); sonst oben. */
  at: string | null;
  /** V174 (F-208): Begriff im Glossar, an dem die Hilfe aufgeht (aus einem Tooltip mit „?“) */
  gloss?: string | null;
  onClose: () => void;
  /** Funktion ausführen; schließt die Hilfe. */
  onRun: (e: HelpEntry) => void;
  /** V175 (F-157 B5): Begriff auf dem echten Desk einrahmen; schließt die Hilfe. */
  onShowMe?: (selector: string, term: string) => void;
}

/**
 * V175 (F-157): Zusatz zu einem Begriff – „Beispiel: …“ (B4), „Bild zeigen“ mit Schema-Bild (B2/B3/B6) und
 * „Zeig es mir“ (B5, nur wenn das Teil gerade auf dem Desk sichtbar ist). Gleicher Aufbau im Glossar und in der Hilfe.
 */
function TermExtras({ id, term, example, open, onToggle, onShowMe }: { id: string; term: string; example?: string; open: boolean; onToggle: () => void; onShowMe?: (sel: string, term: string) => void }) {
  const pic = picFor(term);
  const sel = showMeSelector(term);
  // Die Hilfe ist modal – solange sie offen ist, ändert sich der Desk nicht; einmal beim Zeichnen prüfen genügt.
  const canShow = useMemo(() => !!(sel && onShowMe && findShown(sel)), [sel, onShowMe]);
  if (!example && !pic && !canShow) return null;
  return (
    <>
      {example && (
        <div className="gloss__ex">
          <span className="gloss__exl">{PIC_TEXT.example}</span> {example}
        </div>
      )}
      {(pic || canShow) && (
        <div className="gloss__acts">
          {pic && (
            <button type="button" className="gloss__more" aria-expanded={open} aria-controls={open ? `${id}-pic` : undefined} title={PIC_TEXT.showHint(term)} onClick={onToggle}>
              {open ? PIC_TEXT.hide : PIC_TEXT.show}
            </button>
          )}
          {canShow && (
            <button type="button" className="gloss__more" title={PIC_TEXT.showMeHint(term)} onClick={() => onShowMe!(sel!, term)}>
              {PIC_TEXT.showMe}
            </button>
          )}
        </div>
      )}
      {pic && open && (
        <div id={`${id}-pic`} className="gloss__pic">
          <TermPic pic={pic} term={term} />
        </div>
      )}
    </>
  );
}

const GROUPS: HelpEntry['group'][] = ['Begriffe', 'Ansicht', 'Anlegen', 'Bedienung'];

export function Help({ at, gloss: glossAt = null, onClose, onRun, onShowMe }: Props) {
  const [pics, setPics] = useState<Set<string>>(() => new Set());
  const togglePic = (k: string) => setPics((old) => {
    const n = new Set(old);
    if (n.has(k)) n.delete(k);
    else n.add(k);
    return n;
  });
  const dlg = useRef<HTMLDialogElement>(null);
  const filterRef = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState('');
  /** V180: auf schmalen Bildschirmen ist die Einleitung eingeklappt (eine Zeile + „mehr“) */
  const [introOpen, setIntroOpen] = useState(false);
  const [mode, setModeState] = useState<HelpMode>(() => (glossAt ? 'gloss' : at ? 'all' : readMode()));
  const setMode = (m: HelpMode) => {
    setModeState(m);
    try {
      localStorage.setItem(MODE_KEY, m);
    } catch {
      /* ohne Speicher gilt die Wahl bis zum Schließen */
    }
  };
  const gloss = useMemo(() => glossary(), []);
  const glossShown = useMemo(() => glossFilter(gloss, filter.trim()), [gloss, filter]);
  const letters = useMemo(() => glossLetters(glossShown), [glossShown]);
  const shown = useMemo(() => (filter.trim() ? searchHelp(filter, HELP.length) : HELP), [filter]);
  // F-186: passende Fragen über der Liste; ↓/↑ im Filterfeld wählt, Enter springt zur Antwort
  const questions = useMemo(() => (mode === 'gloss' ? [] : searchQuestions(filter, 4)), [filter, mode]);
  const [qSel, setQSel] = useState(-1);
  // Eintrag, zu dem eine Frage gesprungen ist (hebt ihn hervor wie `at`)
  const [jumped, setJumped] = useState<string | null>(null);
  const mark = jumped ?? at;
  useEffect(() => setQSel(-1), [filter]);

  const answer = (id: string) => {
    setFilter('');
    setModeState('all');
    setJumped(id);
    // nach dem Neuzeichnen der ganzen Liste zum Eintrag springen
    requestAnimationFrame(() => {
      const t = dlg.current?.querySelector<HTMLElement>(`#help-${CSS.escape(id)}`);
      t?.scrollIntoView({ block: 'center' });
      t?.focus();
    });
  };

  const onFilterKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    const n = questions.length;
    if (!n) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const d = e.key === 'ArrowDown' ? 1 : -1;
      setQSel((i) => (i < 0 ? (d > 0 ? 0 : n - 1) : (i + d + n) % n));
    } else if (e.key === 'Enter' && qSel >= 0 && questions[qSel]) {
      e.preventDefault();
      answer(questions[qSel].entry.id);
    }
  };

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    // An einem Eintrag öffnen: dorthin scrollen und ihn fokussieren, sonst ins Filterfeld.
    const target = glossAt
      ? d.querySelector<HTMLElement>(`#gloss-${CSS.escape(glossAt)}`)
      : at
        ? d.querySelector<HTMLElement>(`#help-${CSS.escape(at)}`)
        : null;
    if (target) {
      target.scrollIntoView({ block: 'center' });
      target.focus();
    } else filterRef.current?.focus();
    return () => back?.focus?.();
  }, [at, glossAt]);

  const entry = (e: HelpEntry) => (
    <li key={e.id} id={`help-${e.id}`} tabIndex={-1} className={e.id === mark ? 'help__item is-at' : 'help__item'} aria-labelledby={`help-${e.id}-name`}>
      <div className="help__row">
        <h4 id={`help-${e.id}-name`} className="help__name">
          <Icon name={helpIcon(e.id)} className="icon help__icon" />
          {e.name}
        </h4>
        {e.keys && (
          <kbd className="help__kbd" aria-label={`Kürzel: ${e.keys}`}>
            {e.keys}
          </kbd>
        )}
        {e.run && e.run !== 'help' && (
          <button type="button" className="help__run" onClick={() => onRun(e)} aria-label={`${e.name} ausführen`}>
            Ausführen
          </button>
        )}
      </div>
      <p className="help__text">{e.text}</p>
      {e.group === 'Begriffe' && (
        <div className="help__extras">
          <TermExtras id={`help-${e.id}`} term={e.name} example={exampleFor(e.name)} open={pics.has(`h-${e.id}`)} onToggle={() => togglePic(`h-${e.id}`)} onShowMe={onShowMe} />
        </div>
      )}
    </li>
  );

  return (
    <dialog
      ref={dlg}
      className="help"
      aria-labelledby="help-title"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // Klick auf den abgedunkelten Rand schließt
      {...backdropClose(onClose)}
    >
      <header className="help__head">
        <h2 id="help-title">{mode === 'gloss' ? 'Hilfe – Glossar A–Z' : 'Hilfe – Funktionen und Begriffe'}</h2>
        <button type="button" className="help__x" onClick={onClose} title="Schließen (Esc)" aria-label="Hilfe schließen">
          <Icon name="close" size={14} />
        </button>
      </header>
      {/* V180 (Hilfe auf 390 px): bis 600 px Breite nur eine Zeile, „mehr“ klappt auf; breiter immer ganz */}
      <div className={introOpen ? 'help__introbox is-open' : 'help__introbox'}>
        <p className="help__intro" id="help-intro">
          Aufbau: <b>Desk</b> → <b>Slot</b> → <b>Stack</b> → <b>Portal</b> → <b>Tab</b>; ein Portal zeigt eine <b>Source</b>. Alles hier findet auch die Suche oben (Strg/⌘+K oder /). Hilfe öffnen: <kbd>?</kbd>
        </p>
        <button type="button" className="help__introbtn" aria-expanded={introOpen} aria-controls="help-intro" onClick={() => setIntroOpen((o) => !o)}>
          {introOpen ? 'weniger' : 'mehr'}
        </button>
      </div>
      {/* V173 (F-208): Umschalt-Rad wie überall (F-216) – Funktionen nach Gruppen oder Glossar A–Z */}
      <div className="help__modes">
        <ModeWheel
          className="help__wheel"
          label={GLOSS_TEXT.wheel}
          value={mode}
          onChange={(v) => setMode(v === 'gloss' ? 'gloss' : 'all')}
          options={[
            { id: 'all', name: GLOSS_TEXT.all, hint: GLOSS_TEXT.allHint },
            { id: 'gloss', name: GLOSS_TEXT.gloss, hint: GLOSS_TEXT.glossHint },
          ]}
        />
        <span className="help__modename" aria-hidden="true">{GLOSS_TEXT.wheel}</span>
      </div>
      <input
        ref={filterRef}
        className="help__filter"
        type="search"
        value={filter}
        placeholder={mode === 'gloss' ? 'Im Glossar suchen …' : 'In der Hilfe suchen …'}
        aria-label={mode === 'gloss' ? 'Im Glossar suchen' : 'In der Hilfe suchen'}
        aria-controls={questions.length ? 'help-questions' : 'help-list'}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={questions.length > 0}
        aria-activedescendant={qSel >= 0 && questions[qSel] ? `help-q-${qSel}` : undefined}
        autoComplete="off"
        onChange={(e) => {
          setFilter(e.target.value);
          setJumped(null);
        }}
        onKeyDown={onFilterKey}
      />
      <span className="sr-only" role="status" aria-live="polite">
        {mode === 'gloss' ? (filter.trim() ? GLOSS_TEXT.count(glossShown.length) : '') : filter.trim() ? `${questions.length ? `${QUESTION_TEXT.count(questions.length)} (Pfeiltasten wählen), ` : ''}${shown.length} ${shown.length === 1 ? 'Eintrag' : 'Einträge'}` : ''}
      </span>
      {questions.length > 0 && (
        <div className="help__qs">
          <h3 id="help-qs-title" className="help__group">
            {QUESTION_TEXT.headHelp}
          </h3>
          <ul id="help-questions" role="listbox" aria-labelledby="help-qs-title" className="help__qlist">
            {questions.map((h, i) => (
              <li
                key={`${h.entry.id}-${h.q}`}
                id={`help-q-${i}`}
                role="option"
                aria-selected={i === qSel}
                aria-label={QUESTION_TEXT.option(h)}
                className={i === qSel ? 'help__q is-sel' : 'help__q'}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => answer(h.entry.id)}
              >
                <Icon name={helpIcon(h.entry.id)} className="icon help__icon" />
                <span className="help__q-text">{h.q}</span>
                <span className="help__q-hint">{QUESTION_TEXT.hint}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {mode === 'gloss' ? (
        <>
          <nav className="help__letters" aria-label={GLOSS_TEXT.letters}>
            {letters.map((l) => {
              const n = glossShown.filter((e) => e.letter === l).length;
              return (
                <button
                  key={l}
                  type="button"
                  className="help__letter"
                  title={GLOSS_TEXT.jump(l, n)}
                  aria-label={GLOSS_TEXT.jump(l, n)}
                  onClick={() => {
                    const h = dlg.current?.querySelector<HTMLElement>(`#gloss-l-${CSS.escape(l)}`);
                    h?.scrollIntoView({ block: 'start' });
                    h?.focus();
                  }}
                >
                  {l}
                </button>
              );
            })}
          </nav>
          <div className="help__body help__gloss" id="help-list">
            {glossShown.length === 0 && <p className="help__text">Nichts gefunden.</p>}
            {letters.map((l) => (
              <section key={l} aria-labelledby={`gloss-l-${l}`}>
                <h3 id={`gloss-l-${l}`} className="help__group" tabIndex={-1}>
                  {l}
                </h3>
                <dl className="gloss__list">
                  {glossShown
                    .filter((e) => e.letter === l)
                    .map((e) => (
                      <div key={e.id} id={`gloss-${e.id}`} tabIndex={-1} className={e.id === glossAt ? 'gloss__item is-at' : 'gloss__item'}>
                        <dt className="gloss__term">{e.term}</dt>
                        <dd className="gloss__text">
                          {e.text}
                          {e.help && (
                            <button type="button" className="gloss__more" title={GLOSS_TEXT.inHelpHint(e.term)} onClick={() => answer(e.help!)}>
                              {GLOSS_TEXT.inHelp}
                            </button>
                          )}
                          <TermExtras id={`gloss-${e.id}`} term={e.term} example={e.example} open={pics.has(`g-${e.id}`)} onToggle={() => togglePic(`g-${e.id}`)} onShowMe={onShowMe} />
                        </dd>
                      </div>
                    ))}
                </dl>
              </section>
            ))}
          </div>
        </>
      ) : (
      <div className="help__body" id="help-list">
        {shown.length === 0 && <p className="help__text">Nichts gefunden.</p>}
        {filter.trim() ? (
          <ul className="help__list">{shown.map(entry)}</ul>
        ) : (
          GROUPS.map((g) => (
            <section key={g} aria-labelledby={`help-g-${g}`}>
              <h3 id={`help-g-${g}`} className="help__group">
                {g}
              </h3>
              <ul className="help__list">{shown.filter((e) => e.group === g).map(entry)}</ul>
            </section>
          ))
        )}
      </div>
      )}
    </dialog>
  );
}
