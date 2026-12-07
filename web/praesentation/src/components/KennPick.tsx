/**
 * V305 (Enrico 11:08 „mehr Farben zur Auswahl (Farbe wählen mit Farbmischer) und die Möglichkeit, richtige Profilbilder
 * einzusetzen“): Kennzeichen-Gesicht und Auswahl – gleich im Profil und bei jeder Person (Leitsatz „gleicher Aufbau“).
 * Feste Kennfarben als Radiogruppe (Pfeiltasten), dahinter „Eigene Farbe …“ (Farbmischer des Systems); Schrift im
 * Kennzeichen wird von selbst weiß oder schwarz (Kontrast). Profilbild: wählen, wechseln, entfernen – Meldung am Ort.
 */
import { type CSSProperties, type KeyboardEvent, useId, useRef, useState } from 'react';
import { PROFILE_COLORS, cleanHex, inkContrast, inkOn, kennHex } from '../workspace/profile';
import { PHOTO_ACCEPT, photoFromFile } from '../workspace/photo';
import { KENN_TEXT as K } from '../workspace/terms';

export interface KennLook {
  color?: number;
  hex?: string;
  photo?: string;
}

/** Das Kennzeichen selbst: Bild, sonst Buchstaben (bzw. `glyph`) auf der Kennfarbe. */
export function KennFace({ look, text, size = 22, fallback = 0, className = '' }: { look?: KennLook; text: React.ReactNode; size?: number; fallback?: number; className?: string }) {
  const hex = kennHex(look, fallback);
  const style = { '--c': hex, '--ink': inkOn(hex), '--s': `${size}px`, width: size, height: size, fontSize: Math.round(size * 0.42) } as CSSProperties;
  return (
    <span className={`avatar kenn${look?.photo ? ' has-photo' : ''}${className ? ` ${className}` : ''}`} aria-hidden="true" style={style}>
      {look?.photo ? <img src={look.photo} alt="" width={size} height={size} draggable={false} /> : text}
    </span>
  );
}

type Patch = { color?: number; hex?: string | undefined; photo?: string | undefined };

export function KennPick({ look, name, text, onChange }: { look: KennLook; name: string; text: React.ReactNode; onChange: (p: Patch, said: string) => void }) {
  const id = useId();
  const file = useRef<HTMLInputElement>(null);
  const [said, setSaid] = useState('');
  const own = cleanHex(look.hex);
  const sel = own ? PROFILE_COLORS.length : (look.color ?? 0);
  const tell = (p: Patch, text: string) => {
    onChange(p, text);
    setSaid(text);
  };
  const pickColor = (i: number) => tell({ color: i, hex: undefined }, `${K.colors}: ${PROFILE_COLORS[i].name}`);
  const mixed = (hex: string) => {
    const h = cleanHex(hex);
    if (!h) return;
    tell({ hex: h }, K.ownSaid(h, inkOn(h) === '#ffffff' ? 'weiß' : 'schwarz', inkContrast(h)));
  };
  // Radiogruppe: Pfeile wandern durch die Farben (die eigene Farbe ist die letzte Stelle)
  const onKey = (e: KeyboardEvent, i: number) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const n = PROFILE_COLORS.length + 1;
    const j = (i + step + n) % n;
    const box = (e.currentTarget as HTMLElement).closest('.kpick__colors');
    const el = box?.querySelectorAll<HTMLElement>('[data-kpick]')[j];
    el?.focus();
    if (j < PROFILE_COLORS.length) pickColor(j);
  };
  return (
    <div className="kpick">
      <KennFace look={look} text={text} size={40} />
      <div className="kpick__main">
        <div className="kpick__colors" role="radiogroup" aria-label={K.colors}>
          {PROFILE_COLORS.map((c, i) => (
            <button
              key={c.hex}
              type="button"
              role="radio"
              data-kpick
              aria-checked={sel === i}
              tabIndex={sel === i ? 0 : -1}
              aria-label={c.name}
              title={c.name}
              className="kpick__sw"
              style={{ '--c': c.hex } as CSSProperties}
              onClick={() => pickColor(i)}
              onKeyDown={(e) => onKey(e, i)}
            />
          ))}
          <label className={`kpick__sw kpick__own${own ? ' is-on' : ''}`} title={K.ownHint} style={own ? ({ '--c': own } as CSSProperties) : undefined}>
            <input
              type="color"
              data-kpick
              role="radio"
              aria-checked={!!own}
              tabIndex={own ? 0 : -1}
              aria-label={K.own}
              value={own ?? kennHex(look)}
              onChange={(e) => mixed(e.target.value)}
              onKeyDown={(e) => onKey(e, PROFILE_COLORS.length)}
            />
            <span aria-hidden="true">+</span>
          </label>
        </div>
        <div className="kpick__photo">
          <span className="kpick__label" id={`${id}-ph`}>
            {K.photo}
          </span>
          <button type="button" className="help__run" aria-describedby={`${id}-ph`} title={K.photoPickHint} onClick={() => file.current?.click()}>
            {look.photo ? K.photoChange : K.photoPick}
          </button>
          {look.photo && (
            <button type="button" className="help__run" onClick={() => tell({ photo: undefined }, K.photoGone)}>
              {K.photoDrop}
            </button>
          )}
          <input
            ref={file}
            type="file"
            accept={PHOTO_ACCEPT}
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              const ph = await photoFromFile(f);
              if (!ph) return setSaid(K.photoFail);
              tell({ photo: ph }, K.photoSet);
            }}
          />
        </div>
        <p className="kpick__said lc__muted" role="status" aria-live="polite">
          {said}
        </p>
      </div>
      <span className="sr-only">{K.preview(name)}</span>
    </div>
  );
}
