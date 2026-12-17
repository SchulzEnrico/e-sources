/** Felder für die Nährwerte einer Packung: Zahlentastatur, „weniger als“ als Knopf, weitere Felder zum Hinzufügen. */
import { useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import { EXTRA_GROUPS, EXTRA_UNITS, type Extra, ownExtra } from '../model/extras';

/** `value` mit „<“ davor = „unter“ – die Zahlentastatur hat dieses Zeichen nicht */
export function NutField(props: { label: string; unit: string; value: string; bad?: boolean; check?: boolean; onChange: (t: string) => void; onDrop?: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const lt = /^\s*(<|unter)/i.test(props.value); const bare = props.value.replace(/^\s*(<|unter)\s*/i, '');
  const name = `${props.label} (${props.unit})`;
  return (
    <div className={`lt${lt ? ' is-lt' : ''}${props.onDrop ? ' lt--drop' : ''}`}>
      <label className={props.check ? 'field is-check' : 'field'}>{name}{props.check && <em> bitte prüfen</em>}<input ref={input} value={bare} inputMode="decimal" autoComplete="off" aria-invalid={props.bad} onChange={(e) => { const t = e.target.value; props.onChange(/^\s*</.test(t) ? t : `${lt ? '<' : ''}${t}`); }} /></label>
      {lt && <span className="lt__sign" aria-hidden="true">&lt;</span>}
      <button type="button" className="lt__btn" aria-label={`${props.label}: weniger als`} title="Auf der Packung steht ein < davor" aria-pressed={lt} onClick={() => { props.onChange(lt ? bare : `<${bare}`); input.current?.focus(); }}>&lt;</button>
      {props.onDrop && <button type="button" className="lt__drop" aria-label={`Feld ${props.label} entfernen`} title="Feld entfernen" onClick={props.onDrop}><Icon name="close" size={14} /></button>}
    </div>
  );
}

export type ExtraDraft = Omit<Extra, 'val'> & { text: string };
export function ExtraFields(props: { list: ExtraDraft[]; bad: string[]; /** aus dem Foto, unsicher gelesen */ check?: string[]; onTouch?: (id: string) => void; onChange: (l: ExtraDraft[]) => void }) {
  const { list } = props;
  const [open, setOpen] = useState(false); const [name, setName] = useState(''); const [unit, setUnit] = useState('mg');
  const add = (x: Omit<Extra, 'val'>) => { if (!list.some((y) => y.id === x.id)) props.onChange([...list, { ...x, text: '' }]); };
  return (
    <>
      {list.length > 0 && <div className="nutri">{list.map((x) => <NutField key={x.id} label={x.name} unit={x.unit} value={x.text} bad={props.bad.includes(x.id)} check={props.check?.includes(x.id)} onChange={(text) => { props.onTouch?.(x.id); props.onChange(list.map((y) => (y.id === x.id ? { ...y, text } : y))); }} onDrop={() => props.onChange(list.filter((y) => y.id !== x.id))} />)}</div>}
      <button type="button" className="btn btn--wide" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name={open ? 'check' : 'plus'} size={18} /> <span>{open ? 'Fertig ausgewählt' : 'Feld hinzufügen'}{!open && <small className="soft">Vitamine, Mineralstoffe, Spurenelemente oder ein eigenes</small>}</span></button>
      {open && (
        <div className="ask ask--fields" role="group" aria-label="Feld hinzufügen">
          <p className="hint hint--left">Tippe an, was auf der Packung steht. Das Feld erscheint oben.</p>
          {EXTRA_GROUPS.map((g) => <details key={g.name} className="more"><summary>{g.name}</summary><div className="chipset">{g.items.map((x) => { const on = list.some((y) => y.id === x.id); return <button key={x.id} type="button" className="chip" aria-pressed={on} onClick={() => (on ? props.onChange(list.filter((y) => y.id !== x.id)) : add(x))}>{x.name}</button>; })}</div></details>)}
          <details className="more"><summary>Eigenes Feld</summary>
            <label className="field">Wie heißt es?<input value={name} autoComplete="off" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (name.trim()) { add(ownExtra(name, unit)); setName(''); } } }} /></label>
            <div className="chipset chipset--units" role="group" aria-label="Einheit">{EXTRA_UNITS.map((u) => <button key={u} type="button" className="chip" aria-pressed={u === unit} onClick={() => setUnit(u)}>{u}</button>)}</div>
            <button type="button" className="btn" aria-disabled={!name.trim()} onClick={() => { if (name.trim()) { add(ownExtra(name, unit)); setName(''); } }}><Icon name="plus" size={16} /> Hinzufügen</button>
          </details>
        </div>
      )}
    </>
  );
}
