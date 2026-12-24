/** Eigenes Produkt oder Getränk anlegen und ändern: Foto, Screenshot oder von Hand (bis A368 in TileSheet.tsx). */
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { cleanCode, codeProblem, showCode } from '../model/barcode';
import { askOff, OFF_CREDIT, OFF_NAME, type OffFood, offWhy } from '../model/openFood';
import { current, update, useZen } from '../model/store';
import { type Cat, UNITS, type Val, countName, isBare, parseVal, showVal } from '../model/units';
import { type ExtraDraft, ExtraFields, NutField } from './NutFields';
import { ApplyChanges, focusApply } from './Apply';
import { useRenamed } from './Renamed';
import { Chips, Sheet } from './Sheet';

export const PLAIN: Record<Cat, string[]> = { essen: ['st', 'sch', 'lo', 'hv', 'por', 'be', 'te', 'pk', 'g'], trinken: ['gl', 'ta', 'be', 'fl', 'do', 'pk', 'dr', 'ml'], bewegung: ['min', 'km', 'steps'], befinden: ['stufe'] };

export function FoodForm(props: { food?: D.Food; name?: string; cat: 'essen' | 'trinken'; profile: D.Profile; onBack?: () => void; onClose: () => void; onEat?: (t: D.Tile) => void; /** als Zutat angelegt: keine Kachel, das Produkt geht zurück ans Gericht */ onMade?: (f: D.Food) => void; /** A379: Beschriftung zu `onMade` (Kachel austauschen) */ madeText?: string; /** A409 (K4): Vorlage aus einer Kachel der Liste – gespeichert wird erst mit „Änderungen übernehmen“, dann tauscht Kachel `swapOf` aus */ seed?: D.Food; swapOf?: string; /** A371: vom Strichcode */ code?: string; off?: OffFood }) {
  // A409 (Doc A409 K3/K4): `cur` ist das gespeicherte Produkt – nach einer neuen Fassung die neue; `seed` füllt ein neues Produkt vor (Kachel aus der Liste)
  const [cur, setCur] = useState(props.food); const f = cur; const init = props.food ?? props.seed; const [freshId] = useState(() => D.newId());
  const off = props.off;
  const foods = useZen().foods;
  const [name, setName] = useState(init?.name ?? props.name ?? '');
  const [base, setBase] = useState<'g' | 'ml'>(init?.base ?? off?.base ?? (props.cat === 'essen' ? 'g' : 'ml'));
  const offUnit = off?.portion ? (off.portion.drink ? (off.portion.amount >= 750 ? 'pk' : off.portion.amount >= 400 ? 'do' : 'fl') : 'por') : '';
  // A502: Ein Produkt ohne Portion zählt, wie seine Kachel zählt – meist direkt in Gramm oder Milliliter
  const [picked, setUnit] = useState(() => init?.portion?.unit ?? (init ? props.profile.tiles.find((t) => t.ref === init.id)?.units[0] ?? init.base : offUnit));
  const bare = isBare(picked); const unit = bare ? base : picked; // „100 ml“ unten macht aus Gramm Milliliter
  const [amount, setAmount] = useState(init?.portion && !init.noSize ? String(init.portion.amount).replace('.', ',') : off?.portion ? String(off.portion.amount).replace('.', ',') : '');
  // Viele Packungen nennen die Werte je Portion: so eintragen, gespeichert wird je 100 (Feedback Enrico 17.12. 07:59)
  const [each, setPerPortion] = useState(init?.by === 'portion' && !!init.portion); const perPortion = each && !bare;
  const [basis, setBasis] = useState(!!init || !!off); // steht fest, wofür die Werte gelten (selbst gewählt oder vom Foto)?
  const typed = (v: Val | undefined) => showVal(v && init?.by === 'portion' && init.portion ? D.fromPer100(v, init.portion.amount) : v);
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(D.NUTRIENTS.map(([id]) => [id, init ? typed(init.per100?.[id]) : showVal(off?.values[id])])));
  // A371 (N2): Strichcode zum Wiederfinden; `from` merkt, dass Werte von Open Food Facts kamen
  const [codeText, setCodeText] = useState(() => { const c = init?.code ?? props.code; return c ? showCode(c) : ''; });
  const [from, setFrom] = useState<'off' | undefined>(init?.from ?? (off && Object.keys(off.values).length ? 'off' : undefined));
  const [asking, setAsking] = useState(false);
  const [extra, setExtra] = useState<ExtraDraft[]>(() => (init?.extra ?? []).map(({ val, ...x }) => ({ ...x, text: typed(val) })));
  const [tried, setTried] = useState(false);
  const [maker, setMaker] = useState(init?.maker ?? ''); // A409 (K5): Hersteller oder Marke, freiwillig
  // A377 (Enrico 18.12. 13:18): Alkohol in % vol bei jedem Produkt, Essen wie Trinken – mit „<“ wie auf der Packung
  const [volText, setVolText] = useState(() => (init?.vol ? showVal(init.vol) : off?.vol !== undefined && !init ? showVal({ v: off.vol }) : ''));
  const offMsg = (n: number) => `${n} von ${D.NUTRIENTS.length} Werten von ${OFF_NAME}. Dort tragen Menschen sie selbst ein – bitte mit der Packung vergleichen, vor allem die markierten Felder.`;
  const [look, setLook] = useState<{ busy?: boolean; msg: string; url?: string; check: string[] }>(() => (off && !init ? { msg: Object.keys(off.values).length ? offMsg(Object.keys(off.values).length) : `${OFF_NAME} kennt das Produkt, nennt aber keine Nährwerte. Du kannst die Nährwerttabelle fotografieren oder sie von Hand eintragen.`, check: [...Object.keys(off.values), ...(off.vol !== undefined ? ['vol'] : [])] } : { msg: '', check: [] }));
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
        if (p.per === 'portion') setUnit((u) => (isBare(u) ? first : u)); // Werte je Portion passen nicht zu „Gramm“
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
      if (!onlyMore && l.portion && !amount.trim() && !bare) { setAmount(String(l.portion)); if (!unit) setUnit(l.base === 'ml' ? (l.portion >= 750 ? 'pk' : l.portion >= 400 ? 'do' : 'fl') : 'st'); }
      setLook({ msg: `${onlyMore ? `${names}.` : `${got} von ${D.NUTRIENTS.length} Werten gelesen${more.length ? `, dazu ${names}` : ''}.`}${l.more.litre ? ' Die Angaben je Liter sind auf 100 ml umgerechnet.' : ''}${dose} Bitte mit dem Foto vergleichen${check.length ? ' – vor allem die markierten Felder' : ''}.${codeNote}`, url, check });
      if (!onlyMore) setFrom(undefined);
    } catch { setLook({ msg: 'Die Texterkennung ließ sich nicht starten. Du kannst die Werte unten von Hand eintragen.', url, check: before }); }
  };
  const units = [...PLAIN[props.cat].filter((u) => !isBare(u)), base]; // A502: Gramm bzw. Milliliter als letzte Wahl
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
  const portion = bare ? null : parseVal(amount);
  const portionBad = !bare && !!amount.trim() && (!portion || !portion.v);
  const word = (bare ? undefined : UNITS[unit]?.one) ?? (props.cat === 'essen' ? 'Portion' : 'Glas');
  const first = props.cat === 'essen' ? 'por' : 'gl';
  const grams = portion?.v || null;
  // Essen darf ohne Gewicht gezählt werden (Feedback Enrico 17.12. 10:13): 1 Stück = die Werte, wie sie dastehen. Getränke brauchen die ml für die Trinkmenge.
  const free = perPortion && !grams && props.cat === 'essen';
  const noSize = perPortion && !grams && !free;
  const size = grams ?? (free ? 100 : null);
  const to100 = (v: Val): Val => (perPortion && size ? D.toPer100(v, size) : v);
  const per100 = Object.fromEntries(D.NUTRIENTS.flatMap(([id]) => { const v = parseVal(vals[id]!); return v && !noSize ? [[id, to100(v)]] : []; })) as D.Nutrients;
  const one = size && !bare ? D.shortNutrients(D.nutrientsOf(per100, size)) : '';
  const hundred = free ? '' : D.shortNutrients(D.nutrientsOf(per100, 100));
  const put = (id: string, v: string) => { if (!perPortion && !look.url) setBasis(true); setVals((x) => ({ ...x, [id]: v })); setLook((l) => ({ ...l, check: l.check.filter((x) => x !== id) })); };
  const broken = !name.trim() || volBad || bad.length > 0 || badExtra.length > 0 || portionBad || !!codeBad || !!twin || (noSize && D.NUTRIENTS.some(([id]) => vals[id]!.trim()));
  /** Das Produkt, wie es im Formular steht – `null`, solange etwas nicht stimmt */
  const build = (): D.Food | null => {
    if (broken) return null;
    const more = extra.flatMap(({ text, ...x }) => { const val = parseVal(text); return val ? [{ ...x, val: to100(val) }] : []; });
    const count = (bare ? '' : unit) || (portion || free ? first : '');
    const counted = free && (Object.keys(per100).length > 0 || more.length > 0);
    return { id: f?.id ?? freshId, name: name.trim(), cat: props.cat, base, created: f?.created ?? Date.now(), ...(f?.shared ? { shared: f.shared } : {}), ...(code ? { code } : {}), ...(maker.trim() ? { maker: maker.trim() } : {}), ...(from && Object.keys(per100).length ? { from } : {}), ...(Object.keys(per100).length ? { per100 } : {}), ...(more.length ? { extra: more } : {}), ...(vol && !volBad ? { vol } : {}), ...(count && portion ? { portion: { unit: count, amount: portion.v }, ...(perPortion ? { by: 'portion' as const } : {}) } : counted ? { portion: { unit: count, amount: 100 }, by: 'portion' as const, noSize: true as const } : {}) };
  };
  const tileOf = (food: D.Food) => { const tile = D.tileFromFood(food); if (unit && !bare && !portion && !(food.noSize)) tile.units = [unit, base]; return tile; };
  const save = (eat?: boolean) => {
    setTried(true);
    const food = build(); if (!food) return;
    // Einheit ohne Gewicht: die Kachel zählt trotzdem damit, nur ohne Umrechnung (N5)
    const tile = tileOf(food);
    if (props.onMade) { update((s) => D.putFood(s, food)); props.onMade(food); return; }
    update((s) => D.addTile(D.putFood(s, food), props.profile.id, tile));
    if (eat && props.onEat) { props.onEat(tile); return; }
    props.onClose();
  };
  // A409 (Doc A409 K1/K3/K4, Enrico 07:46 „mach es intuitiv“): Ändern ist überall „Änderungen übernehmen“ – das Fenster bleibt offen, „Fertig“ schließt
  const stored = f ?? props.seed;
  const now = stored ? build() : null;
  // A410: aus einer Vorlage (K4) erst rot, wenn wirklich etwas anders ist als beim Öffnen – vorher war der Knopf sofort rot umrandet
  const opened = useRef<D.Food | null>(null); if (!opened.current && now) opened.current = now;
  const differs = !!stored && !!now && (f ? !D.sameFood(now, f) : !D.sameFood(now, opened.current!));
  const [warn, setWarn] = useState(false); const ren = useRenamed(props.profile.id);
  // A449: Kachel zu diesem Produkt vor und nach dem Übernehmen – heißt sie danach anders, fragt `ren` nach den früheren Einträgen
  const tiles = () => current().profiles.find((x) => x.id === props.profile.id)?.tiles ?? [];
  const asks = (was: D.Tile | undefined) => { const t = was && tiles().find((x) => x.id === was.id); if (was && t && t.name !== was.name) ren.ask('tile', t.id, { name: was.name }); };
  const apply = (): string => {
    const was = tiles().find((x) => (f ? x.ref === f.id : x.id === props.swapOf));
    const food = build(); if (!food) return 'Bitte die markierten Felder prüfen.';
    setWarn(false);
    if (!f) { update((s) => D.swapTile(D.putFood(s, food), props.profile.id, props.swapOf ?? '', food)); setCur(food); asks(was); return 'Eigenes Produkt angelegt ✓'; }
    let r = { id: food.id, fresh: false }; update((s) => { const x = D.reviseFood(s, food); r = x; return x.state; });
    setCur(current().foods.find((x) => x.id === r.id) ?? food); asks(was);
    return r.fresh ? 'Ab heute neue Fassung ✓' : 'Produkt geändert ✓';
  };
  const leave = () => (props.onBack ?? props.onClose)();
  const done = () => { if (differs) { setWarn(true); focusApply(); return; } leave(); };
  return (
    <Sheet title={stored ? 'Produkt ändern' : props.cat === 'essen' ? 'Eigenes Produkt' : 'Eigenes Getränk'} sub="Foto, Screenshot oder von Hand" onClose={props.onClose} onBack={props.onBack}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); if (stored) document.querySelector<HTMLButtonElement>('dialog.sheet .tileapply__go')?.click(); else save(); }}>
        <input ref={shot} type="file" accept="image/*" capture="environment" hidden onChange={chosen} />
        <input ref={pickImg} type="file" accept="image/*" hidden onChange={chosen} />
        <button type="button" className="shoot" aria-busy={look.busy} onClick={() => !look.busy && shot.current?.click()}><Icon name="catPhoto" size={26} /><span><b>{look.busy ? 'Wird gelesen …' : look.url ? 'Noch einmal fotografieren' : 'Nährwerttabelle fotografieren'}</b><small>Die Werte werden daraus ausgefüllt. Das Foto bleibt auf deinem Gerät und wird nicht gespeichert.</small></span></button>
        <button type="button" className="btn btn--wide" aria-disabled={look.busy} onClick={() => !look.busy && pickImg.current?.click()}><Icon name="image" size={18} /> <span>Bild oder Screenshot wählen<small className="soft">auch Text mit Nährwerten, zum Beispiel von einer Webseite</small></span></button>
        {look.url && <a href={look.url} target="_blank" rel="noreferrer" aria-label="Foto groß ansehen"><img src={look.url} alt="Dein Bild mit den Nährwerten" className="shot" /></a>}
        <p className="looked" role="status">{look.msg}</p>
        <label className="field">Name<input value={name} onChange={(e) => setName(e.target.value)} data-first={f ? undefined : ''} autoComplete="off" aria-invalid={tried && !name.trim()} /></label>
        {(tried || !!stored) && !name.trim() && <p className="err" role="alert">Bitte einen Namen eingeben.</p>}
        <label className="field">Hersteller oder Marke <small className="soft">wenn du magst</small><input value={maker} onChange={(e) => setMaker(e.target.value)} autoComplete="off" maxLength={120} placeholder="so, wie es auf der Packung steht" /></label>
        <label className="field">Strichcode <small className="soft">freiwillig, zum Wiederfinden</small><input value={codeText} onChange={(e) => setCodeText(e.target.value)} inputMode="numeric" autoComplete="off" placeholder="die Ziffern unter den Strichen" aria-invalid={(tried && !!codeBad) || !!twin} /></label>
        {tried && codeBad && <p className="err" role="alert">{codeBad}</p>}
        {twin && <p className="err" role="alert">Diesen Strichcode hat schon <b data-fb="Strichcode: anderes Produkt">„{twin.name}“</b>. Ein Strichcode gehört zu genau einem Produkt.</p>}
        {code && !twin && D.NUTRIENTS.some(([id]) => !vals[id]!.trim()) && <button type="button" className="btn btn--wide" aria-busy={asking} onClick={() => void fillOff()}><Icon name="search" size={18} /> <span>{asking ? 'Frage nach …' : `Leere Felder von ${OFF_NAME} füllen`}<small className="soft">Dabei geht nur die Nummer ins Internet</small></span></button>}
        <Chips label="Womit zählst du es?" options={units.map(countName)} value={unit ? countName(unit) : ''} onChange={(v) => { const u = units.find((x) => countName(x) === v) ?? ''; setUnit(u); if (isBare(u)) setPerPortion(false); else if (!basis && props.cat === 'essen') setPerPortion(!!u); }} />
        {bare ? <p className="hint hint--left">Beim Eintragen stellst du direkt {countName(base)} ein, zum Beispiel {base === 'g' ? '80 g' : '250 ml'}. Die Nährwerte unten gelten für 100 {base}.</p> : <>
        <label className="field">Wie viel {base} {base === 'g' ? 'wiegt' : 'hat'} 1 {word}?<input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" autoComplete="off" aria-invalid={portionBad || (tried && noSize)} placeholder={base === 'g' ? 'z. B. 35' : 'z. B. 250'} /></label>
        {!portionBad && !grams && <p className={tried && noSize ? 'err' : 'hint hint--left'} role={tried && noSize ? 'alert' : undefined}>{noSize ? `Bitte eintragen – sonst lassen sich die Werte je ${word} nicht umrechnen.` : free ? `Darf leer bleiben – dann zählst du nur in ${UNITS[unit || first]?.many ?? word}. Mit dem Gewicht geht es auch in Gramm.` : `Damit rechnet ES-zen später die Nährwerte für 1 ${word} aus.`}</p>}
        {portionBad && <p className="err" role="alert">Bitte eine Zahl eingeben, zum Beispiel 35.</p>}
        </>}
        <details className="more" open>
          <summary>Nährwerte von der Packung</summary>
          <Chips label="Die Werte gelten für" options={[...(bare ? [] : [`1 ${word}`]), '100 g', '100 ml']} value={perPortion ? `1 ${word}` : `100 ${base}`} onChange={(v) => { if (!v) return; setBasis(true); if (v.startsWith('100 ')) { setPerPortion(false); setBase(v === '100 g' ? 'g' : 'ml'); } else { setPerPortion(true); if (!unit) setUnit(first); } }} />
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
        {stored ? <>
          <ApplyChanges label="Produkt ändern" differs={differs} onApply={apply} warn={warn} onDiscard={leave}
            hint={f ? 'Änderst du oben etwas, ist der Knopf rot umrandet. Steht das Produkt schon in Einträgen und ändern sich Werte, gilt das ab heute als neue Fassung: frühere Tage behalten ihre Werte.' : 'Das ist eine Kachel aus der Liste. „Änderungen übernehmen“ macht daraus dein eigenes Produkt an derselben Stelle, frühere Tage bleiben, wie sie waren.'}>
            {broken && <p className="hint hint--left" role="status">Bitte die markierten Felder prüfen, dann lässt es sich übernehmen.</p>}
          </ApplyChanges>
          {ren.el}
          <button type="button" className="go" onClick={done}>Fertig</button>
        </> : <button className="go">{props.onMade ? (props.madeText ?? 'Anlegen und dazunehmen') : 'Anlegen und als Kachel zeigen'}</button>}
        {!stored && props.onEat && <button type="button" className="btn btn--wide" onClick={() => save(true)}><Icon name={props.cat === 'essen' ? 'catFood' : 'drop'} size={18} /> <span>Anlegen und gleich eintragen<small className="soft">Danach wählst du, wie viel du davon {props.cat === 'essen' ? 'gegessen' : 'getrunken'} hast</small></span></button>}
      </form>
    </Sheet>
  );
}
