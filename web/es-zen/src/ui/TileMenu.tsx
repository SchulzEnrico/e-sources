/** A353 (Enrico 16:51): Lange drücken auf eine Kachel – Menü mit Anpassen, Verschieben, Entfernen. Auch Rechtsklick und Kontextmenü-Taste. */
import { type PointerEvent, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { poolById } from '../model/pool';
import { canShare } from '../model/share';
import { update } from '../model/store';
import { UNITS, parseVal } from '../model/units';
import { Sheet } from './Sheet';

const HOLD_MS = 480;
export function TileButton(props: { tile: D.Tile; onOpen: () => void; onMenu?: () => void }) {
  const t = useRef(0);
  const at = useRef<[number, number]>([0, 0]);
  const held = useRef(false);
  const stop = () => window.clearTimeout(t.current);
  const down = (e: PointerEvent) => {
    held.current = false;
    if (!props.onMenu || e.button !== 0) return;
    at.current = [e.clientX, e.clientY];
    stop();
    t.current = window.setTimeout(() => { held.current = true; navigator.vibrate?.(10); props.onMenu!(); }, HOLD_MS);
  };
  return (
    <button type="button" className="tile" data-fb="Kachel" aria-haspopup={props.onMenu ? 'dialog' : undefined} onPointerDown={down} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onPointerMove={(e) => { if (Math.hypot(e.clientX - at.current[0], e.clientY - at.current[1]) > 10) stop(); }}
      onContextMenu={(e) => { if (!props.onMenu) return; e.preventDefault(); stop(); if (!held.current) { held.current = true; props.onMenu(); } }}
      onKeyDown={(e) => { held.current = false; if (props.onMenu && (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) { e.preventDefault(); props.onMenu(); } }}
      onClick={(e) => { if (held.current && e.detail !== 0) { held.current = false; return; } held.current = false; props.onOpen(); }}>
      {props.tile.name}
    </button>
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
      <button type="button" className="btn btn--wide" onClick={props.onEdit}><Icon name="rename" size={18} /> Anpassen – Name, Größe, Nährwerte</button>
      {props.onSwap && (tile.cat === 'essen' || tile.cat === 'trinken') && <button type="button" className="btn btn--wide" onClick={props.onSwap}><Icon name="sync" size={18} /> <span>Austauschen – andere Sorte<small className="soft">Gegen ein eigenes Produkt, an derselben Stelle</small></span></button>}
      {props.onShare && props.state && canShare(props.state, tile) && <button type="button" className="btn btn--wide" onClick={props.onShare}><Icon name="share" size={18} /> <span>Teilen …<small className="soft">Als Link mit QR-Code, ohne deine Einträge</small></span></button>}
      <button type="button" className="btn btn--wide" aria-disabled={i === 0} onClick={() => move(-1)}><Icon name="arrowLeft" size={18} /> Nach vorn</button>
      <button type="button" className="btn btn--wide" aria-disabled={i === mine.length - 1} onClick={() => move(1)}><Icon name="arrowRight" size={18} /> Nach hinten</button>
      <button type="button" className="btn btn--wide" onClick={() => { const at = props.profile.tiles.findIndex((t) => t.id === tile.id); update((s) => D.removeTile(s, props.profile.id, tile.id)); props.onGone(tile, at); }}><Icon name="trash" size={18} /> Entfernen – Einträge bleiben</button>
    </Sheet>
  );
}

/** Kachel aus der Liste anpassen: Name und wie groß deine Tasse, Scheibe … ist. Eigene Produkte öffnen ihr ganzes Formular. */
export function TileEdit(props: { profile: D.Profile; tile: D.Tile; onClose: () => void; onBack: () => void }) {
  const { tile } = props;
  const base = poolById(tile.ref)?.base;
  const usual = poolById(tile.ref)?.per ?? {};
  const sized = base ? tile.units.filter((u) => u !== base && UNITS[u]) : [];
  const [name, setName] = useState(tile.name);
  const [size, setSize] = useState<Record<string, string>>(Object.fromEntries(sized.map((u) => [u, String(tile.per?.[u] ?? usual[u] ?? '').replace('.', ',')])));
  const [done, setDone] = useState(false);
  const bad = (u: string) => !!size[u]!.trim() && !((parseVal(size[u]!)?.v ?? 0) > 0);
  const twin = props.profile.tiles.some((t) => t.id !== tile.id && D.sameTile(t, { name: name.trim(), cat: tile.cat }));
  const save = () => {
    if (done || !name.trim() || twin || sized.some(bad)) return;
    const per = Object.fromEntries(sized.flatMap((u) => { const v = parseVal(size[u]!)?.v; return v && v !== usual[u] ? [[u, v]] : []; }));
    const { per: _old, ...rest } = tile;
    update((s) => D.editTile(s, props.profile.id, { ...rest, name: name.trim(), ...(Object.keys(per).length ? { per } : {}) }));
    setDone(true); window.setTimeout(props.onClose, 600);
  };
  return (
    <Sheet title="Kachel anpassen" sub={tile.name} onClose={props.onClose} onBack={props.onBack} foot={<button type="button" className="go" onClick={save}>{done ? 'Gespeichert ✓' : 'Speichern'}</button>}>
      <label className="field">Name<input data-first="" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" aria-invalid={!name.trim() || twin} /></label>
      {twin && <p className="err" role="alert">Eine Kachel mit diesem Namen gibt es hier schon.</p>}
      {sized.map((u) => (
        <div key={u}><label className="field">Meine {UNITS[u]!.one}: wie viel {base} passt hinein bzw. wiegt sie?<input value={size[u]} inputMode="decimal" autoComplete="off" aria-invalid={bad(u)} onChange={(e) => setSize({ ...size, [u]: e.target.value })} /></label>
          {bad(u) && <p className="err" role="alert">Bitte eine Zahl eingeben.</p>}<p className="hint hint--left">Üblich sind etwa {usual[u]} {base}.</p></div>
      ))}
      <p className="hint hint--left">Menge und „Dazu“ stellst du beim Eintragen ein. Beides ist beim nächsten Mal wieder so vorgeschlagen.</p>
    </Sheet>
  );
}
