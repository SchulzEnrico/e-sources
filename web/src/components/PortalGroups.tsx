/**
 * V209 (F-64, Doc V209 G3/G5): Gruppen eines Desks verwalten – im Cockpit „Layouts“ und über „Gruppen verwalten …“
 * im ⋮ eines Portals. Name (Enter übernimmt), Farbe, Anzahl Portale, Rad „Farbe als“ Streifen | Rahmen (V217, F-63), ✕︎ mit Rückgängig am Ort, „+ Neue Gruppe“;
 * dazu das Rad „Zurücktreten“ (blasser · pausiert · aus). Alles mit der Tastatur bedienbar, Meldungen am Ort.
 */
import { useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { Workspace } from '../workspace/types';
import * as G from '../workspace/groups';
import { CASE_COLORS } from '../workspace/cases';
import { CASE_TEXT, GROUP_TEXT as T, TERMS } from '../workspace/terms';
import { ModeWheel } from './ModeWheel';
import { Icon } from './Icon';
import { useFieldMsg } from './PaperDocs';
import { newId } from '../workspace/workspace';

export function GroupMode({ ws, dispatch, say }: { ws: Workspace; dispatch: (a: Action) => void; say: (t: string) => void }) {
  return (
    <span className="pgroups__mode" title={T.modeHint}>
      <span className="menu__wheel-cap" aria-hidden="true">{T.modeWheel}</span>
      <ModeWheel
        label={T.modeWheel}
        wrap={false}
        value={G.groupModeOf(ws)}
        onChange={(v) => {
          const m = v as G.GroupMode;
          dispatch({ type: 'groupMode', mode: m });
          say(T.modeSet(T.modeHints[m].split(':')[0]));
        }}
        options={G.GROUP_MODES.map((m) => ({ id: m, name: T.modes[m], hint: T.modeHints[m] }))}
      />
    </span>
  );
}

export function GroupManager({ ws, win, dispatch, say }: { ws: Workspace; win: string; dispatch: (a: Action) => void; say: (t: string) => void }) {
  const list = G.groupsOf(ws, win);
  const { tell, m } = useFieldMsg(say);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const commit = (g: G.PortalGroup) => {
    const v = (draft[g.id] ?? g.name).trim();
    setDraft((d) => {
      const { [g.id]: _x, ...rest } = d; // eslint-disable-line @typescript-eslint/no-unused-vars
      return rest;
    });
    if (!v || v === g.name) return;
    dispatch({ type: 'groupEdit', desk: win, id: g.id, name: v });
    tell(g.id, CASE_TEXT.renamed(v));
  };
  return (
    <section className="pgroups" aria-labelledby="pgroups-head">
      <h4 id="pgroups-head" className="layouts__h" title={TERMS.portalGroup}>
        <Icon name="groups" size={13} className="icon icon--inline" /> {T.manageHead}
      </h4>
      {!list.length ? (
        <p className="help__text">{T.noGroups}</p>
      ) : (
        <>
          <p className="lc__muted">{T.manageHint}</p>
          <ul className="pgroups__list">
            {list.map((g) => (
              <li key={g.id} className="pgroups__row">
                <label className="cases__color" title={T.color(g.name)}>
                  <span className="cases__dot" style={{ background: g.color }} aria-hidden="true" />
                  <select
                    value={g.color ?? ''}
                    aria-label={T.color(g.name)}
                    onChange={(e) => {
                      dispatch({ type: 'groupEdit', desk: win, id: g.id, color: e.target.value });
                      tell(g.id, CASE_TEXT.recolored(g.name, CASE_TEXT.colorNames[CASE_COLORS.indexOf(e.target.value as (typeof CASE_COLORS)[number])] ?? ''));
                    }}
                  >
                    {CASE_COLORS.map((c, i) => (
                      <option key={c} value={c}>
                        {CASE_TEXT.colorNames[i]}
                      </option>
                    ))}
                  </select>
                </label>
                <input
                  className="pgroups__name"
                  value={draft[g.id] ?? g.name}
                  aria-label={T.name(g.name)}
                  maxLength={40}
                  onChange={(e) => setDraft((d) => ({ ...d, [g.id]: e.target.value }))}
                  onBlur={() => commit(g)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commit(g);
                    if (e.key === 'Escape' && draft[g.id] !== undefined) {
                      e.stopPropagation();
                      setDraft((d) => {
                        const { [g.id]: _x, ...rest } = d; // eslint-disable-line @typescript-eslint/no-unused-vars
                        return rest;
                      });
                    }
                  }}
                />
                <span className="lc__muted pgroups__count">{T.count(g.panels.length)}</span>
                <span className="pgroups__show" title={T.showsHints[g.frame ? 'frame' : 'stripe']}>
                  <span className="menu__wheel-cap" aria-hidden="true">{T.showAs}</span>
                  <ModeWheel
                    label={T.showAsLabel(g.name)}
                    wrap={false}
                    value={g.frame ? 'frame' : 'stripe'}
                    onChange={(v) => {
                      const on = v === 'frame';
                      dispatch({ type: 'groupEdit', desk: win, id: g.id, frame: on });
                      tell(g.id, T.showsSet(g.name, on));
                    }}
                    options={(['stripe', 'frame'] as const).map((k) => ({ id: k, name: T.shows[k], hint: T.showsHints[k] }))}
                  />
                </span>
                <button
                  type="button"
                  className="note__x"
                  aria-label={T.remove(g.name)}
                  title={T.remove(g.name)}
                  onClick={() => {
                    const r = G.removeGroup(ws, win, g.id);
                    if (!r.removed) return;
                    const removed = r.removed;
                    dispatch({ type: 'groupRemove', desk: win, id: g.id });
                    tell('list', T.removed(g.name), () => {
                      dispatch({ type: 'groupRestore', removed });
                      say(T.restored(g.name));
                    });
                  }}
                >
                  ✕︎
                </button>
                {m(g.id)}
              </li>
            ))}
          </ul>
        </>
      )}
      {m('list')}
      <div className="layouts__tools">
        <button
          type="button"
          className="help__run"
          disabled={list.length >= G.GROUP_MAX}
          title={list.length >= G.GROUP_MAX ? T.full(G.GROUP_MAX) : undefined}
          onClick={() => {
            const name = T.defaultName(list.length + 1);
            dispatch({ type: 'groupAdd', desk: win, id: newId(), name });
            tell('list', T.created(name));
          }}
        >
          {T.newEmpty}
        </button>
        <GroupMode ws={ws} dispatch={dispatch} say={say} />
      </div>
    </section>
  );
}
