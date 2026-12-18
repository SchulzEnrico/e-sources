/** Eigenes Produkt oder Getränk anlegen und ändern: Foto, Screenshot oder von Hand (bis A368 in TileSheet.tsx). */
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { cleanCode, codeProblem, showCode } from '../model/barcode';
import { askOff, OFF_CREDIT, OFF_NAME, type OffFood, offWhy } from '../model/openFood';
import { update, useZen } from '../model/store';
import { type Cat, UNITS, type Val, parseVal, showVal } from '../model/units';
import { type ExtraDraft, ExtraFields, NutField } from './NutFields';
import { Chips, Sheet } from './Sheet';

export const PLAIN: Record<Cat, string[]> = { essen: ['st', 'sch', 'lo', 'hv', 'por', 'be', 'te', 'pk', 'g'], trinken: ['gl', 'ta', 'be', 'fl', 'do', 'pk', 'dr', 'ml'], bewegung: ['min', 'km', 'steps'], befinden: ['stufe'] };

export function FoodForm(props: { food?: D.Food; name?: string; cat: 'essen' | 'trinken'; profile: D.Profile; onBack?: () => void; onClose: () => void; onEat?: (t: D.Tile) => void; /** als Zutat angelegt: keine Kachel, das Produkt geht zurück ans Gericht */ onMade?: (f: D.Food) => void; /** A379: Beschriftung zu `onMade` (Kachel austauschen) */ madeText?: string; /** A371: vom Strichcode */ code?: string; off?: OffFood }) {
  const f = props.food;
  const off = props.off;
  const foods = useZen().foods;
  const [name, setName] = useState(f?.name ?? props.name ?? '');
  const [base, setBase] = useState<'g' | 'ml'>(f?.base ?? off?.base ?? (props.cat === 'essen' ? 'g' : 'ml'));
  const offUnit = off?.portion ? (off.portion.drink ? (off.portion.amount >= 750 ? 'pk' : off.portion.amount >= 400 ? 'do' : 'fl') : 'por') : '';
  const [unit, setUnit] = useState(f?.portion?.unit ?? offUnit);
  const [amount, setAmount] = useState(f?.portion && !f.noSize ? String(f.portion.amount).replace('.', ',') : off?.portion ? String(off.portion.amount).replace('.', ',') : '');
  // Viele Packungen nennen die Werte je Portion: so eintragen, gespeichert wird je 100 (Feedback Enrico 17.12. 07:59)
  const [perPortion, setPerPortion] = useState(f?.by === 'portion' && !!f.portion);
  const [basis, setBasis] = useState(!!f || !!off); // steht fest, wofür die Werte gelten (selbst gewählt oder vom Foto)?
  const typed = (v: Val | undefined) => showVal(v && f?.by === 'portion' && f.portion ? D.fromPer100(v, f.portion.amount) : v);
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(D.NUTRIENTS.map(([id]) => [id, f ? typed(f.per100?.[id]) : showVal(off?.values[id])])));
  // A371 (N2): Strichcode zum Wiederfinden; `from` merkt, dass Werte von Open Food Facts kamen
  const [codeText, setCodeText] = useState(() => { const c = f?.code ?? props.code; return c ? showCode(c) : ''; });
  const [from, setFrom] = useState<'off' | undefined>(f?.from ?? (off && Object.keys(off.values).length ? 'off' : undefined));
  const [asking, setAsking] = useState(false);
  const [extra, setExtra] = useState<ExtraDraft[]>(() => (f?.extra ?? []).map(({ val, ...x }) => ({ ...x, text: typed(val) })));
  const [tried, setTried] = useState(false);
  // A377 (Enrico 18.12. 13:18): Alkohol in % vol bei jedem Produkt, Essen wie Trinken – mit „<“ wie auf der Packung
  const [volText, setVolText] = useState(() => (f?.vol ? showVal(f.vol) : off?.vol !== undefined && !f ? showVal({ v: off.vol }) : ''));
  const offMsg = (n: number) => `${n} von ${D.NUTRIENTS.length} Werten von ${OFF_NAME}. Dort tragen Menschen sie selbst ein – bitte mit der Packung vergleichen, vor allem die markierten Felder.`;
  const [look, setLook] = useState<{ busy?: boolean; msg: string; url?: string; check: string[] }>(() => (off && !f ? { msg: Object.keys(off.values).length ? offMsg(Object.keys(off.values).length) : `${OFF_NAME} kennt das Produkt, nennt aber keine Nährwerte. Du kannst die Nährwerttabelle fotografieren oder sie von Hand eintragen.`, check: [...Object.keys(off.values), ...(off.vol !== undefined ? ['vol'] : [])] } : { msg: '', check: [] }));
  const shot = useRef<HTMLInputElement>(null);
  const pickImg = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (look.url) URL.revokeObjectURL(look.url); }, [look.url]);
  const chosen = (e: ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void read(file); };
  const read = async (file: File) => {
    const url = URL.createObjectURL(file);
    const before = look.check; // noch nicht geprüfte Felder bleiben markiert, solange das neue Foto sie nicht ersetzt
    setLook({ busy: true, msg: 'Wird gelesen – das dauert ein paar Sekunden …', url, check: before });
    try {
      const { readLabel } = await import('./ocr');
      // A371: Steht der Strichcode mit im Bild, wird er gleich übernommen (Spezifikation A352: „gleich mit erfassen“)
      const codeHit = !codeText.trim() ? import('./scan').then((m) => m.readCodes(file)).catch(() => [] as string[]) : Promise.resolve([] as string[]);
      const l = await readLabel(file);
      const [seen] = await codeHit;
      const codeNote = seen && !D.foodByCode({ foods }, seen, f?.id) ? (setCodeText(showCode(seen)), ` Der Strichcode ${showCode(seen)} stand mit im Bild und ist eingetragen.`) : '';
      const got = Object.keys(l.values).length;
      if (l.prose) { // ein Satz statt einer Tabelle: Was nicht dabeisteht, bleibt leer und wird gesagt
        const p = l.prose;
        const each = p.per === '100' ? false : p.per === 'portion' ? true : perPortion;
        setVals(Object.fromEntries(D.NUTRIENTS.map(([id]) => [id, showVal(l.values[id])])));
        if (p.base) setBase(p.base);
        setPerPortion(each); setBasis(!!p.per);
        if (p.name && !name.trim()) setName(p.name);
        if (l.more.extra.length) setExtra((old) => [...old.filter((x) => !l.more.extra.some((n) => n.id === x.id)), ...l.more.extra.map(({ val, ...x }) => ({ ...x, text: showVal(val) }))]);
        const gone = D.NUTRIENTS.filter(([id]) => !l.values[id]).map(([, n]) => n);
        const check = [...l.check, ...l.more.check];
        setLook({ url, check, msg: [`${got} von ${D.NUTRIENTS.length} Werten aus dem Text gelesen.`, gone.length ? `Nicht gefunden: ${gone.join(', ')}.` : '', p.fat ? `Zur Energie würden etwa ${p.fat} g Fett passen.` : '', p.per ? '' : `Im Bild steht nicht, wofür die Werte gelten – eingestellt ist ${each ? `1 ${word}` : `100 ${p.base ?? base}`}.`, 'Bitte mit dem Bild vergleichen.'].filter(Boolean).join(' ') + codeNote });
        setFrom(undefined);
        return;
      }
      const more = l.more.extra;
      // Vitamine stehen oft in einer eigenen Tabelle: Ein Foto nur davon ergänzt, was schon da ist
      const onlyMore = got < 3 && more.length > 0;
      const dose = l.more.dose ? ' Vitamine und Mineralstoffe stehen dort nur je Tagesdosis oder Portion, gerechnet wird hier je 100 g. Sie sind deshalb nicht übernommen.' : '';
      if (got < 3 && !more.length && dose) { setLook({ msg: dose.trim(), url, check: before }); return; }
      if (got < 3 && !onlyMore) { setLook({ msg: 'Die Tabelle war nicht gut zu lesen. Bei einem Foto hilft: nah heran, gerade, ohne Spiegelung. Du kannst die Werte auch unten von Hand eintragen.', url, check: before }); return; }
      if (more.length) setExtra((old) => [...old.map((x) => { const n = more.find((y) => y.id === x.id); return n ? { ...x, unit: n.unit, text: showVal(n.val) } : x; }), ...more.filter((n) => !old.some((x) => x.id === n.id)).map(({ val, ...x }) => ({ ...x, text: showVal(val) }))]);
      const check = [...before.filter((id) => !more.some((x) => x.id === id) && (onlyMore || !D.NUTRIENTS.some(([n]) => n === id))), ...(onlyMore ? [] : l.check), ...l.more.check];
      const names = `${more.length === 1 ? '1 weiterer Wert' : `${more.length} weitere Werte`}: ${more.map((x) => x.name).join(', ')}`;
      if (!onlyMore) { setVals(Object.fromEntries(D.NUTRIENTS.map(([id]) => [id, showVal(l.values[id])]))); setBase(l.base); setPerPortion(false); } else { if (l.more.litre) setBase('ml'); setPerPortion(false); }
      setBasis(true);
      if (!onlyMore && l.portion && !amount.trim()) { setAmount(String(l.portion)); if (!unit) setUnit(l.base === 'ml' ? (l.portion >= 750 ? 'pk' : l.portion >= 400 ? 'do' : 'fl') : 'st'); }
      setLook({ msg: `${onlyMore ? `${names}.` : `${got} von ${D.NUTRIENTS.length} Werten gelesen${more.length ? `, dazu ${names}` : ''}.`}${l.more.litre ? ' Die Angaben je Liter sind auf 100 ml umgerechnet.' : ''}${dose} Bitte mit dem Foto vergleichen${check.length ? ' – vor allem die markierten Felder' : ''}.${codeNote}`, url, check });
      if (!onlyMore) setFrom(undefined);
    } catch { setLook({ msg: 'Die Texterkennung ließ sich nicht starten. Du kannst die Werte unten von Hand eintragen.', url, check: before }); }
  };
  const units = PLAIN[props.cat].filter((u) => u !== 'g' && u !== 'ml');
  const bad = D.NUTRIENTS.filter(([id]) => vals[id]!.trim() && !parseVal(vals[id]!)).map(([id]) => id);
  const badExtra = extra.filter((x) => x.text.trim() && !parseVal(x.text)).map((x) => x.id);
  const vol = parseVal(volText); const volBad = !!volText.trim() && (!vol || vol.v > 100);
  const code = cleanCode(codeText);
  const codeBad = codeProblem(codeText);
  const twin = code ? D.foodByCode({ foods }, code, f?.id) : undefined;
  const fillOff = async () => {
    if (!code || asking) return;
    setAsking(true); setLook((l) => ({ ...l, msg: `Frage bei ${OFF_NAME} nach …` }));
    const r = await askOff(code);
    setAsking(false);
    if (!r.ok) { setLook((l) => ({ ...l, msg: offWhy[r.why] })); return; }
    // nur leere Felder füllen: was schon dasteht, hat Vorrang
    const empty: string[] = D.NUTRIENTS.filter(([id]) => !vals[id]!.trim() && r.food.values[id]).map(([id]) => id);
    if (!name.trim() && r.food.name) setName(r.food.name);
    const volNew = !volText.trim() && r.food.vol !== undefined; if (volNew) setVolText(showVal({ v: r.food.vol! }));
    if (empty.length) { setVals((x) => ({ ...x, ...Object.fromEntries(empty.map((id) => [id, showVal(r.food.values[id])])) })); setFrom('off'); if (!basis) { setBasis(true); setPerPortion(false); setBase(r.food.base); } }
    setLook((l) => ({ ...l, msg: empty.length ? `${empty.length} leere ${empty.length === 1 ? 'Feld' : 'Felder'} mit Werten von ${OFF_NAME} gefüllt. Bitte mit der Packung vergleichen.` : `${OFF_NAME} hat keine Werte für die leeren Felder.`, check: [...l.check.filter((x) => !empty.includes(x)), ...empty, ...(volNew ? ['vol'] : [])] }));
  };
  const portion = parseVal(amount);
  const portionBad = !!amount.trim() && (!portion || !portion.v);
  const word = UNITS[unit]?.one ?? (props.cat === 'essen' ? 'Portion' : 'Glas');
  const first = props.cat === 'essen' ? 'por' : 'gl';
  const grams = portion?.v || null;
  // Essen darf ohne Gewicht gezählt werden (Feedback Enrico 17.12. 10:13): 1 Stück = die Werte, wie sie dastehen. Getränke brauchen die ml für die Trinkmenge.
  const free = perPortion && !grams && props.cat === 'essen';
  const noSize = perPortion && !grams && !free;
  const size = grams ?? (free ? 100 : null);
  const to100 = (v: Val): Val => (perPortion && size ? D.toPer100(v, size) : v);
  const per100 = Object.fromEntries(D.NUTRIENTS.flatMap(([id]) => { const v = parseVal(vals[id]!); return v && !noSize ? [[id, to100(v)]] : []; })) as D.Nutrients;
  const one = size ? D.shortNutrients(D.nutrientsOf(per100, size)) : '';
  const hundred = free ? '' : D.shortNutrients(D.nutrientsOf(per100, 100));
  const put = (id: string, v: string) => { if (!perPortion && !look.url) setBasis(true); setVals((x) => ({ ...x, [id]: v })); setLook((l) => ({ ...l, check: l.check.filter((x) => x !== id) })); };
  const save = (eat?: boolean) => {
    setTried(true);
    if (!name.trim() || volBad || bad.length || badExtra.length || portionBad || codeBad || twin || (noSize && D.NUTRIENTS.some(([id]) => vals[id]!.trim()))) return;
    const more = extra.flatMap(({ text, ...x }) => { const val = parseVal(text); return val ? [{ ...x, val: to100(val) }] : []; });
    const count = unit || (portion || free ? first : '');
    const counted = free && (Object.keys(per100).length > 0 || more.length > 0);
    const food: D.Food = { id: f?.id ?? D.newId(), name: name.trim(), cat: props.cat, base, created: f?.created ?? Date.now(), ...(f?.shared ? { shared: f.shared } : {}), ...(code ? { code } : {}), ...(from && Object.keys(per100).length ? { from } : {}), ...(Object.keys(per100).length ? { per100 } : {}), ...(more.length ? { extra: more } : {}), ...(vol && !volBad ? { vol } : {}), ...(count && portion ? { portion: { unit: count, amount: portion.v }, ...(perPortion ? { by: 'portion' as const } : {}) } : counted ? { portion: { unit: count, amount: 100 }, by: 'portion' as const, noSize: true as const } : {}) };
    // Einheit ohne Gewicht: die Kachel zählt trotzdem damit, nur ohne Umrechnung (N5)
    const tile = D.tileFromFood(food);
    if (unit && !portion && !counted) tile.units = [unit, base];
    if (props.onMade) { update((s) => D.putFood(s, food)); props.onMade(food); return; }
    update((s) => { const t = D.putFood(s, food); return f ? t : D.addTile(t, props.profile.id, tile); });
    if (eat && props.onEat) { props.onEat(tile); return; }
    if (f && props.onBack) props.onBack(); else props.onClose();
  };
  return (
    <Sheet title={f ? 'Produkt ändern' : props.cat === 'essen' ? 'Eigenes Produkt' : 'Eigenes Getränk'} sub="Foto, Screenshot oder von Hand" onClose={props.onClose} onBack={props.onBack}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
        <input ref={shot} type="file" accept="image/*" capture="environment" hidden onChange={chosen} />
        <input ref={pickImg} type="file" accept="image/*" hidden onChange={chosen} />
        <button type="button" className="shoot" aria-busy={look.busy} onClick={() => !look.busy && shot.current?.click()}><Icon name="catPhoto" size={26} /><span><b>{look.busy ? 'Wird gelesen …' : look.url ? 'Noch einmal fotografieren' : 'Nährwerttabelle fotografieren'}</b><small>Die Werte werden daraus ausgefüllt. Das Foto bleibt auf deinem Gerät und wird nicht gespeichert.</small></span></button>
        <button type="button" className="btn btn--wide" aria-disabled={look.busy} onClick={() => !look.busy && pickImg.current?.click()}><Icon name="image" size={18} /> <span>Bild oder Screenshot wählen<small className="soft">auch Text mit Nährwerten, zum Beispiel von einer Webseite</small></span></button>
        {look.url && <a href={look.url} target="_blank" rel="noreferrer" aria-label="Foto groß ansehen"><img src={look.url} alt="Dein Bild mit den Nährwerten" className="shot" /></a>}
        <p className="looked" role="status">{look.msg}</p>
        <label className="field">Name<input value={name} onChange={(e) => setName(e.target.value)} data-first={f ? undefined : ''} autoComplete="off" aria-invalid={tried && !name.trim()} /></label>
        {tried && !name.trim() && <p className="err" role="alert">Bitte einen Namen eingeben.</p>}
        <label className="field">Strichcode <small className="soft">freiwillig, zum Wiederfinden</small><input value={codeText} onChange={(e) => setCodeText(e.target.value)} inputMode="numeric" autoComplete="off" placeholder="die Ziffern unter den Strichen" aria-invalid={(tried && !!codeBad) || !!twin} /></label>
        {tried && codeBad && <p className="err" role="alert">{codeBad}</p>}
        {twin && <p className="err" role="alert">Diesen Strichcode hat schon <b data-fb="Strichcode: anderes Produkt">„{twin.name}“</b>. Ein Strichcode gehört zu genau einem Produkt.</p>}
        {code && !twin && D.NUTRIENTS.some(([id]) => !vals[id]!.trim()) && <button type="button" className="btn btn--wide" aria-busy={asking} onClick={() => void fillOff()}><Icon name="search" size={18} /> <span>{asking ? 'Frage nach …' : `Leere Felder von ${OFF_NAME} füllen`}<small className="soft">Dabei geht nur die Nummer ins Internet</small></span></button>}
        <Chips label="Womit zählst du es?" options={units.map((u) => UNITS[u]!.one)} value={UNITS[unit]?.one ?? ''} onChange={(v) => { const u = units.find((x) => UNITS[x]!.one === v) ?? ''; setUnit(u); if (!basis && props.cat === 'essen') setPerPortion(!!u); }} />
        <label className="field">Wie viel {base} {base === 'g' ? 'wiegt' : 'hat'} 1 {word}?<input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" autoComplete="off" aria-invalid={portionBad || (tried && noSize)} placeholder={base === 'g' ? 'z. B. 35' : 'z. B. 250'} /></label>
        {!portionBad && !grams && <p className={tried && noSize ? 'err' : 'hint hint--left'} role={tried && noSize ? 'alert' : undefined}>{noSize ? `Bitte eintragen – sonst lassen sich die Werte je ${word} nicht umrechnen.` : free ? `Darf leer bleiben – dann zählst du nur in ${UNITS[unit || first]?.many ?? word}. Mit dem Gewicht geht es auch in Gramm.` : `Damit rechnet ES-zen später die Nährwerte für 1 ${word} aus.`}</p>}
        {portionBad && <p className="err" role="alert">Bitte eine Zahl eingeben, zum Beispiel 35.</p>}
        <details className="more" open>
          <summary>Nährwerte von der Packung</summary>
          <Chips label="Die Werte gelten für" options={[`1 ${word}`, '100 g', '100 ml']} value={perPortion ? `1 ${word}` : `100 ${base}`} onChange={(v) => { if (!v) return; setBasis(true); if (v.startsWith('100 ')) { setPerPortion(false); setBase(v === '100 g' ? 'g' : 'ml'); } else { setPerPortion(true); if (!unit) setUnit(first); } }} />
          <div className="nutri">
            {D.NUTRIENTS.map(([id, n, u]) => <NutField key={id} label={n} unit={u} value={vals[id]!} bad={bad.includes(id)} check={look.check.includes(id)} onChange={(v) => put(id, v)} />)}
          </div>
          <NutField label="Alkohol" unit="% vol" value={volText} bad={volBad} check={look.check.includes('vol')} onChange={(v) => { setVolText(v); setLook((l) => ({ ...l, check: l.check.filter((x) => x !== 'vol') })); }} />
          <p className="hint hint--left">{volBad ? 'Bitte eine Zahl von 0 bis 100 eingeben, zum Beispiel 0,4.' : 'So, wie es auf der Packung steht. „Alkoholfrei“ heißt in Deutschland unter 0,5 % vol: dann „<“ antippen und 0,5 eintragen, bei 0,0 eine 0. Leer: ES-zen schätzt aus dem Namen (zum Beispiel Bier 5 %, alkoholfrei 0).'}</p>
          <ExtraFields list={extra} bad={badExtra} check={look.check} onTouch={(id) => setLook((l) => ({ ...l, check: l.check.filter((x) => x !== id) }))} onChange={setExtra} />
          {(one || hundred) && <div className="percalc" role="status">{one && <p><b>1 {word}{grams ? ` (${showVal({ v: grams })} ${base})` : ''}</b>{one}</p>}{hundred && <p><b>100 {base}</b>{hundred}</p>}</div>}
          {f?.shared && <p className="hint hint--left soft">Als geteilte Kachel erhalten {((d) => (/^(Heute|Gestern)$/.test(d) ? d.toLowerCase() : `am ${d}`))(D.dayName(f.shared, D.dayKey(new Date())))} – eine eigene Kopie, bitte Werte prüfen.</p>}
          {from === 'off' && <p className="hint hint--left soft">Werte ganz oder teilweise von {OFF_NAME} · {OFF_CREDIT}</p>}
          <p className="hint">So schreiben, wie es auf der Packung steht. Steht dort „&lt;0,5“, tippe auf das „&lt;“ im Feld. Fehlt etwas auf der Packung, bleibt das Feld leer.</p>
        </details>
        {bad.length + badExtra.length > 0 && <p className="err" role="alert">Bitte prüfen: {[...D.NUTRIENTS.filter(([id]) => bad.includes(id)).map(([, n]) => n), ...extra.filter((x) => badExtra.includes(x.id)).map((x) => x.name)].join(', ')}</p>}
        <button className="go">{f ? 'Speichern' : props.onMade ? (props.madeText ?? 'Anlegen und dazunehmen') : 'Anlegen und als Kachel zeigen'}</button>
        {!f && props.onEat && <button type="button" className="btn btn--wide" onClick={() => save(true)}><Icon name={props.cat === 'essen' ? 'catFood' : 'drop'} size={18} /> <span>Anlegen und gleich eintragen<small className="soft">Danach wählst du, wie viel du davon {props.cat === 'essen' ? 'gegessen' : 'getrunken'} hast</small></span></button>}
      </form>
    </Sheet>
  );
}
