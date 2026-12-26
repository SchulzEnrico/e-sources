/**
 * V224 (Doc V224 „Eigene Namen für die Vorschläge der Sortierhilfe“, Option B, SN1–SN8): Bereich „Meine Vorschläge“
 * unten in der Sortierhilfe. Oben deine Zuordnungen „Seite → Kategorie“ – dieselben wie im Cockpit unter „Regeln“
 * (F-163/F-164), gleicher Aufbau: Kategorie wählen, Löschen mit Rückgängig am Ort, „+ Zuordnung“. Darunter die
 * eingebauten Vorschläge: eigener Name je Kategorie oder abschalten. Meldungen stehen im Bereich selbst.
 */
import { useId, useRef, useState } from 'react';
import { NO_CATEGORY } from '../workspace/bookmarks';
import { cleanDomain, deleteRule, type RuleUndo } from '../workspace/rules';
import { KNOWN_NAMES, knownLabel, knownSites } from '../workspace/sortHelp';
import { SORT_OWN_TEXT as T } from '../workspace/terms';
import type { Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import { FIXED_TEXT } from '../workspace/terms';

interface Props {
  ws: Workspace;
  dispatch: (a: Action) => void;
  /** Ansage für Bildschirmleser (aria-live der Sortierhilfe) */
  say: (text: string) => void;
}

export function SortOwn({ ws, dispatch, say }: Props) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const sites = Object.entries(ws.siteCategory ?? {}).sort((a, b) => a[0].localeCompare(b[0]));
  const [undo, setUndo] = useState<{ u: RuleUndo; domain: string } | null>(null);
  const [adding, setAdding] = useState<{ domain: string; cat: string; bad: boolean } | null>(null);
  const [note, setNote] = useState('');
  const catName = (c: string) => (c === NO_CATEGORY ? T.none : ws.categories.find((x) => x.id === c)?.name ?? T.none);
  const tell = (t: string) => (setNote(t), say(t));
  const focusLater = (sel: string) => requestAnimationFrame(() => box.current?.querySelector<HTMLElement>(sel)?.focus());

  const remove = (domain: string) => {
    const { undo: u } = deleteRule(ws, `site:${domain}`);
    if (!u) return;
    dispatch({ type: 'ruleDelete', id: `site:${domain}` });
    setUndo({ u, domain });
    tell(T.deleted(domain));
    focusLater('.sortown__undo');
  };
  const restore = () => {
    if (!undo) return;
    dispatch({ type: 'ruleRestore', undo: undo.u });
    tell(T.restored(undo.domain));
    focusLater(`[data-site="${CSS.escape(undo.domain)}"] select`);
    setUndo(null);
  };
  const add = () => {
    if (!adding) return;
    const d = cleanDomain(adding.domain);
    if (!d) return setAdding({ ...adding, bad: true });
    dispatch({ type: 'siteCategory', domain: d, category: adding.cat });
    tell(T.added(d, catName(adding.cat)));
    setAdding(null);
    focusLater(`[data-site="${CSS.escape(d)}"] select`);
  };
  const catOptions = (
    <>
      <option value={NO_CATEGORY}>{T.none}</option>
      {ws.categories.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </>
  );

  return (
    <details className="sortown">
      <summary className="sortown__sum">{T.summary(sites.length + Object.keys(ws.sortRename ?? {}).length)}</summary>
      <div className="sortown__body" ref={box}>
        <p className="sortown__intro">{T.intro}</p>
        {note && (
          <p className="sortown__note" aria-hidden="true">
            {note}
            {undo && (
              <button type="button" className="sortown__undo" onClick={restore}>
                {T.undo}
              </button>
            )}
          </p>
        )}
        <h3 className="sortown__head" id={`${id}-sites`}>
          {T.sitesHead}
        </h3>
        {sites.length === 0 ? (
          <p className="sortown__empty">{T.sitesEmpty}</p>
        ) : (
          <ul className="sortown__list" aria-labelledby={`${id}-sites`}>
            {sites.map(([domain, cat]) => (
              <li key={domain} className="sortown__row" data-site={domain}>
                <span className="sortown__site">
                  {domain}
                  {ws.rulesOff?.includes(`site:${domain}`) ? FIXED_TEXT.offParen : ''}
                </span>
                <select
                  className="colors__select"
                  aria-label={FIXED_TEXT.categoryFor(T.category, domain)}
                  value={ws.categories.some((c) => c.id === cat) ? cat : NO_CATEGORY}
                  onChange={(e) => (dispatch({ type: 'siteCategory', domain, category: e.target.value }), tell(T.changed(domain, catName(e.target.value))))}
                >
                  {catOptions}
                </select>
                <button data-del="" type="button" title={T.delTitle(domain)} aria-label={T.delTitle(domain)} onClick={() => remove(domain)}>
                  {T.del}
                </button>
              </li>
            ))}
          </ul>
        )}
        {adding ? (
          <div className="sortown__row sortown__add" role="group" aria-label={T.add} onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), e.preventDefault(), setAdding(null), focusLater('.sortown__addbtn'))}>
            <input
              className="sortown__domain"
              aria-label={T.site}
              aria-invalid={adding.bad || undefined}
              aria-describedby={`${id}-addhint`}
              placeholder={T.addHint}
              value={adding.domain}
              onChange={(e) => setAdding({ ...adding, domain: e.target.value, bad: false })}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())}
              autoFocus
            />
            <select className="colors__select" aria-label={T.category} value={adding.cat} onChange={(e) => setAdding({ ...adding, cat: e.target.value })}>
              {catOptions}
            </select>
            <button type="button" onClick={add}>
              {T.addSave}
            </button>
            <button type="button" onClick={() => (setAdding(null), focusLater('.sortown__addbtn'))}>
              {T.addCancel}
            </button>
            <span id={`${id}-addhint`} className={adding.bad ? 'sortown__bad' : 'sr-only'}>
              {adding.bad ? T.addBad : T.addHint}
            </span>
          </div>
        ) : (
          <button type="button" className="sortown__addbtn" onClick={() => setAdding({ domain: '', cat: ws.categories[0]?.id ?? NO_CATEGORY, bad: false })} title={ws.categories.length ? undefined : T.needCat}>
            {T.add}
          </button>
        )}

        <h3 className="sortown__head" id={`${id}-built`}>
          {T.builtinHead}
        </h3>
        <p className="sortown__intro">{T.builtinIntro}</p>
        <ul className="sortown__list" aria-labelledby={`${id}-built`}>
          {KNOWN_NAMES.map((k) => {
            const own = ws.sortRename?.[k];
            const off = own === '';
            const label = knownLabel(k);
            return (
              <li key={k} className={off ? 'sortown__row is-off' : 'sortown__row'}>
                <label className="sortown__on">
                  <input
                    type="checkbox"
                    checked={!off}
                    onChange={(e) => {
                      dispatch({ type: 'sortRename', builtin: k, name: e.target.checked ? undefined : '' });
                      tell(e.target.checked ? T.builtinBack(label) : T.builtinOff(label));
                    }}
                  />{' '}
                  <span className="sortown__site">{label}</span>
                </label>
                <input
                  key={`${k}-${own ?? ''}`}
                  className="sortown__name"
                  aria-label={T.builtinName(label)}
                  aria-describedby={`${id}-k-${k.replace(/\W/g, '')}`}
                  placeholder={label}
                  defaultValue={own ?? ''}
                  disabled={off}
                  onBlur={(e) => {
                    const v = e.target.value.trim();
                    if (v === (own ?? '')) return;
                    dispatch({ type: 'sortRename', builtin: k, name: v || undefined });
                    tell(v && v !== k && v !== label ? T.builtinSet(label, v) : T.builtinReset(label));
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.currentTarget.blur(), e.currentTarget.focus())}
                />
                <span className="sortown__sites" id={`${id}-k-${k.replace(/\W/g, '')}`}>
                  {T.sites(knownSites(k))}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </details>
  );
}
