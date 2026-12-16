/** A353 (Enrico 16:48): Avatar und Akzentfarbe – dieselben Bauteile und Farben wie in E-Sources. */
import { type CSSProperties, type KeyboardEvent } from 'react';
import { KennFace, KennPick } from '../../../src/components/KennPick';
import { ACCENTS, colorNameOf } from './accents';
import { initialsOf } from '../../../src/workspace/profile';
import type { Kenn, Profile } from '../model/data';

const glyph = (size: number) => <svg viewBox="0 0 24 24" width={size * 0.55} height={size * 0.55} fill="currentColor"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" /></svg>;
export const Avatar = ({ p, size = 34 }: { p: Pick<Profile, 'name' | 'kenn'>; size?: number }) => <KennFace look={p.kenn} size={size} text={initialsOf(p.name) || glyph(size)} />;

export const AvatarPick = ({ name, kenn, onChange }: { name: string; kenn: Kenn; onChange: (k: Kenn) => void }) => (
  <div className="lookrow" role="group" aria-label="Avatar">
    <h3>Dein Avatar</h3>
    <KennPick look={kenn} name={name} text={initialsOf(name) || glyph(40)} onChange={(patch) => { const k: Kenn = { ...kenn, ...patch }; if (!k.hex) delete k.hex; if (!k.photo) delete k.photo; onChange(k); }} />
  </div>
);

export function AccentPick({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const at = ACCENTS.findIndex((a) => a.hex === value);
  const n = ACCENTS.length + 1;
  const key = (e: KeyboardEvent<HTMLElement>, i: number) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const j = (i + step + n) % n;
    e.currentTarget.closest('.kpick__colors')?.querySelectorAll<HTMLElement>('[data-acc]')[j]?.focus();
    if (j < ACCENTS.length) onChange(ACCENTS[j]!.hex);
  };
  return (
    <div className="lookrow kpick kpick--accent">
      <h3>Akzentfarbe</h3>
      <div className="kpick__colors" role="radiogroup" aria-label="Akzentfarbe">
        {ACCENTS.map((a, i) => <button key={a.hex} type="button" role="radio" data-acc="" aria-checked={at === i} tabIndex={at === i ? 0 : -1} aria-label={a.name} title={a.name} className="kpick__sw" style={{ '--c': a.hex } as CSSProperties} onClick={() => onChange(a.hex)} onKeyDown={(e) => key(e, i)} />)}
        <label className={`kpick__sw kpick__own${at < 0 ? ' is-on' : ''}`} title="Eigene Farbe mischen" style={at < 0 ? ({ '--c': value } as CSSProperties) : undefined}>
          <input type="color" data-acc="" role="radio" aria-checked={at < 0} tabIndex={at < 0 ? 0 : -1} aria-label="Eigene Akzentfarbe mischen" value={value} onChange={(e) => onChange(e.target.value.toLowerCase())} onKeyDown={(e) => key(e, ACCENTS.length)} />
          <span aria-hidden="true">+</span>
        </label>
        <span className="kpick__label">{colorNameOf(value)}</span>
      </div>
    </div>
  );
}
