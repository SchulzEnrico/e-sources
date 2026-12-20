/**
 * A420 (Enrico 20.12. 16:08 „welcher, oder welche Wirkstoffe da drin sind. Also besser mehrere Felder für Wirkstoffe“; 16:17 „die
 * unterschiedlichen Wirkstoffe jeweils ihr eigenes Feld für die Wirkstoffstärke … Auswahlfeld für mg und die anderen möglichen Einheiten.
 * Auch % für z. B. Alkohol“): je Zeile Wirkstoff, Stärke und Einheit, beliebig viele (bis `WIRK_MAX`). „Weiterer Wirkstoff“ fügt eine
 * Zeile an, ✕ nimmt sie weg. Nur, was auf Packung oder Beipackzettel steht; ES-zen ergänzt oder bewertet nichts (ASK_THERE gilt weiter).
 */
import { useRef } from 'react';
import { Icon } from '../../../src/components/Icon';
import { WIRK_MAX, WIRK_UNITS, type Wirk } from '../model/meds';

export function WirkList(props: { value: Wirk[]; onChange: (l: Wirk[]) => void }) {
  const box = useRef<HTMLFieldSetElement>(null);
  const rows = props.value.length ? props.value : [{ name: '' }];
  const set = (i: number, w: Wirk) => props.onChange(rows.map((x, k) => (k === i ? w : x)));
  const focusRow = (i: number) => window.setTimeout(() => box.current?.querySelectorAll<HTMLInputElement>('.wirk__name')[i]?.focus());
  return (
    <fieldset ref={box} className="wirks" data-fb="Wirkstoffe">
      <legend>Wirkstoffe (wenn du magst) – so, wie sie auf der Packung stehen</legend>
      {rows.map((w, i) => {
        const n = rows.length > 1 ? ` ${i + 1}` : '';
        const bad = !!w.menge?.trim() && !/^\d+([.,]\d+)?$/.test(w.menge.trim());
        return (
          <div key={i} className="wirk">
            <label className="field wirk__what">Wirkstoff{n}<input className="wirk__name" value={w.name} autoComplete="off" maxLength={120} placeholder={i ? 'z. B. Coffein' : 'z. B. Paracetamol'} onChange={(e) => set(i, { ...w, name: e.target.value })} /></label>
            <label className="field wirk__str">Stärke{n}<input value={w.menge ?? ''} inputMode="decimal" autoComplete="off" maxLength={12} placeholder="z. B. 500" aria-invalid={bad} onChange={(e) => set(i, { ...w, menge: e.target.value, unit: w.unit ?? 'mg' })} /></label>
            <label className="field wirk__unit">Einheit{n}<select value={w.unit ?? 'mg'} onChange={(e) => set(i, { ...w, unit: e.target.value })}>{WIRK_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}</select></label>
            {(rows.length > 1 || w.name || w.menge) ? <button type="button" className="round" aria-label={`Wirkstoff ${w.name || i + 1} entfernen`} title="Entfernen" onClick={() => { const l = rows.filter((_, k) => k !== i); props.onChange(l); focusRow(Math.max(0, Math.min(i, l.length - 1))); }}><Icon name="close" size={16} /></button> : <span aria-hidden="true" />}
            {bad && <p className="err wirk__err" role="alert">Bitte nur die Zahl, z. B. „500“ oder „0,5“ – die Einheit wählst du daneben.</p>}
          </div>
        );
      })}
      {rows.length < WIRK_MAX && <button type="button" className="btn" onClick={() => { props.onChange([...rows, { name: '' }]); focusRow(rows.length); }}><Icon name="plus" size={16} /> Weiterer Wirkstoff</button>}
    </fieldset>
  );
}
