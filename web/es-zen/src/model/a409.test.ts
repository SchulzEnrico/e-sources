/** A409 (F-282): Selbstprüfung A408, Rot für Schlaf- und Beruhigungsmittel, gemeinsamer Baustein „Änderungen übernehmen“ */
import { describe, expect, it } from 'vitest';
import * as M from './meds';
import apply from '../ui/Apply.tsx?raw';
import med from '../ui/MedOnce.tsx?raw';
import menu from '../ui/TileMenu.tsx?raw';
import energy from '../ui/Energy.tsx?raw';

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
/** Sättigung im HSV-Sinn: 0 grau, 1 kräftig */
const sat = (h: string) => { const c = rgb(h); const mx = Math.max(...c); return mx ? (mx - Math.min(...c)) / mx : 0; };
const dist = (a: string, b: string) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

describe('A409 Rot für Schlaf- und Beruhigungsmittel (Enrico 20.12. 07:27 „nicht rot genug … ähnelt viel zu sehr den Homöopathischen“)', () => {
  it('kräftiges Rot, weit weg von Homöopathisch', () => {
    expect(sat(M.GROUP_COLORS.benzo)).toBeGreaterThan(0.75);
    expect(dist(M.GROUP_COLORS.benzo, M.GROUP_COLORS.homoe)).toBeGreaterThan(200);
  });
  it('die drei Rottöne bleiben untereinander gut unterscheidbar', () => {
    const [b, o, k] = [M.GROUP_COLORS.benzo, M.GROUP_COLORS.opi, M.GROUP_COLORS.kombi];
    expect(Math.min(dist(b, o), dist(b, k), dist(o, k))).toBeGreaterThan(60);
  });
});

describe('A409 ein Baustein „Änderungen übernehmen“ (Enrico 20.12. 07:15/07:21)', () => {
  it('rot umrandet nur bei Abweichung, Meldung am Knopf höchstens 2 s, nie still', () => {
    expect(apply).toContain("props.differs ? ' is-changed' : ''"); expect(apply).toContain('aria-disabled={!props.differs}');
    expect(apply).toContain('SAID_MS = 2000'); expect(apply).toContain('onApply: () => string');
    expect(apply).toContain('{NOT_YET}'); expect(apply).toContain('Verwerfen');
  });
  it('Medikamente und Kacheln aus der Liste nutzen ihn', () => {
    expect(med).toContain('<ApplyChanges label={forTile'); expect(med).not.toContain('sayTook');
    expect(menu).toContain('<ApplyChanges label="Kachel ändern"'); expect(menu).not.toContain("'Gespeichert ✓'");
  });
  it('„Fertig“ mit offenen Änderungen schließt nicht still, sondern zeigt den Knopf', () => {
    expect(menu).toContain('if (changed) { setWarn(true); focusApply(); return; }');
  });
});

describe('A409 Selbstprüfung A408', () => {
  it('„Ich esse gerade sehr wenig“: der Hinweis nimmt nach dem Ankreuzen immer den Fokus', () => {
    expect(energy).toContain('grab = true; edit(p.id, { halt:');
  });
  it('„Was für ein Mittel? · Schmerzmittel“ mit Leerzeichen', () => {
    expect(med).toContain(`<>{' '}<span className="artpick__now">`);
  });
});

// ---------------------------------------------------------------- Bau nach Doc A409 (Enrico 20.12. 07:46 „Bauen wir nach deinem Vorschlag. mach es intuitiv“)
import * as D from './data';
import * as H from './habits';
import * as T from './training';
import { POOL } from './pool';
import entry from '../ui/EntrySheet.tsx?raw';
import form from '../ui/FoodForm.tsx?raw';
import habitsUi from '../ui/Habits.tsx?raw';
import train from '../ui/Train.tsx?raw';
import * as S from './share';

const start = () => { const s = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); return { s, pid: s.profiles[0]!.id }; };
const milk = (o: Partial<D.Food> = {}): D.Food => ({ id: 'f1', name: 'Hafermilch Barista', cat: 'trinken', base: 'ml', per100: { kcal: { v: 59 } }, portion: { unit: 'pk', amount: 1000 }, code: '4011800527124', created: 1, ...o });
const withTile = (s: D.State, pid: string, f: D.Food) => { const t = { ...D.tileFromFood(f), id: 't1' }; return D.addTile(D.putFood(s, f), pid, t); };
const drink = (ref: string, day = '2026-12-19'): D.Entry => ({ id: `e${day}`, day, cat: 'trinken', name: 'Hafermilch Barista', unit: 'ml', amount: 200, time: '08:00', ref, created: 2 });

describe('A409 K3 – alte Tage rechnen nie mit neuen Produktwerten', () => {
  it('ohne Einträge: direkt geändert, gleiche Kennung', () => {
    const { s, pid } = start(); const a = withTile(s, pid, milk());
    const r = D.reviseFood(a, milk({ per100: { kcal: { v: 46 } } }));
    expect(r.fresh).toBe(false); expect(r.id).toBe('f1'); expect(r.state.foods.find((f) => f.id === 'f1')?.per100?.kcal?.v).toBe(46);
  });
  it('mit Einträgen: neue Fassung ab heute, alter Eintrag behält 59 kcal, Kachel zeigt die neue an derselben Stelle', () => {
    const { s, pid } = start(); const a = D.putEntry(withTile(s, pid, milk()), pid, drink('f1'));
    const r = D.reviseFood(a, milk({ per100: { kcal: { v: 46 } }, maker: 'Oatly' }));
    expect(r.fresh).toBe(true); expect(r.id).not.toBe('f1');
    const old = r.state.foods.find((f) => f.id === 'f1')!; const nu = r.state.foods.find((f) => f.id === r.id)!;
    expect(old.per100?.kcal?.v).toBe(59); expect(old.next).toBe(r.id); expect(old.code).toBeUndefined();
    expect(nu.per100?.kcal?.v).toBe(46); expect(nu.code).toBe('4011800527124'); expect(nu.maker).toBe('Oatly');
    const t = r.state.profiles[0]!.tiles.find((x) => x.id === 't1')!; expect(t.ref).toBe(r.id); expect(t.was).toContain('f1');
    const e = r.state.profiles[0]!.entries[0]!; expect(D.sumNutrients(D.partsOf(r.state, e.ref, 200, [])).kcal).toBeCloseTo(118, 5);
    expect(D.lastOf(r.state.profiles[0]!, t)?.id).toBe(e.id); // „wie letztes Mal“ bleibt
    expect(D.shownFoods(r.state).map((f) => f.id)).toEqual([r.id]); expect(D.foodByCode(r.state, '4011800527124')?.id).toBe(r.id);
  });
  it('nur Name, Strichcode oder Hersteller: Korrektur ohne neue Fassung', () => {
    const { s, pid } = start(); const a = D.putEntry(withTile(s, pid, milk()), pid, drink('f1'));
    const r = D.reviseFood(a, milk({ name: 'Haferdrink Barista', maker: 'Oatly' })); expect(r.fresh).toBe(false); expect(r.state.foods).toHaveLength(1);
  });
  it('Gerichte nehmen die neue Fassung als Zutat, ihre alten Einträge behalten die Abschrift', () => {
    const { s, pid } = start(); let a = D.putEntry(withTile(s, pid, milk()), pid, drink('f1'));
    a = D.putFood(a, { id: 'g1', name: 'Porridge', cat: 'essen', base: 'g', dish: { parts: [{ name: 'Hafermilch Barista', ref: 'f1', amount: 200, unit: 'ml' }], makes: 1 }, created: 1 });
    const r = D.reviseFood(a, milk({ per100: { kcal: { v: 46 } } }));
    expect(r.state.foods.find((f) => f.id === 'g1')!.dish!.parts[0]!.ref).toBe(r.id);
  });
  it('Hersteller und `next` überstehen das Bereinigen; geteilt wird nie `next`', () => {
    const c = D.cleanFoods([{ ...milk(), maker: '  Oatly ', next: 'f2' }])[0]!; expect([c.maker, c.next]).toEqual(['Oatly', 'f2']);
    expect(S).toBeTruthy();
  });
  it('Oberfläche: „Produkt ändern“ mit „Änderungen übernehmen“ und „Fertig“, Hersteller-Feld, neue Fassung über reviseFood', () => {
    expect(form).toContain('D.reviseFood(s, food)'); expect(form).toContain('<ApplyChanges label="Produkt ändern"'); expect(form).toContain('Hersteller oder Marke'); expect(form).not.toContain("{f ? 'Speichern'");
  });
});

describe('A409 K1/K2/K7 – Vorgabe der Kachel geht vor „wie letztes Mal“', () => {
  it('setTileUse speichert Einheit, Menge, „Dazu“ an der Kachel, Einträge bleiben', () => {
    const { s, pid } = start(); const a = D.putEntry(withTile(s, pid, milk()), pid, drink('f1'));
    const use: D.TileUse = { unit: 'ml', amount: 150, adds: [{ name: 'Zimt', amount: 1, unit: 'pr' }] };
    const b = D.setTileUse(a, pid, 't1', use);
    expect(b.profiles[0]!.tiles[0]!.use).toEqual(use); expect(b.profiles[0]!.entries).toBe(a.profiles[0]!.entries);
    expect(D.sameUse(use, { ...use })).toBe(true); expect(D.sameUse(use, { ...use, amount: 200 })).toBe(false);
  });
  it('Fenster „Eintragen“: Vorgabe vor letztem Mal, „Kachel ändern“ mit dem Baustein', () => {
    expect(entry).toContain('use0?.unit === u ? use0.amount : last?.unit === u'); expect(entry).toContain('const known = entry ? entry.adds : use0 ? (use0.adds ?? []) : last?.adds;');
    expect(entry).toContain('<ApplyChanges label="Kachel ändern" differs={useDiffers}'); expect(entry).toContain("'Für die Kachel gemerkt ✓'");
  });
});

describe('A409 K4 – Kachel aus der Liste wird zum eigenen Produkt', () => {
  it('poolSeed übernimmt Name, Werte je 100 und die Größe der Einheit', () => {
    const item = POOL.find((p) => p.name === 'Hafermilch')!; const t: D.Tile = { id: 'k', cat: 'trinken', name: 'Hafermilch', units: item.units, ref: item.id };
    const f = D.poolSeed(D.EMPTY, t)!; expect(f.name).toBe('Hafermilch'); expect(f.base).toBe('ml'); expect(f.portion).toEqual({ unit: 'gl', amount: 200 });
  });
  it('Bewegung und Befinden haben keine Vorlage', () => {
    const b = POOL.find((p) => p.cat === 'bewegung')!; expect(D.poolSeed(D.EMPTY, { id: 'b', cat: 'bewegung', name: b.name, units: b.units, ref: b.id })).toBeNull();
  });
  it('„Kachel anpassen“ bietet „Nährwerte, Packung oder Hersteller ändern“', () => { expect(menu).toContain('Nährwerte, Packung oder Hersteller ändern'); expect(menu).toContain('swapOf={live.id}'); });
});

describe('A409 K6 – Gewohnheiten-Kacheln', () => {
  const prof = () => H.agree(D.activeProfile(D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []))!);
  it('vorgegebene Kachel wird zur eigenen an derselben Stelle, mit Vorgabe und Größen-Knöpfen', () => {
    const p = prof(); const at = H.tilesOf(p).findIndex((x) => x.id === 'bier');
    const q = H.editHabitTile(p, 'bier', { name: 'Pils', ml: 500, vol: 4.9 }); const t = H.tilesOf(q)[at]!;
    expect([t.name, t.ml, t.vol, t.set, t.from]).toEqual(['Pils', 500, 4.9, true, 'bier']); expect(t.id).not.toBe('bier'); expect(H.sizesOf(t).length).toBeGreaterThan(0);
    const c = H.cleanSet(JSON.parse(JSON.stringify(q.habitSet))); expect(c?.tiles?.find((x) => x.id === t.id)).toMatchObject({ set: true, from: 'bier' });
  });
  it('ohne Einwilligung oder ohne Namen ändert sich nichts', () => {
    const p = prof(); expect(H.editHabitTile(p, 'bier', { name: ' ' })).toBe(p);
    const q = D.activeProfile(D.addProfile(D.EMPTY, 'Ohne', { kenn: { color: 1 }, accent: '#64a970' }, []))!; expect(H.editHabitTile(q, 'bier', { name: 'Pils' })).toBe(q);
  });
  it('Fenster: Vorgabe vor letztem Mal, Cannabis-Werte über denselben Knopf', () => {
    expect(habitsUi).toContain('tile.set ? tile : H.lastSize(p, tile)'); expect(habitsUi).not.toContain('Als meine üblichen Werte merken'); expect(habitsUi).toContain('<ApplyChanges label="Kachel ändern" differs={kDiffers}');
  });
});

describe('A409 K8/K9 – Trainingspläne', () => {
  const base = () => { const e1 = T.newEx('Kniebeuge'); const e2 = T.newEx('Plank', 'sek'); const plan = { ...T.newPlan('Start'), ex: [{ ...e1, sets: 3, kg: true as const }, e2] }; return { plan, e1, e2, p: T.putPlan({} as D.Profile, plan) }; };
  it('Übung ohne Einträge ersetzen: einfach ausgetauscht, Zählart und Felder bleiben', () => {
    const { plan, e1, p } = base(); const n = T.replaceEx(p, plan, e1.id, 'Ausfallschritt', '2026-12-20');
    expect(n.ex.map((e) => e.name)).toEqual(['Ausfallschritt', 'Plank']); expect(n.ex[0]).toMatchObject({ sets: 3, kg: true }); expect(n.ex[0]!.swap).toBeUndefined();
  });
  it('mit Einträgen: neue an derselben Stelle, alte ausgeblendet, beide mit Tag – Werte getrennt', () => {
    const { plan, e1, p } = base(); const q = T.putSession(p, { id: 's', day: '2026-12-19', plan: plan.id, planName: 'Start', done: [T.doneOf(plan.ex[0]!, [10, 10, 10], 40)!], created: 1 });
    const n = T.replaceEx(q, plan, e1.id, 'Ausfallschritt', '2026-12-20');
    expect(T.shownEx(n).map((e) => e.name)).toEqual(['Ausfallschritt', 'Plank']);
    const old = n.ex.find((e) => e.id === e1.id)!; const nu = n.ex.find((e) => e.name === 'Ausfallschritt')!;
    expect(old).toMatchObject({ off: true, swap: { by: nu.id, day: '2026-12-20' } }); expect(nu.swap).toEqual({ of: e1.id, day: '2026-12-20' });
    expect(T.cleanTrain(JSON.parse(JSON.stringify({ plans: [n] })))?.plans?.[0]?.ex.find((e) => e.id === e1.id)?.swap).toEqual({ by: nu.id, day: '2026-12-20' });
  });
  it('gleicher oder leerer Name: nichts', () => { const { plan, e1, p } = base(); expect(T.replaceEx(p, plan, e1.id, 'Kniebeuge', '2026-12-20')).toBe(plan); expect(T.replaceEx(p, plan, e1.id, ' ', '2026-12-20')).toBe(plan); });
  it('„Plan ändern“ ist ein Entwurf mit „Änderungen übernehmen“; „Fertig“ mit offenen Änderungen fragt nach', () => {
    expect(train).toContain('const put = (x: T.Plan) => setDraft(x);'); expect(train).toContain('<ApplyChanges label="Plan ändern"'); expect(train).toContain('if (differs) { setWarn(true); focusApply(); return; } props.onBack();');
    expect(train).toContain('T.dropExIn(p, plan, e.id)'); expect(train).toContain('Übung ersetzen');
  });
});

describe('A409 K5 – Hersteller an eigener Medikamenten-Kachel', () => {
  it('editOnceTile speichert ihn, Bereinigen behält ihn', () => {
    let q = M.addOnceTile(M.agreeMeds(H.agree(D.activeProfile(D.addProfile(D.EMPTY, 'P', { kenn: { color: 1 }, accent: '#64a970' }, []))!)), { id: 't', group: 'schmerz', name: 'Ibuprofen', str: '400 mg', created: 1 });
    q = M.editOnceTile(q, 't', { group: 'schmerz', name: 'Ibuprofen', str: '400 mg', herst: 'ratiopharm' }) as D.Profile;
    expect(M.tilesOfMeds(q)[0]).toMatchObject({ herst: 'ratiopharm' }); expect(M.cleanMeds(JSON.parse(JSON.stringify(q.meds)))?.tiles?.[0]).toMatchObject({ herst: 'ratiopharm' });
  });
});

describe('A409 Medikamenten-Kachel ohne „Wofür“ (Enrico 20.12. 07:58 „nicht auf der Kachel … erst wenn man die Kachel öffnet“)', () => {
  it('auf der Kachel nur Name und Stärke, „Wofür“ im geöffneten Fenster', () => { expect(med).not.toContain('tile__fuer'); expect(med).not.toContain('wofür ${srcLong(f)}'); expect(med).toContain('Indikation ({srcLong(seedFuer)}): {seedFuer.text}'); });
});
