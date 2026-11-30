/**
 * V222 (F-230 Option D, Doc „Abgleich“ AB4/AB5/AB6): Vorschau am Ort vor dem Abgleich – wie ein Blatt Papier:
 * Kopf mit Zahlen, darunter Gruppen (Konflikte zuerst, dann geändert, neu, in der Datei nicht mehr da) mit Haken je Zeile.
 * Konflikte: je Feld ein Umschalt-Rad „E-Sources · Datei“, vorgewählt E-Sources. Esc bricht ab, alles mit der Tastatur.
 */
import type { KeyboardEvent } from 'react';
import type { Workspace } from '../workspace/types';
import type { SyncItem, SyncItemKind, SyncPlan } from '../workspace/resync';
import { notesOf, titleOf } from '../workspace/notes';
import { RESYNC_TEXT as T } from '../workspace/terms';
import { ModeWheel } from './ModeWheel';

export type SyncState = { plan: SyncPlan; name: string; pick: Record<string, boolean>; side: Record<string, 'file' | 'mine'> };

const ORDER: SyncItemKind[] = ['conflict', 'changed', 'new', 'gone'];
const cut = (s: string, n = 60) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function SyncPreview(p: { ws: Workspace; state: SyncState; onChange: (s: SyncState) => void; onGo: (s: SyncState) => void; onCancel: () => void }) {
  const { plan } = p.state;
  const titles = new Map([...notesOf(p.ws), ...notesOf(plan.scratch)].map((n) => [n.id, titleOf(n)]));
  /** Wert lesbar: ja/nein, leer, Vorgänger als Namen */
  const show = (f: string, v: unknown): string => {
    if (v === undefined || v === null || v === '') return T.empty;
    if (typeof v === 'boolean') return v ? T.yes : T.no;
    if (f === 'preds')
      return cut(
        String(v)
          .split(' ')
          .map((x) => {
            const [id, rel, lag] = x.split(':');
            const nm = titles.get(id.replace(/^\?/, '')) ?? '?';
            return `${nm}${rel && rel !== 'EA' ? ` ${rel}` : ''}${lag && lag !== '0' ? ` ${Number(lag) > 0 ? '+' : ''}${lag} T` : ''}`;
          })
          .join(', '),
        80,
      );
    if (f === 'nb' || f === 'due') return String(v).split('-').reverse().join('.');
    return cut(String(v).replace(/\s+/g, ' '));
  };
  const picked = (it: SyncItem) => p.state.pick[it.key] ?? it.pick;
  const count = (k: SyncItemKind) => plan.items.filter((i) => i.kind === k).length;
  const esc = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      p.onCancel();
    }
  };
  return (
    <div className="pjx__ask pjx__sync" role="group" aria-label={T.head(p.state.name)} onKeyDown={esc}>
      <p className="fbq__label">{T.head(p.state.name)}</p>
      <p className="lc__muted">{T.counts({ new: count('new'), changed: count('changed'), conflict: count('conflict'), gone: count('gone'), same: plan.same, mineOnly: plan.mineOnly })}</p>
      {ORDER.filter((k) => count(k)).map((k) => (
        <section key={k} className="pjx__group" aria-label={T.group[k]}>
          <p className="pjx__ghead">{T.group[k]}</p>
          <p className="lc__muted">{T.groupHint[k]}</p>
          <ul className="pjx__list">
            {plan.items
              .filter((i) => i.kind === k)
              .map((it, ix) => (
                <li key={it.key} className="pjx__item">
                  <label>
                    <input
                      type="checkbox"
                      checked={picked(it)}
                      autoFocus={ix === 0 && k === ORDER.find((x) => count(x))}
                      onChange={(e) => p.onChange({ ...p.state, pick: { ...p.state.pick, [it.key]: e.target.checked } })}
                    />{' '}
                    {k === 'gone' ? T.archive(it.title) : T.take(it.title)}
                  </label>
                  {it.byName && <span className="pjx__warn"> · {T.byName}</span>}
                  {it.fields.length > 0 && (
                    <ul className="pjx__fields">
                      {it.fields.map((fl) => {
                        const key = `${it.key}|${fl.f}`;
                        const name = T.field[fl.f] ?? fl.f;
                        return (
                          <li key={fl.f}>
                            <span className="pjx__fname">{name}:</span> {T.mine} „{show(fl.f, fl.mine)}“ · {T.file} „{show(fl.f, fl.file)}“
                            {fl.conflict && (
                              <ModeWheel
                                className="pjx__side"
                                label={T.sideLabel(name, it.title)}
                                value={p.state.side[key] ?? 'mine'}
                                disabled={!picked(it)}
                                options={[
                                  { id: 'mine', name: T.mine },
                                  { id: 'file', name: T.file },
                                ]}
                                onChange={(v) => p.onChange({ ...p.state, side: { ...p.state.side, [key]: v as 'file' | 'mine' } })}
                              />
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              ))}
          </ul>
        </section>
      ))}
      <p className="lc__muted">{T.hint}</p>
      <span className="pjx__btns">
        <button type="button" className="help__run lc__primary" onClick={() => p.onGo(p.state)}>
          {T.go}
        </button>
        <button type="button" className="help__run" onClick={p.onCancel}>
          {T.cancel}
        </button>
      </span>
    </div>
  );
}
