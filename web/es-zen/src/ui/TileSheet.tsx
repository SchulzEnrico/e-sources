/** A353 (F-282, N6/N7/N1b, F3): „+ Kachel“ – aus dem Pool, neu von Hand; Kacheln ordnen und entfernen. */
import { type ChangeEvent, type ReactNode, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { POOL, searchPool } from '../model/pool';
import { update } from '../model/store';
import { type ExtraDraft, ExtraFields, NutField } from './NutFields';
import { type Cat, CATS, UNITS, type Val, parseVal, showVal, unitName } from '../model/units';
import { Chips, Sheet } from './Sheet';
import { ModeDial } from './Wheel';

const PLAIN: Record<Cat, string[]> = { essen: ['st', 'sch', 'lo', 'hv', 'por', 'be', 'te', 'g'], trinken: ['gl', 'ta', 'fl', 'do', 'dr', 'ml'], bewegung: ['min', 'km', 'steps'], befinden: ['stufe'] };
type Row = { key: string; name: string; group: string; tile: () => D.Tile; food?: D.Food };

export function TileSheet(props: { state: D.State; profile: D.Profile; cat: Cat; make?: boolean; food?: D.Food; onClose: () => void; /** nach dem Anlegen gleich Menge und Uhrzeit einstellen */ onEat?: (t: D.Tile) => void }) {
  const { profile, cat, state } = props;
  const [q, setQ] = useState('');
  const query = useDeferredValue(q);
  const [form, setForm] = useState<{ food?: D.Food; name?: string } | null>(props.food ? { food: props.food } : props.make ? {} : null);
  const eat = cat === 'essen' || cat === 'trinken';
  const rows = useMemo<Row[]>(() => [
    ...state.foods.filter((f) => f.cat === cat).map((f) => ({ key: f.id, name: f.name, group: 'Eigene Produkte auf diesem Gerät', tile: () => D.tileFromFood(f), food: f })),
    ...POOL.filter((p) => p.cat === cat).map((p) => ({ key: p.id, name: p.name, group: p.group, tile: () => D.tileFromPool(p) })),
  ], [state.foods, cat]);
  const hits = searchPool(rows, query);
  const groups = query.trim() ? [['Treffer', hits] as const] : [...new Set(hits.map((h) => h.group))].map((g) => [g, hits.filter((h) => h.group === g)] as const);
  const mine = (name: string) => profile.tiles.find((t) => D.sameTile(t, { name, cat }));
  const name = CATS.find((c) => c.id === cat)!.name;

  const back = props.make || props.food ? undefined : () => setForm(null); // direkt geöffnet: X und Esc schließen, kein Umweg über die Liste
  if (form) return eat
    ? <FoodForm {...form} cat={cat} profile={profile} onBack={back} onClose={props.onClose} onEat={props.onEat} />
    : <PlainForm name={form.name ?? ''} cat={cat} profile={profile} onBack={back} onClose={props.onClose} />;
  return (
    <Sheet title="Kachel hinzufügen" sub={`Bereich ${name} · ${profile.name}`} onClose={props.onClose}>
      <label className="field">Suchen<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={eat ? 'z. B. Brot, Joghurt, Tee' : ''} autoComplete="off" enterKeyHint="search" /></label>
      <button type="button" className="btn btn--wide" onClick={() => setForm({ name: q.trim() })}><Icon name="plus" size={18} /> {q.trim() ? `„${q.trim()}“ neu anlegen` : 'Neu anlegen'}{eat ? ' – per Foto oder von Hand' : ''}</button>
      <p className="sr" role="status">{query.trim() ? `${hits.length} Treffer` : ''}</p>
      {groups.map(([g, list]) => (
        <Group key={g} name={g} open={!!query.trim() || groups.length === 1 || g.startsWith('Eigene')} count={list.length} chosen={list.filter((r) => mine(r.name)).length}>
          <ul>
            {list.map((r) => {
              const t = mine(r.name);
              return (
                <li key={r.key}>
                  <button type="button" className="pick" aria-pressed={!!t} onClick={() => update((s) => (t ? D.removeTile(s, profile.id, t.id) : D.addTile(s, profile.id, r.tile())))}>
                    <span>{r.name}{eat && D.showsNumbers(profile) && <small>{D.per100Text(state, r.key)}</small>}</span><span className="pick__state">{t ? <><Icon name="check" size={16} /> Kachel</> : <Icon name="plus" size={16} />}</span>
                  </button>
                  {r.food && <button type="button" className="round" data-fb="Eigenes Produkt ändern" aria-label={`${r.name} ändern`} title="Ändern" onClick={() => setForm({ food: r.food })}><Icon name="rename" size={16} /></button>}
                </li>
              );
            })}
          </ul>
        </Group>
      ))}
      {eat && D.showsNumbers(profile) && <p className="hint hint--left">Richtwerte aus: {D.SOURCE}. Wo nichts steht, gibt es dort keinen passenden Eintrag.</p>}
      {query.trim() && !hits.length && <p className="hint">Nichts gefunden. Du kannst es oben neu anlegen.</p>}
    </Sheet>
  );
}

/** A355: Gruppen zum Auf- und Zuklappen, mit Anzahl; Treffer der Suche stehen immer offen */
function Group(props: { name: string; open: boolean; count: number; chosen: number; children: ReactNode }) {
  if (props.open) return <section className="group" aria-label={props.name}><h3>{props.name}</h3>{props.children}</section>;
  return <details className="group more"><summary>{props.name} ({props.count}){props.chosen ? ` · ${props.chosen} ${props.chosen === 1 ? 'Kachel' : 'Kacheln'}` : ''}</summary>{props.children}</details>;
}

function PlainForm(props: { name: string; cat: Cat; profile: D.Profile; onBack?: () => void; onClose: () => void }) {
  const [name, setName] = useState(props.name);
  const [unit, setUnit] = useState(PLAIN[props.cat][0]!);
  return (
    <Sheet title={props.cat === 'bewegung' ? 'Eigene Aktivität' : 'Eigenes Befinden'} onClose={props.onClose} onBack={props.onBack}>
      <form onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; update((s) => D.addTile(s, props.profile.id, { id: D.newId(), cat: props.cat, name: name.trim(), units: [unit] })); props.onClose(); }}>
        <label className="field">Name<input value={name} onChange={(e) => setName(e.target.value)} required data-first="" autoComplete="off" /></label>
        {PLAIN[props.cat].length > 1 && <Chips label="Womit zählst du es?" options={PLAIN[props.cat].map(unitName)} value={unitName(unit)} onChange={(v) => setUnit(PLAIN[props.cat].find((u) => unitName(u) === v) ?? unit)} />}
        <button className="go">Kachel anlegen</button>
      </form>
    </Sheet>
  );
}

function FoodForm(props: { food?: D.Food; name?: string; cat: 'essen' | 'trinken'; profile: D.Profile; onBack?: () => void; onClose: () => void; onEat?: (t: D.Tile) => void }) {
  const f = props.food;
  const [name, setName] = useState(f?.name ?? props.name ?? '');
  const [base, setBase] = useState<'g' | 'ml'>(f?.base ?? (props.cat === 'essen' ? 'g' : 'ml'));
  const [unit, setUnit] = useState(f?.portion?.unit ?? '');
  const [amount, setAmount] = useState(f?.portion && !f.noSize ? String(f.portion.amount).replace('.', ',') : '');
  // Viele Packungen nennen die Werte je Portion: so eintragen, gespeichert wird je 100 (Feedback Enrico 17.12. 07:59)
  const [perPortion, setPerPortion] = useState(f?.by === 'portion' && !!f.portion);
  const [basis, setBasis] = useState(!!f); // steht fest, wofür die Werte gelten (selbst gewählt oder vom Foto)?
  const typed = (v: Val | undefined) => showVal(v && f?.by === 'portion' && f.portion ? D.fromPer100(v, f.portion.amount) : v);
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(D.NUTRIENTS.map(([id]) => [id, typed(f?.per100?.[id])])));
  const [extra, setExtra] = useState<ExtraDraft[]>(() => (f?.extra ?? []).map(({ val, ...x }) => ({ ...x, text: typed(val) })));
  const [tried, setTried] = useState(false);
  const [look, setLook] = useState<{ busy?: boolean; msg: string; url?: string; check: string[] }>({ msg: '', check: [] });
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
      const l = await readLabel(file);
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
        setLook({ url, check, msg: [`${got} von ${D.NUTRIENTS.length} Werten aus dem Text gelesen.`, gone.length ? `Nicht gefunden: ${gone.join(', ')}.` : '', p.fat ? `Zur Energie würden etwa ${p.fat} g Fett passen.` : '', p.per ? '' : `Im Bild steht nicht, wofür die Werte gelten – eingestellt ist ${each ? `1 ${word}` : `100 ${p.base ?? base}`}.`, 'Bitte mit dem Bild vergleichen.'].filter(Boolean).join(' ') });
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
      if (!onlyMore && l.portion && !amount.trim()) { setAmount(String(l.portion)); if (!unit) setUnit(l.base === 'ml' ? (l.portion >= 400 ? 'do' : 'fl') : 'st'); }
      setLook({ msg: `${onlyMore ? `${names}.` : `${got} von ${D.NUTRIENTS.length} Werten gelesen${more.length ? `, dazu ${names}` : ''}.`}${l.more.litre ? ' Die Angaben je Liter sind auf 100 ml umgerechnet.' : ''}${dose} Bitte mit dem Foto vergleichen${check.length ? ' – vor allem die markierten Felder' : ''}.`, url, check });
    } catch { setLook({ msg: 'Die Texterkennung ließ sich nicht starten. Du kannst die Werte unten von Hand eintragen.', url, check: before }); }
  };
  const units = PLAIN[props.cat].filter((u) => u !== 'g' && u !== 'ml');
  const bad = D.NUTRIENTS.filter(([id]) => vals[id]!.trim() && !parseVal(vals[id]!)).map(([id]) => id);
  const badExtra = extra.filter((x) => x.text.trim() && !parseVal(x.text)).map((x) => x.id);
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
    if (!name.trim() || bad.length || badExtra.length || portionBad || (noSize && D.NUTRIENTS.some(([id]) => vals[id]!.trim()))) return;
    const more = extra.flatMap(({ text, ...x }) => { const val = parseVal(text); return val ? [{ ...x, val: to100(val) }] : []; });
    const count = unit || (portion || free ? first : '');
    const counted = free && (Object.keys(per100).length > 0 || more.length > 0);
    const food: D.Food = { id: f?.id ?? D.newId(), name: name.trim(), cat: props.cat, base, created: f?.created ?? Date.now(), ...(Object.keys(per100).length ? { per100 } : {}), ...(more.length ? { extra: more } : {}), ...(count && portion ? { portion: { unit: count, amount: portion.v }, ...(perPortion ? { by: 'portion' as const } : {}) } : counted ? { portion: { unit: count, amount: 100 }, by: 'portion' as const, noSize: true as const } : {}) };
    // Einheit ohne Gewicht: die Kachel zählt trotzdem damit, nur ohne Umrechnung (N5)
    const tile = D.tileFromFood(food);
    if (unit && !portion && !counted) tile.units = [unit, base];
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
          <ExtraFields list={extra} bad={badExtra} check={look.check} onTouch={(id) => setLook((l) => ({ ...l, check: l.check.filter((x) => x !== id) }))} onChange={setExtra} />
          {(one || hundred) && <div className="percalc" role="status">{one && <p><b>1 {word}{grams ? ` (${showVal({ v: grams })} ${base})` : ''}</b>{one}</p>}{hundred && <p><b>100 {base}</b>{hundred}</p>}</div>}
          <p className="hint">So schreiben, wie es auf der Packung steht. Steht dort „&lt;0,5“, tippe auf das „&lt;“ im Feld. Fehlt etwas auf der Packung, bleibt das Feld leer.</p>
        </details>
        {bad.length + badExtra.length > 0 && <p className="err" role="alert">Bitte prüfen: {[...D.NUTRIENTS.filter(([id]) => bad.includes(id)).map(([, n]) => n), ...extra.filter((x) => badExtra.includes(x.id)).map((x) => x.name)].join(', ')}</p>}
        <button className="go">{f ? 'Speichern' : 'Anlegen und als Kachel zeigen'}</button>
        {!f && props.onEat && <button type="button" className="btn btn--wide" onClick={() => save(true)}><Icon name={props.cat === 'essen' ? 'catFood' : 'drop'} size={18} /> <span>Anlegen und gleich eintragen<small className="soft">Danach wählst du, wie viel du davon {props.cat === 'essen' ? 'gegessen' : 'getrunken'} hast</small></span></button>}
      </form>
    </Sheet>
  );
}

export function OrderSheet(props: { profile: D.Profile; cat: Cat; onClose: () => void; onAdd: (cat: Cat) => void }) {
  const { profile } = props;
  const [cat, setCat] = useState(props.cat);
  const tiles = profile.tiles.filter((t) => t.cat === cat);
  const [gone, setGone] = useState<D.Tile[]>([]);
  return (
    <Sheet title="Kacheln ordnen und entfernen" sub="Einträge bleiben, auch wenn die Kachel weg ist" onClose={props.onClose}>
      <ModeDial small label="Bereich" options={CATS} value={cat} onChange={setCat} />
      <ul className="order" data-fb="Kacheln ordnen: Zeile">
        {tiles.map((t, i) => (
          <li key={t.id}>
            <span>{t.name}</span>
            <button type="button" className="round" aria-label={`${t.name} nach vorn`} title="Nach vorn" aria-disabled={i === 0} onClick={() => update((s) => D.moveTile(s, profile.id, t.id, -1))}><Icon name="chevronUp" size={18} /></button>
            <button type="button" className="round" aria-label={`${t.name} nach hinten`} title="Nach hinten" aria-disabled={i === tiles.length - 1} onClick={() => update((s) => D.moveTile(s, profile.id, t.id, 1))}><Icon name="chevronDown" size={18} /></button>
            <button type="button" className="round" aria-label={`Kachel ${t.name} entfernen`} title="Kachel entfernen" onClick={() => { setGone([t, ...gone]); update((s) => D.removeTile(s, profile.id, t.id)); }}><Icon name="trash" size={18} /></button>
          </li>
        ))}
      </ul>
      {gone.filter((t) => t.cat === cat).map((t) => <button key={t.id} type="button" className="btn btn--wide" data-fb="Kachel zurückholen" onClick={() => { setGone(gone.filter((x) => x !== t)); update((s) => D.addTile(s, profile.id, t)); }}><Icon name="undo" size={18} /> „{t.name}“ zurückholen</button>)}
      {!tiles.length && <p className="hint">Hier gibt es noch keine Kacheln.</p>}
      <button type="button" className="btn btn--wide" onClick={() => props.onAdd(cat)}><Icon name="plus" size={18} /> Kachel hinzufügen</button>
    </Sheet>
  );
}
