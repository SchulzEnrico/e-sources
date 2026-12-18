/**
 * A386 (F-282, Doc A361 Schritt 3, K8): Körperwerte aus einem Screenshot (Apple Health, Uhr, App) oder einem Foto vom Messgerät.
 * Texterkennung nur auf dem Gerät (ui/ocr.ts), das Bild wird weder gespeichert noch verschickt. Gelesenes ist nur ein Vorschlag:
 * jede Zeile „bitte prüfen“, änderbar, abwählbar – eingetragen wird erst mit dem Knopf unten.
 */
import { type ChangeEvent, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { update } from '../model/store';
import { de, typedNumber } from '../model/units';
import * as V from '../model/vitals';
import { GEWICHT, type ReadKind, readVitals } from '../model/vitalRead';
import { Sheet } from './Sheet';

const edit = (id: string, f: (p: D.Profile) => D.Profile) => update((s) => D.editProfile(s, id, f));
interface Row { id: string; on: boolean; kind: ReadKind; text: string; text2: string; when: string; day: string; time: string; line: string }
const nameOf = (k: ReadKind) => (k === 'gewicht' ? 'Gewicht' : V.kindOf(k).name);
const unitOf = (k: ReadKind, mmol?: boolean) => (k === 'gewicht' ? 'kg' : V.unitOf(V.kindOf(k), mmol));

/** Fertiger Wert aus einer Zeile; null = nicht möglich */
function valueOf(r: Row, mmol?: boolean): { v: number; v2?: number } | null {
  const n = typedNumber(r.text, 0.1, 600);
  if (n === null) return null;
  if (r.kind === 'gewicht') return n >= GEWICHT.lo && n <= GEWICHT.hi ? { v: Math.round(n * 10) / 10 } : null;
  const k = V.kindOf(r.kind); const f = V.fit(k, n, mmol);
  if (f === null) return null;
  if (r.kind !== 'rr') return { v: V.fromShown(r.kind, f, mmol) };
  const d = typedNumber(r.text2, V.DIA.lo, V.DIA.hi);
  return d !== null && d < f ? { v: f, v2: Math.round(d) } : null;
}

export function VitalScan(props: { profile: D.Profile; day: string; today: string; onClose: () => void; onSaved: (id: string) => void }) {
  const { profile: p, today } = props; const mmol = p.body?.mmol;
  const shot = useRef<HTMLInputElement>(null); const pick = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const [rows, setRows] = useState<Row[]>([]); const [done, setDone] = useState(false);
  const read = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file || busy) return;
    setBusy(true); setMsg('Wird gelesen … das dauert beim ersten Mal etwas.');
    try {
      const { readTexts } = await import('./ocr');
      const texts = await Promise.race([readTexts(file), new Promise<never>((_, no) => window.setTimeout(() => no(new Error('Zeit')), 60_000))]);
      const found = readVitals(texts, today);
      setRows(found.map((f) => ({ id: D.newId(), on: true, kind: f.kind, text: de(f.kind === 'gewicht' ? f.v : V.toShown(f.kind, f.v, mmol)), text2: f.v2 === undefined ? '' : String(f.v2), when: f.when ?? '', day: f.day ?? props.day, time: f.time ?? '', line: f.line })));
      setMsg(found.length ? `${found.length} ${found.length === 1 ? 'Wert' : 'Werte'} gefunden. Bitte mit dem Bild vergleichen, bevor du einträgst.` : 'Auf dem Bild war kein Wert sicher zu lesen. Es hilft: Zahl und Bezeichnung zusammen im Bild, gerade, ohne Spiegelung. Du kannst alles auch von Hand eintragen.');
    } catch { setMsg('Das Bild ließ sich nicht lesen. Du kannst alles von Hand eintragen.'); }
    setBusy(false);
  };
  const set = (id: string, x: Partial<Row>) => setRows((l) => l.map((r) => (r.id === id ? { ...r, ...x } : r)));
  const chosen = rows.filter((r) => r.on);
  const bad = chosen.some((r) => valueOf(r, mmol) === null || !r.day || r.day > today);
  const save = () => {
    if (done || bad || !chosen.length) return;
    let last = '';
    edit(p.id, (y) => {
      let q = y;
      for (const r of chosen) {
        const val = valueOf(r, mmol)!;
        if (r.kind === 'gewicht') { q = { ...q, base: D.setWeight(q.base, r.day, val.v) }; continue; }
        last = D.newId();
        q = V.putVital(q, { id: last, day: r.day, time: r.time, kind: r.kind, v: val.v, ...(val.v2 !== undefined ? { v2: val.v2 } : {}), ...(r.when ? { when: r.when } : {}), created: Date.now() });
      }
      // Was gelesen wurde, bekommt seine Kachel, falls sie noch fehlt
      const shown = V.shownKinds(q); const add = chosen.map((r) => r.kind).filter((k) => !shown.includes(k));
      return add.length ? { ...q, body: { ...q.body, kinds: [...shown, ...new Set(add)] } } : q;
    });
    setDone(true); window.setTimeout(() => props.onSaved(last), 450);
  };
  const n = chosen.length;
  return (
    <Sheet place="Werte aus Bild" title="Werte aus Bild" sub="Screenshot aus Apple Health oder Foto vom Messgerät" onClose={props.onClose}
      foot={rows.length > 0 && <button type="button" className="go" aria-disabled={bad || !n} onClick={save}>{done ? 'Eingetragen ✓' : n ? `${n} ${n === 1 ? 'Wert' : 'Werte'} eintragen` : 'Nichts ausgewählt'}</button>}>
      <input ref={shot} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void read(e)} />
      <input ref={pick} type="file" accept="image/*" hidden onChange={(e) => void read(e)} />
      <div className="adds vitread__pick" role="group" aria-label="Bild wählen">
        <button type="button" className="add" aria-busy={busy} onClick={() => !busy && pick.current?.click()}><Icon name="image" size={22} /><span><b>{busy ? 'Wird gelesen …' : 'Screenshot oder Bild wählen'}</b><small>Zum Beispiel aus Apple Health: Wert mit Bezeichnung und Uhrzeit im Bild</small></span></button>
        <button type="button" className="btn btn--wide" onClick={() => !busy && shot.current?.click()}><Icon name="catPhoto" size={18} /> Messgerät fotografieren</button>
      </div>
      <p className="looked" role="status">{msg}</p>
      {rows.length > 0 && (
        <ul className="vitread" aria-label="Gefundene Werte">
          {rows.map((r) => {
            const k = r.kind; const val = valueOf(r, mmol); const wrong = r.on && (val === null || !r.day || r.day > today);
            const opts = k === 'gewicht' ? [] : V.kindOf(k).when;
            const rate = r.on && val && k !== 'gewicht' ? V.ratingWord(V.rate(p, { kind: k, v: val.v, v2: val.v2, when: r.when || undefined })) : '';
            const hasW = k === 'gewicht' && p.base.weights.some((w) => w.day === r.day);
            return (
              <li key={r.id} className="vitread__row is-check" data-fb="Wert aus Bild" role="group" aria-label={nameOf(k)}>
                <label className="check"><input type="checkbox" checked={r.on} onChange={(e) => set(r.id, { on: e.target.checked })} /> <b>{nameOf(k)}</b><em> bitte prüfen</em></label>
                <div className="nutri">
                  <label className="field">{k === 'rr' ? 'Oberer Wert' : unitOf(k, mmol)}<input inputMode="decimal" autoComplete="off" value={r.text} aria-invalid={wrong} onChange={(e) => set(r.id, { text: e.target.value })} /></label>
                  {k === 'rr' && <label className="field">Unterer Wert<input inputMode="decimal" autoComplete="off" value={r.text2} aria-invalid={wrong} onChange={(e) => set(r.id, { text2: e.target.value })} /></label>}
                  <label className="field">Tag<input type="date" max={today} value={r.day} aria-invalid={r.on && (!r.day || r.day > today)} onChange={(e) => set(r.id, { day: e.target.value })} /></label>
                  {k !== 'gewicht' && <label className="field">Uhrzeit<input type="time" value={r.time} onChange={(e) => set(r.id, { time: e.target.value })} /></label>}
                </div>
                {opts.length > 0 && <div className="movevit__when" role="group" aria-label={`${nameOf(k)}: wann gemessen?`}><span className="soft">Wann gemessen?</span>{opts.map((w) => <button key={w} type="button" className="chip" aria-pressed={r.when === w} onClick={() => set(r.id, { when: r.when === w ? '' : w })}>{w}</button>)}</div>}
                <p className="hint hint--left">Gelesen aus: „{r.line}“{rate ? ` · ${rate}` : ''}{hasW ? ' · ersetzt das Gewicht an diesem Tag' : ''}</p>
                {wrong && <p className="err" role="alert">Bitte prüfen: Dieser Wert oder Tag ist nicht möglich.</p>}
              </li>
            );
          })}
        </ul>
      )}
      <p className="hint hint--left">ES-zen liest das Bild nur auf diesem Gerät und speichert es nicht. Ohne „Wann gemessen?“ gibt es keine Einordnung. Was nicht dabei ist, trägst du an der Kachel von Hand ein.</p>
    </Sheet>
  );
}
