/**
 * A420 (Enrico 20.12. 15:42, nach Vorschlag freigegeben): „Rezept übernehmen“ im Rechner „Nährwerte berechnen“ – aus Foto, Bild oder Text.
 * Wie „Plan übernehmen“: erst die Vorschau „Bitte prüfen“, nichts geraten. Je Zeile ein Vorschlag aus eigene › Liste › BLS (zum Ändern),
 * was nicht passt, bleibt leer und wird genannt. Erst „Übernehmen“ füllt den Rechner. Das Bild bleibt im Arbeitsspeicher (`ui/ocr.ts`).
 */
import { useMemo, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { BLS_SHORT, blsAll } from '../model/bls';
import { isOff } from '../model/tidy';
import { POOL, foundAs, searchPool, singulars, PLAIN } from '../model/pool';
import { type RecipeDraft, readAmount, readRecipe } from '../model/recipe';
import { UNITS, de } from '../model/units';
import { Sheet } from './Sheet';
import { useBls } from './useBls';

export interface TakenRecipe { parts: D.Add[]; makes?: number; steps?: string; name?: string }
interface Opt { name: string; ref: string; group: string }
const UNIT_IDS = ['g', 'ml', 'st', 'el', 'tl', 'pr'];
const NONE = '';

/** Vorschläge für einen Namen: eigene, dann Liste, dann BLS – je Quelle die besten, nie gemischt sortiert */
function hitsFor(state: D.State, name: string, blsOn: boolean): Opt[] {
  const own: Opt[] = D.shownFoods(state).filter((f) => !f.dish && !isOff(D.activeProfile(state), f.id)).map((f) => ({ name: f.name, ref: f.id, group: 'Eigene Produkte' }));
  const pool: Opt[] = POOL.filter((p) => p.base && !isOff(D.activeProfile(state), p.id) && !D.mixedOf(p.id)).map((p) => ({ name: p.name, ref: p.id, group: p.group }));
  const bls: Opt[] = blsOn ? blsAll().map((b) => ({ name: b.name, ref: b.id, group: `${BLS_SHORT} · ${b.group}` })) : [];
  // A421 (beim Prüfen: „2 Eier“ schlug „Pfannkuchen“ vor): je Quelle erst die Einzahl mitsuchen („Eier“ → „Ei“), Treffer nur über ein anderes Wort nach hinten
  const one = (l: Opt[], q: string) => { const seen = new Set<string>(); const all = singulars(q).flatMap((w) => searchPool(l, w)).filter((o) => (seen.has(o.ref) ? false : (seen.add(o.ref), true))); return [...all.filter((o) => !foundAs(o.name, q)), ...all.filter((o) => foundAs(o.name, q))]; };
  // A423 (beim Prüfen: „1 Prise Salz“ → „Salzstangen“ aus der Liste): was ein Wort ohne Angabe meint (`PLAIN`), steht vor allen Quellen
  const find = (q: string) => { const l = [...one(own, q).slice(0, 3), ...one(pool, q).slice(0, 3), ...one(bls, q).slice(0, 6)]; const p = PLAIN[q.trim().toLocaleLowerCase('de')]; const i = p ? l.findIndex((o) => o.name === p) : -1; return i > 0 ? [l[i]!, ...l.filter((_, j) => j !== i)] : l; };
  const l = find(name); if (l.length) return l;
  const word = name.split(/\s+/).filter((w) => w.length >= 4).sort((a, b) => b.length - a.length)[0]; // sonst das längste Wort (ab 4 Buchstaben), z. B. „Weizenmehl glatt“ → „Weizenmehl“
  return word && word !== name ? find(word) : [];
}

export function RecipeTake(props: { state: D.State; profile: D.Profile; onBack: () => void; onClose: () => void; onTake: (r: TakenRecipe) => void }) {
  const [text, setText] = useState(''); const [busy, setBusy] = useState(''); const [err, setErr] = useState('');
  const [draft, setDraft] = useState<RecipeDraft | null>(null);
  const blsOn = useBls(true);
  const open = (t: string) => { const d = readRecipe(t); if (!d.lines.length) { setErr('Darin habe ich keine Zeile mit Menge und Zutat gefunden, z. B. „200 g Mehl“. Versuch es mit einem geraderen Foto oder füge den Text ein.'); return; } setErr(''); setDraft(d); };
  const photo = async (f: File) => {
    setBusy('Ich lese das Bild auf diesem Gerät … das dauert bis zu einer Minute.'); setErr('');
    try { const { readTexts } = await import('./ocr'); const texts = await readTexts(f); const ds = texts.map(readRecipe); const best = ds.sort((a, b) => b.lines.length - a.lines.length)[0]!; if (best.lines.length) { setErr(''); setDraft(best); } else open(texts[0] ?? ''); }
    catch { setErr('Das Bild ließ sich nicht lesen. Du kannst den Text auch einfügen.'); } finally { setBusy(''); }
  };
  if (!draft) return (
    <Sheet place="Rezept übernehmen" title="Rezept übernehmen" sub="Foto, Bild oder Text" onClose={props.onClose} onBack={props.onBack}>
      <p className="hint hint--left">Du siehst vorher alles und kannst es ändern. Als Zutat zählt nur eine Zeile mit Menge vorn, z. B. „200 g Mehl“, „2 Eigelb“ oder „1 EL Öl“. Was danach unter „Zubereitung“ steht, wird die Zubereitung. Das Bild bleibt auf diesem Gerät und wird nicht gespeichert.</p>
      <div className="adds" role="group" aria-label="Woher">
        <label className="add"><Icon name="catPhoto" size={22} /><span><b>Foto oder Bild</b><small>Kochbuchseite, Zettel, Bildschirmfoto</small></span><input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void photo(f); }} /></label>
      </div>
      <label className="field">Oder Text einfügen<textarea rows={8} value={text} placeholder={'Pfannkuchen\nFür 4 Portionen\n250 g Mehl\n2 Eier\n500 ml Milch\n\nZubereitung:\nAlles verrühren …'} onChange={(e) => setText(e.target.value)} /></label>
      <button type="button" className="btn btn--wide" aria-disabled={!text.trim()} onClick={() => text.trim() && open(text)}>Text lesen</button>
      {busy && <p className="took" role="status"><Icon name="clock" size={18} /> {busy}</p>}
      {err && <p className="err" role="alert">{err}</p>}
    </Sheet>
  );
  return <RecipeCheck key={blsOn ? 'b' : 'n'} {...props} draft={draft} blsOn={blsOn} onAgain={() => setDraft(null)} />;
}

function RecipeCheck(props: { state: D.State; profile: D.Profile; draft: RecipeDraft; blsOn: boolean; onAgain: () => void; onClose: () => void; onTake: (r: TakenRecipe) => void }) {
  const { draft } = props;
  const hits = useMemo(() => draft.lines.map((l) => hitsFor(props.state, l.name, props.blsOn)), [draft, props.state, props.blsOn]);
  const [pick, setPick] = useState<string[]>(() => hits.map((h) => h[0]?.ref ?? NONE));
  const [amounts, setAmounts] = useState<string[]>(() => draft.lines.map((l) => de(l.amount)));
  const [units, setUnits] = useState<string[]>(() => draft.lines.map((l) => l.unit));
  const [name, setName] = useState(draft.title ?? ''); const [makes, setMakes] = useState(draft.makes ? String(draft.makes) : '');
  const [steps, setSteps] = useState(draft.steps);
  const nums = amounts.map((a) => readAmount(a)); const badAt = nums.map((n, i) => pick[i] !== NONE && !(n && n > 0));
  const makesN = makes.trim() ? Number(makes.replace(',', '.')) : null; const makesBad = makesN !== null && !(makesN >= 1 && makesN <= 200 && Number.isInteger(makesN));
  const missing = draft.lines.filter((_, i) => pick[i] === NONE).map((l) => l.raw);
  const take = () => {
    if (badAt.some(Boolean) || makesBad) return;
    const me = props.profile;
    const parts: D.Add[] = draft.lines.flatMap((_, i) => { const ref = pick[i]!; if (ref === NONE) return []; const o = hits[i]!.find((h) => h.ref === ref)!; const unit = units[i]!; const per = unit === 'g' || unit === 'ml' ? undefined : D.lastPer(props.state, me, ref, unit); return [{ name: o.name, ref, unit, amount: nums[i]!, ...(per ? { per } : {}) }]; });
    props.onTake({ parts, ...(makesN ? { makes: makesN } : {}), ...(steps.trim() ? { steps: steps.trim() } : {}), ...(name.trim() ? { name: name.trim() } : {}) });
  };
  return (
    <Sheet place="Rezept übernehmen" title="Bitte prüfen" sub="Rezept übernehmen" onClose={props.onClose} onBack={props.onAgain}
      foot={<button type="button" className="go" onClick={take}>Übernehmen</button>}>
      <p className="hint hint--left">Je Zeile steht ein Vorschlag – bitte prüfen, ob es die richtige Zutat ist. Nichts ist schon gespeichert. Erst „Übernehmen“ füllt den Rechner.</p>
      <label className="field">Name (wenn du magst){draft.title && <em> bitte prüfen</em>}<input value={name} autoComplete="off" maxLength={80} onChange={(e) => setName(e.target.value)} /></label>
      <label className="field">Portionen (wenn sie dastehen){draft.makes && <em> bitte prüfen</em>}<input value={makes} inputMode="numeric" autoComplete="off" aria-invalid={makesBad} placeholder="z. B. 4" onChange={(e) => setMakes(e.target.value)} /></label>
      {makesBad && <p className="err" role="alert">Bitte eine ganze Zahl von 1 bis 200.</p>}
      <ol className="recipe" data-fb="Rezept prüfen">
        {draft.lines.map((l, i) => (
          <li key={i} className={pick[i] === NONE ? 'recipe__row is-none' : 'recipe__row'}>
            <p className="recipe__raw">Gelesen: „{l.raw}“</p>
            <div className="recipe__set">
              <label className="field">Menge<input value={amounts[i]} inputMode="decimal" autoComplete="off" aria-invalid={badAt[i]} onChange={(e) => setAmounts(amounts.map((a, k) => (k === i ? e.target.value : a)))} /></label>
              <label className="field">Einheit<select value={units[i]} onChange={(e) => setUnits(units.map((u, k) => (k === i ? e.target.value : u)))}>{UNIT_IDS.map((u) => <option key={u} value={u}>{UNITS[u]!.many}</option>)}</select></label>
            </div>
            <label className="field">Welche Zutat?<select value={pick[i]} onChange={(e) => setPick(pick.map((x, k) => (k === i ? e.target.value : x)))}>
              {hits[i]!.map((h) => <option key={h.ref} value={h.ref}>{h.name} – {h.group}</option>)}
              <option value={NONE}>{hits[i]!.length ? 'Nicht übernehmen' : 'Nichts gefunden – nicht übernehmen'}</option>
            </select></label>
            {badAt[i] && <p className="err" role="alert">Bitte eine Menge größer als 0.</p>}
          </li>
        ))}
      </ol>
      {(missing.length > 0 || draft.left.length > 0) && <div className="hint hint--left recipe__left" role="status"><b>Nicht übernommen – bitte im Rechner von Hand ergänzen, wenn es dazugehört:</b><ul>{[...missing, ...draft.left].map((x, k) => <li key={k}>{x}</li>)}</ul></div>}
      <label className="field">Zubereitung (wenn du magst)<textarea rows={6} value={steps} onChange={(e) => setSteps(e.target.value)} /></label>
      {!props.blsOn && <p className="hint hint--left" role="status">Weitere Lebensmittel aus dem {BLS_SHORT} werden geladen …</p>}
    </Sheet>
  );
}
