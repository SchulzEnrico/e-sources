/**
 * A522 (F-278, Doc „A522 Eigener Desk je Gerät“, G4–G6, G10; Kommentar Enrico 25.12.: „im Header sichtbar … und wenn man dann ein
 * gerätfremdes Desk öffnet, sollte das auch irgendwo offensichtlich erkenntlich sein“): Name des Geräts im Kopf, Rad „Desk von“, Kopie.
 *
 * Das Rad wählt nur, erst „Zeigen“ schaltet um: Beim Wechsel laden alle Portale neu, ein versehentlicher Dreh würde Eingaben verwerfen.
 */
import { type FormEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { deviceList, deviceName, isBlank, ownDevice, setFor, takeSet } from '../workspace/deviceDesks';
import { DEVICE_TEXT as T } from '../workspace/terms';
import type { DeskSet, Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import { MAIN_NAME } from '../workspace/windows';
import { Icon } from './Icon';
import { ModeWheel } from './ModeWheel';

type P = { ws: Workspace; dispatch: (a: Action) => void; say: (t: string) => void };
const stamp = () => new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });

/** Zeigt dieses Gerät gerade die Desks eines anderen? */
export const deskAway = (ws: Workspace): boolean => !!ws.deskOwner && ws.deskOwner !== ownDevice();
const back = (p: P) => { const own = ownDevice(); p.dispatch({ type: 'deskFrom', id: own }); p.say(T.shown(deviceName(p.ws, own))); };
const copy = (p: P, from: string) => { const n = deviceName(p.ws, from); p.dispatch({ type: 'deskCopy', from, own: ownDevice(), name: T.copyName(MAIN_NAME, n, stamp()) }); p.say(T.copied(n)); };

/** Name dieses Geräts im Kopf; Klick öffnet „Desk von“ */
export function DeviceTag(p: P) {
  const own = ownDevice(); const { ws } = p; const list = deviceList(ws); const shown = ws.deskOwner ?? own; const away = shown !== own;
  const [open, setOpen] = useState(false); const [pick, setPick] = useState(shown); const [name, setName] = useState('');
  const btn = useRef<HTMLButtonElement>(null); const pop = useRef<HTMLDivElement>(null); const [at, setAt] = useState({ left: 8, top: 40 });
  const close = (focus = true) => { setOpen(false); if (focus) window.setTimeout(() => btn.current?.focus(), 0); };
  const toggle = () => {
    if (open) return close();
    setPick(list.find((d) => d.id !== shown)?.id ?? shown); setName(list.find((d) => d.id === own)?.plain ?? ''); setOpen(true);
  };
  useLayoutEffect(() => {
    if (!open || !btn.current || !pop.current) return;
    const r = btn.current.getBoundingClientRect(); const w = pop.current.offsetWidth;
    setAt({ left: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)), top: r.bottom + 6 });
    pop.current.querySelector<HTMLElement>('[role="slider"], input')?.focus();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => { const t = e.target as Node; if (!pop.current?.contains(t) && !btn.current?.contains(t)) close(false); };
    document.addEventListener('pointerdown', out, true);
    return () => document.removeEventListener('pointerdown', out, true);
  });
  const rename = (e: FormEvent) => { e.preventDefault(); if (!name.trim()) return; p.dispatch({ type: 'deviceName', id: own, name, now: Date.now() }); p.say(T.renamed(name.trim())); close(); };
  const label = deviceName(ws, shown) || T.unnamed; const other = list.find((d) => d.id === pick);
  return (
    <span className={`devtag${away ? ' is-away' : ''}`}>
      <button ref={btn} type="button" className="devtag__name" aria-haspopup="dialog" aria-expanded={open} title={away ? T.awayHint(label) : T.ownHint(label)} aria-label={away ? T.awayLabel(label) : T.ownLabel(label)} onClick={toggle}>
        {away ? T.from(label) : label}
      </button>
      {away && <button type="button" className="devtag__back" title={T.backHint} aria-label={`${T.back} – ${T.backHint}`} onClick={() => back(p)}><Icon name="undo" size={12} /> <span className="devtag__word">{T.back}</span></button>}
      {open && createPortal(
        <div ref={pop} className="devpop" role="dialog" aria-label={T.head} style={at} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }}>
          <button type="button" className="devpop__x" aria-label={T.close} title={T.close} onClick={() => close()}><Icon name="close" size={12} /></button>
          {list.length > 1 ? (
            <section aria-label={T.head}>
              <h3>{T.head}</h3>
              <ModeWheel label={T.head} options={list.map((d) => ({ id: d.id, name: d.id === own ? T.thisOne(d.name) : d.name, icon: 'desk' as const }))} value={pick} onChange={setPick} />
              <p className="devpop__note">{pick === shown ? T.isShown : pick === own ? T.ownNote : T.sameNote(other?.name ?? '')}</p>
              <div className="devpop__do">
                <button type="button" aria-disabled={pick === shown} onClick={() => { if (pick === shown) return; p.dispatch({ type: 'deskFrom', id: pick }); p.say(T.shown(other?.name ?? '')); close(); }}>{T.show}</button>
                {pick !== own && <button type="button" title={T.copyHint} onClick={() => { copy(p, pick); close(); }}>{T.copy}</button>}
              </div>
            </section>
          ) : <p className="devpop__note">{T.alone}</p>}
          <form onSubmit={rename}>
            <label><span>{T.nameLabel}</span><input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></label>
            <button type="submit" aria-disabled={!name.trim()}>{T.save}</button>
          </form>
        </div>,
        document.body,
      )}
    </span>
  );
}

/** G6: leerer Desk auf einem neuen Gerät – Angebot, einen vorhandenen zu holen */
export function DeviceHint(p: P) {
  const own = ownDevice(); const [off, setOff] = useState(false);
  if (off || p.ws.deskOwner !== own || !isBlank(takeSet(p.ws))) return null;
  const list = deviceList(p.ws).filter((d) => d.id !== own && !isBlank(setFor(p.ws, d.id) as DeskSet | undefined));
  if (!list.length) return null;
  return (
    <div className="devhint" role="region" aria-label={T.emptyHead}>
      <button type="button" className="devhint__x" aria-label={T.close} title={T.close} onClick={() => setOff(true)}><Icon name="close" size={12} /></button>
      <span>{T.emptyHead}</span>
      {list.map((d) => <button key={d.id} type="button" onClick={() => copy(p, d.id)}>{T.copyFrom(d.name)}</button>)}
    </div>
  );
}

/** Ein weiteres Fenster, dessen Desk gerade nicht gezeigt wird, weil das Gerät die Desks eines anderen zeigt */
export function DeviceAway(p: P) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const n = deviceName(p.ws, p.ws.deskOwner);
  return (
    <main className="parked" aria-labelledby="away-title">
      <h1 id="away-title" ref={ref} tabIndex={-1}>{T.windowAway(n)}</h1>
      <p>{T.windowNote}</p>
      <div className="parked__actions"><button type="button" onClick={() => back(p)}>{T.back}</button></div>
    </main>
  );
}

/** Geräte im Fenster „Abgleich zwischen Geräten“ */
export function DeviceRows(p: P & { when: (name: string) => string | null }) {
  const own = ownDevice(); const [ask, setAsk] = useState<string | null>(null);
  return (
    <ul className="sync__vlist devrows">
      {deviceList(p.ws).map((d) => { const at = p.when(d.name) ?? p.when(d.plain); return (
        <li key={d.id}>
          <span><strong>{d.id === own ? T.thisOne(d.name) : d.name}</strong>{at ? ` · ${T.sent(at)}` : ''}</span>
          {d.id !== own && d.id !== p.ws.deskOwner && (ask === d.id
            ? <span className="devrows__ask">{T.dropAsk(d.name)} <button data-del="" type="button" autoFocus onClick={() => { p.dispatch({ type: 'deviceDrop', id: d.id, own, now: Date.now() }); p.say(T.dropped(d.name)); setAsk(null); }}>{T.dropYes}</button> <button type="button" onClick={() => setAsk(null)}>{T.dropNo}</button></span>
            : <button type="button" aria-label={T.dropLabel(d.name)} title={T.dropLabel(d.name)} onClick={() => setAsk(d.id)}><Icon name="trash" size={13} /></button>)}
        </li>
      ); })}
    </ul>
  );
}
