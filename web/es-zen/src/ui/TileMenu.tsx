/** A353 (Enrico 16:51): Lange drücken auf eine Kachel – Menü mit Anpassen, Verschieben, Entfernen. Auch Rechtsklick und Kontextmenü-Taste. */
import { type KeyboardEvent, type MouseEvent, type PointerEvent, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { poolById } from '../model/pool';
import { canShare } from '../model/share';
import { update, useZen } from '../model/store';
import { FoodForm } from './FoodForm';
import { UNITS, parseVal } from '../model/units';
import { ApplyChanges, focusApply } from './Apply';
import { useRenamed } from './Renamed';
import { Sheet } from './Sheet';
import * as O from '../model/often';
import { PinMark, pinSay } from './Often';

const HOLD_MS = 480;
/**
 * A427: Langes Drücken, Rechtsklick, Kontextmenü-Taste und Shift+F10 öffnen das Kachel-Menü – ein Baustein für alle Kacheln
 * (eigene Kacheln, Körper, Arbeit und Erholung). `onClick` öffnet nur, wenn nicht gerade lange gedrückt wurde.
 */
export function useHold(onMenu: (() => void) | undefined, onOpen: () => void) {
  const t = useRef(0);
  const at = useRef<[number, number]>([0, 0]);
  const held = useRef(false);
  const stop = () => window.clearTimeout(t.current);
  const down = (e: PointerEvent) => {
    held.current = false;
    if (!onMenu || e.button !== 0) return;
    at.current = [e.clientX, e.clientY];
    stop();
    t.current = window.setTimeout(() => { held.current = true; navigator.vibrate?.(10); onMenu(); }, HOLD_MS);
  };
  return {
    'aria-haspopup': onMenu ? ('dialog' as const) : undefined,
    onPointerDown: down, onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop,
    onPointerMove: (e: PointerEvent) => { if (Math.hypot(e.clientX - at.current[0], e.clientY - at.current[1]) > 10) stop(); },
    onContextMenu: (e: MouseEvent) => { if (!onMenu) return; e.preventDefault(); stop(); if (!held.current) { held.current = true; onMenu(); } },
    onKeyDown: (e: KeyboardEvent) => { held.current = false; if (onMenu && (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) { e.preventDefault(); onMenu(); } },
    onClick: (e: MouseEvent) => { if (held.current && e.detail !== 0) { held.current = false; return; } held.current = false; onOpen(); },
  };
}

export function TileButton(props: { tile: D.Tile; onOpen: () => void; onMenu?: () => void; /** A425 (O8): in „Oft genutzt“ angeheftet */ pinned?: boolean; /** A432: Ortsname fürs Feedback (Schlaf an beiden Stellen „Kachel Schlaf“) */ fb?: string }) {
  const hold = useHold(props.onMenu, props.onOpen);
  return (
    <button type="button" className="tile" data-fb={props.fb ?? 'Kachel'} {...hold}>
      {props.tile.name}<PinMark on={!!props.pinned} />{props.pinned && <span className="sr">{pinSay(true)}</span>}
    </button>
  );
}

/**
 * A427 (Offen aus A426): Kachel-Menü für feste Kacheln (Körper, Arbeit und Erholung) – sie lassen sich nicht umbenennen,
 * verschieben oder entfernen, deshalb nur Eintragen, Anheften/Lösen und bei Körperwerten „Werte auswählen“.
 */
export function FixedMenu(props: { profile: D.Profile; pinKey: string; title: string; sub: string; onOpen: () => void; onClose: () => void; /** Körper: welche Werte als Kachel stehen */ onSetup?: () => void }) {
  const on = O.isPinned(props.profile, props.pinKey);
  return (
    <Sheet place="Kachel-Menü" title={props.title} sub={props.sub} onClose={props.onClose}>
      <button type="button" className="btn btn--wide" onClick={props.onOpen}><Icon name="plus" size={18} /> Eintragen</button>
      <button type="button" className="btn btn--wide" aria-pressed={on} onClick={() => update((s) => D.editProfile(s, props.profile.id, (x) => O.togglePin(x, props.pinKey)))}><Icon name="pin" size={18} /> {on ? 'In „Oft genutzt“ angeheftet – lösen' : 'In „Oft genutzt“ anheften'}</button>
      {props.onSetup && <button type="button" className="btn btn--wide" onClick={props.onSetup}><Icon name="pulse" size={18} /> <span>Werte auswählen<small className="soft">Welche Körperwerte hier als Kachel stehen</small></span></button>}
    </Sheet>
  );
}

export function TileMenu(props: { profile: D.Profile; tile: D.Tile; onClose: () => void; onOpen: () => void; onEdit: () => void; /** A378: Teilen-Menü (nur eigene Produkte, Gerichte, Mischungen, Kacheln mit eigener Größe) */ onShare?: () => void; /** A379: gegen ein anderes eigenes Produkt oder eine neue Sorte tauschen (Essen, Trinken) */ onSwap?: () => void; state?: Pick<D.State, 'foods'>; onGone: (t: D.Tile, at: number) => void }) {
  const tile = props.profile.tiles.find((t) => t.id === props.tile.id) ?? props.tile;
  const mine = props.profile.tiles.filter((t) => t.cat === tile.cat);
  const i = mine.findIndex((t) => t.id === tile.id);
  const move = (d: -1 | 1) => update((s) => D.moveTile(s, props.profile.id, tile.id, d));
  return (
    <Sheet place="Kachel-Menü" title={tile.name} sub={`Kachel ${i + 1} von ${mine.length}`} onClose={props.onClose}>
      <button type="button" className="btn btn--wide" onClick={props.onOpen}><Icon name="plus" size={18} /> Eintragen</button>
      <button type="button" className="btn btn--wide" onClick={props.onEdit}><Icon name="rename" size={18} /> Anpassen – Name, Größe, Nährwerte, Hersteller</button>
      {props.onSwap && (tile.cat === 'essen' || tile.cat === 'trinken') && <button type="button" className="btn btn--wide" onClick={props.onSwap}><Icon name="sync" size={18} /> <span>Austauschen – andere Sorte<small className="soft">Gegen ein eigenes Produkt, an derselben Stelle</small></span></button>}
      {props.onShare && props.state && canShare(props.state, tile) && <button type="button" className="btn btn--wide" onClick={props.onShare}><Icon name="share" size={18} /> <span>Teilen …<small className="soft">Als Link mit QR-Code, ohne deine Einträge</small></span></button>}
      {/* A425 (O8): anheften oder lösen auch hier */}
      <button type="button" className="btn btn--wide" aria-pressed={O.isPinned(props.profile, `t:${tile.id}`)} onClick={() => update((s) => D.editProfile(s, props.profile.id, (x) => O.togglePin(x, `t:${tile.id}`)))}><Icon name="pin" size={18} /> {O.isPinned(props.profile, `t:${tile.id}`) ? 'In „Oft genutzt“ angeheftet – lösen' : 'In „Oft genutzt“ anheften'}</button>
      <button type="button" className="btn btn--wide" aria-disabled={i === 0} onClick={() => move(-1)}><Icon name="arrowLeft" size={18} /> Nach vorn</button>
      <button type="button" className="btn btn--wide" aria-disabled={i === mine.length - 1} onClick={() => move(1)}><Icon name="arrowRight" size={18} /> Nach hinten</button>
      <button type="button" className="btn btn--wide" onClick={() => { const at = props.profile.tiles.findIndex((t) => t.id === tile.id); update((s) => D.removeTile(s, props.profile.id, tile.id)); props.onGone(tile, at); }}><Icon name="trash" size={18} /> Entfernen – Einträge bleiben</button>
    </Sheet>
  );
}

/**
 * Kachel aus der Liste anpassen: Name und wie groß deine Tasse, Scheibe … ist. Eigene Produkte öffnen ihr ganzes Formular.
 * A409 (F-282): „Änderungen übernehmen“ statt „Speichern“ – rot umrandet, sobald etwas abweicht; das Fenster bleibt offen, „Fertig“ schließt.
 * Offene Änderungen werden nie still verworfen.
 */
export function TileEdit(props: { profile: D.Profile; tile: D.Tile; onClose: () => void; onBack: () => void }) {
  const live = props.profile.tiles.find((t) => t.id === props.tile.id) ?? props.tile;
  const base = poolById(live.ref)?.base;
  const usual = poolById(live.ref)?.per ?? {};
  const sized = base ? live.units.filter((u) => u !== base && UNITS[u]) : [];
  const sizeOf = (t: D.Tile) => Object.fromEntries(sized.map((u) => [u, String(t.per?.[u] ?? usual[u] ?? '').replace('.', ',')]));
  const [name, setName] = useState(live.name);
  const [size, setSize] = useState<Record<string, string>>(() => sizeOf(live));
  const [warn, setWarn] = useState(false); const ren = useRenamed(props.profile.id);
  // A409 (Doc A409 K4): Nährwerte, Packung oder Hersteller einer Kachel aus der Liste – daraus wird ein eigenes Produkt an derselben Stelle
  // A410: Vorlage beim Öffnen festhalten – nach „Änderungen übernehmen“ zeigt die Kachel aufs eigene Produkt, `poolSeed` gäbe dann nichts mehr und das Fenster fiele samt Meldung zurück
  const zen = useZen(); const [seed] = useState(() => D.poolSeed(zen, live)); const [own, setOwn] = useState(false);
  const made = !poolById(live.ref); // schon eigenes Produkt: „Zurück“ schließt, statt die alte Vorlage noch einmal anzubieten
  const bad = (u: string) => !!size[u]!.trim() && !((parseVal(size[u]!)?.v ?? 0) > 0);
  const twin = props.profile.tiles.some((t) => t.id !== live.id && D.sameTile(t, { name: name.trim(), cat: live.cat }));
  const stored = sizeOf(live);
  const changed = name.trim() !== live.name || sized.some((u) => (parseVal(size[u]!)?.v ?? null) !== (parseVal(stored[u]!)?.v ?? null));
  const differs = changed && !!name.trim() && !twin && !sized.some(bad);
  const apply = (): string => {
    const per = Object.fromEntries(sized.flatMap((u) => { const v = parseVal(size[u]!)?.v; return v && v !== usual[u] ? [[u, v]] : []; }));
    const { per: _old, ...rest } = live;
    let hit = false;
    update((s) => { const r = D.editTile(s, props.profile.id, { ...rest, name: name.trim(), ...(Object.keys(per).length ? { per } : {}) }); hit = r.profiles.find((p) => p.id === props.profile.id)?.tiles.some((t) => t.id === live.id) ?? false; return r; });
    setWarn(false); if (hit && name.trim() !== live.name) ren.ask('tile', live.id, { name: live.name });
    return hit ? 'Kachel geändert ✓' : 'Nicht übernommen: Kachel nicht gefunden. Bitte die Seite neu laden.';
  };
  const done = () => { if (changed) { setWarn(true); focusApply(); return; } props.onClose(); };
  const discard = props.onClose; // „Fertig“ gedrückt, dann „Verwerfen“: ohne Übernehmen schließen
  if (own && seed) return <FoodForm seed={seed} swapOf={live.id} cat={seed.cat as 'essen' | 'trinken'} profile={props.profile} onBack={() => (made ? props.onClose() : setOwn(false))} onClose={props.onClose} />;
  return (
    <Sheet place="Kachel anpassen" title="Kachel anpassen" sub={live.name} onClose={props.onClose} onBack={props.onBack} foot={<button type="button" className="go" onClick={done}>Fertig</button>}>
      <label className="field">Name<input data-first="" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" aria-invalid={!name.trim() || twin} /></label>
      {twin && <p className="err" role="alert">Eine Kachel mit diesem Namen gibt es hier schon.</p>}
      {sized.map((u) => (
        <div key={u}><label className="field">Meine {UNITS[u]!.one}: wie viel {base} passt hinein bzw. wiegt sie?<input value={size[u]} inputMode="decimal" autoComplete="off" aria-invalid={bad(u)} onChange={(e) => setSize({ ...size, [u]: e.target.value })} /></label>
          {bad(u) && <p className="err" role="alert">Bitte eine Zahl eingeben.</p>}<p className="hint hint--left">Üblich sind etwa {usual[u]} {base}.</p></div>
      ))}
      <ApplyChanges label="Kachel ändern" differs={differs} onApply={apply} warn={warn} onDiscard={discard}
        hint="Änderst du oben etwas, ist der Knopf rot umrandet. Bei einem neuen Namen fragt ES-zen, ob frühere Einträge mit umbenannt werden sollen." />
      {ren.el}
      {seed && !made && <button type="button" className="btn btn--wide" onClick={() => { if (changed) { setWarn(true); focusApply(); return; } setOwn(true); }}><Icon name="rename" size={18} /> <span>Nährwerte, Packung oder Hersteller ändern<small className="soft">Hat sich etwas geändert? Daraus wird dein eigenes Produkt an derselben Stelle</small></span></button>}
      <p className="hint hint--left">Einheit, Menge und „Dazu“ stellst du beim Antippen der Kachel ein. Mit „Änderungen übernehmen“ dort merkst du sie als Vorgabe.</p>
    </Sheet>
  );
}
