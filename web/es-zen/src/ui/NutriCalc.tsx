/**
 * A419 (Doc A418 „Nährwertrechner wie Foodlex“, entschieden C – Enrico 20.12. 15:27 „Das soll wie bei foodlex sein. es muss so genau wie möglich
 * gehen“): Fenster „Nährwerte berechnen“ im Menü. Zutaten mit Gramm (Rohgewicht), Portionen, freiwillig das gewogene Fertiggewicht; darunter die
 * Nährwerttabelle je 100 g, je Portion und gesamt. Gerechnet ungerundet (`nutriTable`), gerundet erst in der Anzeige (EU-Leitlinie). Speichert
 * nichts, bis „Als Gericht speichern“ – Angefangenes bleibt als Entwurf stehen. Folgt `showsNumbers` (N9): in der Ausnahmesituation und bei
 * abgeschalteten Nährwerten keine Zahlen.
 */
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import { inHalt } from '../model/energy';
import { type NutriTable, ROUND_SOURCE, TABLE_ROWS, approxText, energyText, nutriTable, shownValue } from '../model/nutriTable';
import { de, qty, range } from '../model/units';
import { DishForm, Ingredients } from './DishSheet';
import { clearDraft, draft, setDraft } from './drafts';
import { shareOrDownload } from './out';
import { Sheet } from './Sheet';
import { Wheel } from './Wheel';
import { RecipeTake } from './RecipeTake';

const PORTIONS = range(1, 20, 1);
interface Calc { parts: D.Add[]; makes: number; done?: number; /** A420: aus „Rezept übernehmen“ – für „Als Gericht speichern“ */ name?: string; steps?: string }
const keyOf = (pid: string) => `calc:${pid}`;
const loadCalc = (pid: string): Calc => { try { const c = JSON.parse(draft(keyOf(pid)) ?? '') as Calc; return { parts: Array.isArray(c.parts) ? c.parts : [], makes: c.makes > 0 ? c.makes : 1, ...(c.done && c.done > 0 ? { done: c.done } : {}), ...(typeof c.name === 'string' && c.name ? { name: c.name.slice(0, 80) } : {}), ...(typeof c.steps === 'string' && c.steps ? { steps: c.steps } : {}) }; } catch { return { parts: [], makes: 1 }; } };

/** Tabelle wie auf der Packung – auch im Fenster „Gericht zusammenstellen“ */
export function NutriTableView(props: { t: NutriTable; unit: 'g' | 'ml'; portions: number; portionWord?: string }) {
  const { t, unit } = props;
  const cols: { k: 'per100' | 'portion' | 'total'; head: string }[] = [{ k: 'per100', head: `je 100 ${unit}` }, ...(props.portions > 1 ? [{ k: 'portion' as const, head: `je ${props.portionWord ?? 'Portion'}` }] : []), { k: 'total', head: 'gesamt' }];
  const rows = TABLE_ROWS.filter((r) => r.id !== 'ballast' || t.total.ballast !== undefined);
  const gaps = Object.entries(t.gaps).filter(([id]) => id !== 'ballast') as [D.NutrientId, string[]][];
  const ap = t.approx.length ? '≈ ' : ''; // A420: mit Richtgewicht nur ungefähr
  return (
    <div className="ntab" data-fb="Nährwerttabelle">
      <table>
        <caption>Nährwerte{t.base ? <small> · bezogen auf {t.done ? 'das gewogene Fertiggewicht' : 'das Rohgewicht'} {t.done ? '' : ap}{de(Math.round(t.base * 10) / 10)} {unit}</small> : null}</caption>
        <thead><tr><th scope="col"><span className="sr-only">Nährwert</span></th>{cols.map((c) => <th key={c.k} scope="col">{c.head}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={r.sub ? 'ntab__sub' : undefined}>
              <th scope="row">{r.name}</th>
              {cols.map((c) => { const x = t[c.k]; const v = x[r.id]; return <td key={c.k}>{v === undefined ? <span aria-label="fehlt">–</span> : r.id === 'kcal' ? energyText(x).split(' / ').map((s, i) => <span key={i} className="ntab__e">{ap}{s}</span>) : approxText(ap, shownValue(r.id, v))}</td>; })}
            </tr>
          ))}
        </tbody>
      </table>
      {t.approx.length > 0 && <p className="hint hint--left">„≈“: Mit Richtgewicht gerechnet bei {t.approx.join(', ')}. Wiegen macht es genauer – trag dein Gewicht bei der Zutat unter „Selbst gewogen“ ein.</p>}
      {t.noWeight.length > 0 && <p className="hint hint--left">Ohne Gewicht: {t.noWeight.join(', ')}. Bitte in Gramm angeben, dann rechnet ES-zen.</p>}
      {gaps.length > 0 && <p className="hint hint--left">Fehlende Werte, deshalb steht dort „–“: {gaps.map(([id, l]) => `${TABLE_ROWS.find((r) => r.id === id)!.name} bei ${l.join(', ')}`).join('; ')}. ES-zen schätzt nichts dazu.</p>}
      <p className="hint hint--left">Gerechnet mit allen Nachkommastellen, gerundet erst hier nach dem <a href={ROUND_SOURCE.url} target="_blank" rel="noreferrer">Leitfaden der EU-Kommission</a>. Salz = Natrium × 2,5. Woher die Werte stammen, steht an jeder Zutat.</p>
    </div>
  );
}

/** Tabelle als Bild zum Teilen (N8) – mit dem Satz, dass sie nicht für Verkaufsetiketten gedacht ist */
async function tablePng(title: string, t: NutriTable, unit: 'g' | 'ml', portions: number): Promise<Blob> {
  const cols = ['je 100 ' + unit, ...(portions > 1 ? ['je Portion'] : []), 'gesamt']; const keys: ('per100' | 'portion' | 'total')[] = ['per100', ...(portions > 1 ? ['portion' as const] : []), 'total'];
  const rows = TABLE_ROWS.filter((r) => r.id !== 'ballast' || t.total.ballast !== undefined);
  const W = 900; const H = 190 + rows.length * 52 + 90; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#111111';
  g.font = '700 34px system-ui, sans-serif'; g.fillText(title || 'Nährwerte', 36, 58);
  g.font = '400 22px system-ui, sans-serif'; g.fillText(t.base ? `bezogen auf ${t.done ? 'das gewogene Fertiggewicht' : 'das Rohgewicht'} ${de(Math.round(t.base))} ${unit}${portions > 1 ? ` · ${portions} Portionen` : ''}` : '', 36, 96);
  const x0 = 36; const colW = (W - 36 * 2 - 330) / cols.length; let y = 150;
  g.font = '700 22px system-ui, sans-serif'; cols.forEach((h, i) => g.fillText(h, x0 + 330 + i * colW, y));
  g.fillRect(x0, y + 14, W - 72, 3);
  rows.forEach((r, k) => {
    y += 52; g.font = `${r.sub ? 400 : 600} 22px system-ui, sans-serif`; g.fillText(r.name, x0 + (r.sub ? 22 : 0), y);
    const ap = t.approx.length ? '≈ ' : ''; keys.forEach((key, i) => { const x = t[key]; const v = x[r.id]; g.fillText(v === undefined ? '–' : (r.id === 'kcal' ? ap + energyText(x).replace(' / ', ' / ' + ap) : approxText(ap, shownValue(r.id, v))), x0 + 330 + i * colW, y); });
    if (k < rows.length - 1) { g.fillStyle = '#cccccc'; g.fillRect(x0, y + 16, W - 72, 1); g.fillStyle = '#111111'; }
  });
  g.font = '400 18px system-ui, sans-serif'; g.fillText(`Berechnet mit ES-zen${t.approx.length ? ', „≈“ mit Richtgewicht (USDA FoodData Central)' : ''}. Nur für dich und Freunde – nicht für Verkaufsetiketten.`, 36, H - 50);
  g.fillText('Daten u. a.: Bundeslebensmittelschlüssel 4.0, Max Rubner-Institut (CC BY 4.0).', 36, H - 22);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('kein Bild'))), 'image/png'));
}

export function NutriCalcSheet(props: { state: D.State; profile: D.Profile; onClose: () => void; onBack?: () => void }) {
  const { state, profile } = props;
  const [c, setC] = useState<Calc>(() => loadCalc(profile.id));
  const [done, setDone] = useState(c.done ? String(c.done).replace('.', ',') : '');
  const [save, setSave] = useState(false); const [taking, setTaking] = useState(false);
  const [said, setSaid] = useState('');
  const sayT = useRef(0);
  const say = (t: string) => { setSaid(t); window.clearTimeout(sayT.current); sayT.current = window.setTimeout(() => setSaid(''), 2000); };
  useEffect(() => { if (c.parts.length || c.done || c.makes !== 1 || c.steps || c.name) setDraft(keyOf(profile.id), JSON.stringify(c)); else clearDraft(keyOf(profile.id)); }, [c, profile.id]);
  const doneNum = Number(done.replace(',', '.'));
  const doneOk = !done.trim() || (Number.isFinite(doneNum) && doneNum > 0 && doneNum <= 100000);
  const t = nutriTable(D.calcParts(state, c.parts), { portions: c.makes, done: doneOk && done.trim() ? doneNum : null });
  const numbers = D.showsNumbers(profile);
  const quiet = !numbers && inHalt({ base: profile.base, energy: profile.energy });
  if (save) return <DishForm state={state} profile={profile} cat="essen" parts={c.parts} makes={c.makes} name={c.name} steps={c.steps} onBack={() => setSave(false)} onClose={props.onClose} />;
  if (taking) return <RecipeTake state={state} profile={profile} onBack={() => setTaking(false)} onClose={props.onClose} onTake={(r) => { setC((x) => ({ ...x, parts: [...x.parts, ...r.parts.filter((a) => !x.parts.some((b) => b.ref === a.ref))], ...(r.makes ? { makes: r.makes } : {}), ...(r.steps ? { steps: r.steps } : {}), ...(r.name ? { name: r.name } : {}) })); setTaking(false); say(`${r.parts.length} ${r.parts.length === 1 ? 'Zutat' : 'Zutaten'} übernommen ✓`); }} />;
  const share = async () => {
    try { const how = await shareOrDownload(await tablePng('Nährwerte', t, 'g', c.makes), 'ES-zen_Naehrwerte.png'); say(how === 'saved' ? 'Bild gesichert ✓' : ''); } catch { say('Das hat nicht geklappt. Bitte noch einmal.'); }
  };
  return (
    <Sheet place="Nährwerte berechnen" title="Nährwerte berechnen" sub="Zutaten in Gramm – Tabelle wie auf der Packung" onClose={props.onClose} onBack={props.onBack}>
      <p className="hint hint--left">Gib je Zutat das Rohgewicht ein, auch mit Kommastellen (Zahl in der Mitte des Rads antippen). Gespeichert wird nichts, bis du „Als Gericht speichern“ tippst – Angefangenes bleibt hier stehen.</p>
      <button type="button" className="btn btn--wide" onClick={() => setTaking(true)}><Icon name="catPhoto" size={18} /> <span>Rezept übernehmen<small className="soft">aus Foto, Bild oder Text – du prüfst vorher alles</small></span></button>
      <Ingredients state={state} profile={profile} cat="essen" label={c.parts.length ? 'Zutaten' : 'Welche Zutaten?'} parts={c.parts} onChange={(parts) => setC((x) => ({ ...x, parts }))} />
      <div className="makes"><p className="qname" aria-hidden="true">Wie viele Portionen?</p><Wheel short label="Wie viele Portionen?" values={PORTIONS.includes(c.makes) ? PORTIONS : [...PORTIONS, c.makes].sort((a, b) => a - b)} value={c.makes} format={(v) => qty(v, 'por')} onChange={(makes) => setC((x) => ({ ...x, makes }))} type={{ max: 200, done: (makes) => setC((x) => ({ ...x, makes: Math.max(1, Math.round(makes)) })) }} /></div>
      <label className="field">Gewicht nach dem Kochen in g (gewogen, wenn du magst)<input inputMode="decimal" autoComplete="off" value={done} aria-invalid={!doneOk} placeholder={t.raw ? `roh ${de(Math.round(t.raw))} g` : 'z. B. 850'} onChange={(e) => { setDone(e.target.value); const n = Number(e.target.value.replace(',', '.')); setC((x) => { const { done: _, ...rest } = x; return n > 0 && n <= 100000 ? { ...rest, done: n } : rest; }); }} /></label>
      <p className="hint hint--left">{doneOk ? 'Mit dem gewogenen Gewicht stimmt „je 100 g“ für das fertige Gericht am genauesten – Wasser verdampft oder kommt dazu. Ohne bezieht es sich auf das Rohgewicht.' : 'Bitte eine Zahl größer als 0 eingeben.'}</p>
      {c.parts.length > 0 && (numbers ? <NutriTableView t={t} unit="g" portions={c.makes} /> : <p className="hint hint--left">{quiet ? 'Gerade ohne Zahlen.' : 'Nährwerte sind in deinem Profil ausgeschaltet. Einschalten unter Menü › Profil und Grunddaten.'}</p>)}
      {c.parts.length > 0 && <>
        <button type="button" className="go" onClick={() => setSave(true)}>Als Gericht speichern</button>
        <div className="calc__more">
          {numbers && <button type="button" className="btn" onClick={() => void share()}><Icon name="share" size={18} /> Nährwerttabelle teilen</button>}
          <button type="button" className="btn" onClick={() => { setC({ parts: [], makes: 1 }); setDone(''); say('Geleert'); }}><Icon name="trash" size={18} /> Alles leeren</button>
        </div>
        {said && <p className="calc__said" role="status">{said}</p>}
      </>}
    </Sheet>
  );
}
