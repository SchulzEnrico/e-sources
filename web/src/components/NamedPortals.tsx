/**
 * A503 (F-290, Doc A503): Ansicht „Collections“ im Cockpit (bis A522 „Benannte Portale“) – alle Portale mit eigenem Namen mit ihren Seiten, zuordnen, aufrufen.
 * Haken und „Alle wählen“ wie in der Library. Tastatur: Tab durch Name, Farbe, Knöpfe und Seiten.
 */
import { type FormEvent, useMemo, useRef, useState } from 'react';
import { groups } from '../workspace/bookmarks';
import { opensOutside } from '../workspace/sourceOpen';
import * as SS from '../workspace/portalSets';
import { type CaseCall, casesOfSet } from '../workspace/caseSets';
import { CASE_SET_TEXT as ST, CATEGORY_TEXT, HOME_TEXT as H, NAMED_TEXT as T } from '../workspace/terms';
import type { MoveTarget } from '../workspace/move';
import type { ScreenSetup } from '../workspace/screen';
import type { PortalSet, Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import { hostOf, newId } from '../workspace/workspace';
import { CatPick, togglePicked } from './Bookmarks';
import { CaseCards } from './CaseCards';
import { CasesDialog, ColorSelect, NameRow } from './Cases';
import { FoldButton, useFold } from './Fold';
import { HomeEdit, HomePic, homeName } from './HomeEdit';
import { Icon } from './Icon';
import { MovePicker } from './Overview';
import { SiteIcon, useDisplay } from './SiteIcon';

export function NamedPortals(p: { ws: Workspace; dispatch: (a: Action) => void; deskName: (win: string) => string; onOpen: (id: string) => void; targets?: (id: string) => MoveTarget[]; whereOf?: (id: string) => string | null; onPlace?: (id: string, t: MoveTarget) => void; /** A504 (S9): Case mit allen seinen Portalen aufrufen */ onCase: (id: string) => void; win: string; call?: () => CaseCall; /** A507: Source Desk zeigen, wenn eine Case-Vorlage hier Portale angelegt hat */ showSources?: () => (() => void) | null; say: (t: string) => void }) {
  const { ws } = p; const [dialog, setDialog] = useState(false); const sets = ws.portalSets ?? []; const top = useRef<HTMLDivElement>(null);
  const [name, setName] = useState(''); const [pick, setPick] = useState<string | null>(null); const [into, setInto] = useState<string | null>(null); const [home, setHome] = useState<string | null>(null);
  const [gone, setGone] = useState<{ set: PortalSet; at: number } | null>(null);
  const focus = (sel: string) => window.setTimeout(() => top.current?.querySelector<HTMLElement>(sel)?.focus(), 0);
  const edit = (e: SS.SetEdit) => p.dispatch({ type: 'portalSet', edit: e });
  const taken = sets.some((s) => s.name.trim().toLowerCase() === name.trim().toLowerCase());
  const add = (e: FormEvent) => { e.preventDefault(); if (!name.trim() || taken) return; const id = newId(); edit({ k: 'new', id, name }); setName(''); setPick(id); setGone(null); p.say(T.added(name.trim())); focus(`[data-set="${id}"] .sset__find`); };
  return (
    <div className="srcc sset" ref={top}>
      <CaseCards ws={ws} dispatch={p.dispatch} say={p.say} onCase={p.onCase} desk={p.call && (() => p.call!().setup)} onManage={() => setDialog(true)} />
      <h3 className="cases__subhead sset__head">{T.mode}</h3>
      <p className="srcc__intro">{T.intro}</p>
      <form className="sset__new" onSubmit={add}>
        <label className="srcc__filter-label"><span>{T.newLabel}</span><input className="radar__filter srcc__filter" value={name} maxLength={60} placeholder={T.newHint} onChange={(e) => setName(e.target.value)} /></label>
        <button type="submit" aria-disabled={!name.trim() || taken}><Icon name="plus" className="icon icon--inline" /> {T.add}</button>
        {taken && <span className="sset__say" role="status">{T.taken}</span>}
      </form>
      {gone && (
        <p className="sset__gone" role="status">{T.deleted(gone.set.name)}{' '}
          <button type="button" onClick={() => { edit({ k: 'back', set: gone.set, at: gone.at }); setGone(null); focus(`[data-set="${gone.set.id}"] .sset__go`); }}><Icon name="undo" className="icon icon--inline" /> {T.undo}</button>
        </p>
      )}
      {dialog && <CasesDialog ws={ws} dispatch={p.dispatch} say={p.say} call={p.call} onCase={(id) => { setDialog(false); p.onCase(id); }} onClose={() => setDialog(false)} />}
      {!sets.length && <p className="overview__empty">{T.empty}</p>}
      <div className="sset__list">
        {sets.map((s, i) => (
          <SetCard key={s.id} ws={ws} set={s} picking={pick === s.id} deskName={p.deskName} edit={edit} say={p.say} onOpen={() => p.onOpen(s.id)}
            place={p.targets && p.onPlace && { on: into === s.id, toggle: () => { if (into === s.id) focus(`[data-set="${s.id}"] .sset__into`); setInto(into === s.id ? null : s.id); }, targets: () => p.targets!(s.id), from: p.whereOf?.(s.id) ?? null, here: p.win, pick: (t) => { setInto(null); p.onPlace!(s.id, t); } }}
            home={{ on: home === s.id, toggle: () => { setHome(home === s.id ? null : s.id); focus(home === s.id ? `[data-set="${s.id}"] .sset__home` : `[data-set="${s.id}"] .homeplace [aria-pressed=true]`); }, desk: p.call && (() => p.call!().setup) }}
            onPick={(on) => { setPick(on ? s.id : null); focus(on ? `[data-set="${s.id}"] .sset__find` : `[data-set="${s.id}"] .sset__assign`); }}
            onDelete={() => { setGone({ set: s, at: i }); edit({ k: 'delete', id: s.id }); p.say(T.deleted(s.name)); focus('.sset__gone button'); }} />
        ))}
      </div>
    </div>
  );
}

function SetCard(p: { ws: Workspace; set: PortalSet; picking: boolean; deskName: (win: string) => string; edit: (e: SS.SetEdit) => void; say: (t: string) => void; onOpen: () => void; place?: { on: boolean; toggle: () => void; targets: () => MoveTarget[]; /** offen auf diesem anderen Desk */ from: string | null; here: string; pick: (t: MoveTarget) => void }; /** A537 (P4) */ home: { on: boolean; toggle: () => void; desk?: () => ScreenSetup }; onPick: (on: boolean) => void; onDelete: () => void }) {
  const { ws, set: s } = p; const show = useDisplay(); const pages = SS.pagesOf(ws, s); const desks = SS.desksOfSet(ws, s.id); const inCases = casesOfSet(ws, s.id).map((c) => c.name);
  return (
    <section className="cases__space sset__card" data-set={s.id} aria-label={T.card(s.name, pages.length)}>
      <NameRow id={s.id} name={s.name} color={s.tint?.accent ?? s.tint?.frame} heading onRename={(name) => { p.edit({ k: 'name', id: s.id, name }); }}>
        <ColorSelect value={s.tint?.accent} label={T.colorOf(s.name)} onPick={(color) => p.edit({ k: 'color', id: s.id, color })} />
        <button type="button" title={T.remove(s.name)} aria-label={T.remove(s.name)} onClick={p.onDelete}><Icon name="trash" className="icon icon--inline" /></button>
      </NameRow>
      <p className="sset__at">{desks.length ? T.on(desks.map(p.deskName).join(', ')) : T.off} · {T.pages(pages.length)}{inCases.length ? ` · ${ST.inCases(inCases)}` : ''}</p>
      {s.home && <p className="sset__at homeplace__at"><HomePic home={s.home} /> {H.at(homeName(s.home))}</p>}
      <div className="sset__do">
        <button type="button" className="sset__go" onClick={p.onOpen}><Icon name="collection" className="icon icon--inline" /> {T.open}</button>
        {p.place && <button type="button" className="sset__into" aria-expanded={p.place.on} title={T.intoHint} onClick={p.place.toggle}>{T.into}</button>}
        <button type="button" className="sset__home" aria-expanded={p.home.on} title={H.hint} onClick={p.home.toggle}>{H.button}</button>
        <button type="button" className="sset__assign" aria-expanded={p.picking} onClick={() => p.onPick(!p.picking)}>{p.picking ? T.done : T.assign}</button>
      </div>
      {p.place?.on && <MovePicker title={T.intoTitle(s.name)} note={p.place.from ? T.reloads(p.place.from) : undefined} whole={false} targets={p.place.targets()} here={p.place.here} winName={p.deskName} onPick={p.place.pick} onCancel={p.place.toggle} />}
      {p.home.on && <HomeEdit ws={ws} set={s} desk={p.home.desk} onSet={(home) => p.edit({ k: 'home', id: s.id, ...(home ? { home } : {}) })} say={p.say} onClose={p.home.toggle} />}
      {p.picking && <Picker ws={ws} set={s} edit={p.edit} />}
      {pages.length > 0 && (
        <ul className="srcc__list" aria-label={T.pagesOf(s.name)}>
          {pages.map((g) => (
            <li key={g.url} className="srcc__row sset__row" title={g.url}>
              <SiteIcon url={g.url} on={show.favicons} />
              <span className="srcc__title">{g.title}</span>
              {!g.source && <span className="sset__tag" title={T.seenHint}>{T.seen}</span>}
              {opensOutside(ws, g.url) && <span className="sset__tag" title={T.outHint}>{T.out}</span>}
              <button type="button" className="sset__x" title={T.drop(g.title)} aria-label={T.drop(g.title)} onClick={(e) => {
                const row = e.currentTarget.closest('li'); const to = (row?.nextElementSibling ?? row?.previousElementSibling)?.querySelector<HTMLElement>('.sset__x') ?? row?.closest('section')?.querySelector<HTMLElement>('.sset__assign');
                p.edit({ k: 'drop', id: s.id, url: g.url }); p.say(T.dropped(g.title)); window.setTimeout(() => to?.focus(), 0);
              }}><Icon name="close" size={11} /></button>
            </li>
          ))}
        </ul>
      )}
      {!pages.length && !p.picking && <p className="help__text">{T.noPages}</p>}
    </section>
  );
}

/** Lesezeichen zuordnen: gilt sofort, ohne „Speichern“ */
function Picker(p: { ws: Workspace; set: PortalSet; edit: (e: SS.SetEdit) => void }) {
  const [query, setQuery] = useState(''); const show = useDisplay();
  const picked = useMemo(() => new Set(p.set.sources), [p.set.sources]);
  const set = (n: Set<string>) => p.edit({ k: 'sources', id: p.set.id, ids: [...n] });
  const fold = useFold(!!query.trim());
  const list = groups(p.ws, null, query).filter((g) => g.items.length);
  return (
    <div className="sset__pick" role="group" aria-label={T.assignTo(p.set.name)}>
      <label className="srcc__filter-label"><span>{T.find}</span>
        <input className="radar__filter srcc__filter sset__find" type="search" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape' && query) { e.preventDefault(); e.stopPropagation(); setQuery(''); } }} /></label>
      {!p.ws.bookmarks.length && <p className="help__text">{T.noSources}</p>}
      {!!p.ws.bookmarks.length && !list.length && <p className="help__text">{T.none}</p>}
      {list.map((g) => { const name = g.category?.name ?? CATEGORY_TEXT.none; const key = g.category?.id ?? 'none'; return (
        <section key={key} aria-label={name}>
          <h4 className="srcc__cat">{name} <span className="bm-cat__count">{g.items.length}</span></h4>
          <CatPick name={name} ids={g.items.map((b) => b.id)} picked={picked} setPicked={set} />
          <ul className="srcc__list">{fold.cut(key, g.items).map((b) => (
            <li key={b.id}><label className="srcc__row" title={b.url}><input type="checkbox" className="bm-pick" checked={picked.has(b.id)} onChange={() => set(togglePicked(picked, b.id))} /><SiteIcon url={b.url} on={show.favicons} /><span className="srcc__title">{b.title}</span><span className="srcc__host">{hostOf(b.url)}</span></label></li>
          ))}</ul>
          <FoldButton fold={fold} id={key} name={name} ids={g.items.map((b) => b.id)} picked={picked} />
        </section>
      ); })}
    </div>
  );
}
