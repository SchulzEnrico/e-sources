/** A411 (F-282): Selbstprüfung A410, Rot ruhiger, Hinweis zur Art, globale Suche (Doc A409b W7), Vorschlag beim Befinden (W8) */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as M from './meds';
import * as G from './good';
import * as S from './search';
import * as T from './tips';
import * as GD from './guide';
import med from '../ui/MedOnce.tsx?raw';
import search from '../ui/Search.tsx?raw';
import good from '../ui/Good.tsx?raw';
import app from '../App.tsx?raw';
import logo from '../ui/Logo.tsx?raw';

const DAY = '2026-12-20';
const base = (): D.Profile => D.cleanProfile({ id: 'p1', name: 'Enrico', tiles: [], entries: [], books: [], pages: [], rules: { name: 'Meine Spielregeln', list: [] }, notes: {}, base: { weights: [] } })!;
const med1 = (id: string, name: string, group: M.MedGroup, x: Partial<M.Med> = {}): M.Med => ({ id, name, dose: '1 Tablette', times: ['22:00'], from: DAY, created: 1, group, ...x });
const exp = (of: string, text: string): M.Exp => ({ id: `${of}-${text.length}`, of, day: DAY, text, created: 5 });
function world(): D.Profile {
  let p = M.agreeMeds(base());
  p = M.putMed(p, med1('m1', 'Zopiclon', 'benzo', { fuer: { text: 'Schlafstörungen', src: 'packung' } }));
  p = M.putMed(p, med1('m2', 'Lasea', 'pflanz', { fuer: { text: 'Unruhe', src: 'packung' } }));
  p = G.setMedTags(p, 'm1', ['Unruhe']);
  p = G.setMedTags(p, 'm2', ['Unruhe']);
  p = G.putGood(p, { id: 'g1', name: 'Spaziergang am Wasser', kind: 'bewegung', tags: ['Stress'], created: 1 });
  p = G.putExp(p, exp('g1', 'Nach 20 Minuten ruhiger geworden'));
  p = { ...p, tiles: [{ id: 't1', cat: 'trinken', name: 'Kamillentee', units: ['tasse'] }], entries: [{ id: 'e1', day: '2026-12-18', cat: 'befinden', name: 'angespannt', unit: 'stufe', amount: 3, time: '20:00', note: 'nach dem Telefonat', created: 1 }], notes: { '2026-12-19': 'Ruhiger Abend mit Kamillentee' } };
  return p;
}
const O = { today: DAY, locked: false };

describe('A411 Hinweis zur Art stand im Bereich Medikamente nirgends (z. B. Codein → Opioide)', () => {
  it('ArtHint unter beiden Auswahlen und im Fenster „Etwas genommen“', () => {
    expect(med.match(/<ArtHint group=\{group\} \/>/g)?.length).toBe(3);
  });
});

describe('A411 App-Symbol im Kopf (Enrico 08:54–08:57)', () => {
  it('ES-zen zeigt im Kopf das Z (Favicon), nicht mehr das ganze Logo', () => {
    expect(logo).toMatch(/favicon\.svg\?v=z2/);
    expect(logo).not.toMatch(/es-zen-logo/);
  });
});

describe('A411 W7 globale Suche', () => {
  it('findet Kacheln, Einträge mit Notiz, Kurznotizen, Was mir guttut und Mittel über Indikation und Stichwort', () => {
    const p = world();
    expect(S.findAll(p, 'kamille', O).map((f) => f.key)).toEqual(['t:t1', 'n:2026-12-19']);
    expect(S.findAll(p, 'telefonat', O).map((f) => f.to)).toEqual([{ k: 'entry', id: 'e1', day: '2026-12-18' }]);
    expect(S.findAll(p, 'ruhiger geworden', O).map((f) => f.key)).toEqual(['g:g1']);
    expect(S.findAll(p, 'schlafstörung', O).map((f) => f.key)).toEqual(['m:m1']);
  });
  it('abhängig machende Mittel stehen ganz zuletzt in eigener Gruppe; nie Menge oder Uhrzeit', () => {
    const f = S.findAll(world(), 'unruhe', O);
    expect(f.map((x) => x.group)).toEqual(['mittel', 'risky']);
    expect(f.at(-1)!.title).toBe('Zopiclon');
    for (const x of f) expect(`${x.title} ${x.sub}`).not.toMatch(/Tablette|22:00/);
    expect(search).toMatch(/RISKY_NOTE/);
  });
  it('Mittel nur mit Einwilligung', () => {
    const p = { ...world(), meds: { ...world().meds, ok: undefined } };
    expect(S.findAll(p, 'unruhe', O)).toEqual([]);
  });
  it('gesperrte Workbooks werden nicht durchsucht, „Wenn es zu viel wird“ schon', () => {
    const p = { ...world(), books: [{ id: 'b1', name: 'Tagebuch', about: '', parts: [], created: 1 }, { id: 'b2', name: 'Halteplan', about: '', parts: [], from: 'halt', created: 1 }],
      pages: [{ id: 'pg1', book: 'b1', day: DAY, time: '10:00', status: 'neu' as const, values: { a: 'Geheimnis Meer' }, created: 1 }, { id: 'pg2', book: 'b2', day: DAY, time: '11:00', status: 'neu' as const, values: { a: 'Meer anschauen' }, created: 1 }] };
    expect(S.findAll(p, 'meer', O).map((f) => f.key).sort()).toEqual(['p:pg1', 'p:pg2']);
    expect(S.findAll(p, 'meer', { ...O, locked: true }).map((f) => f.key)).toEqual(['p:pg2']);
  });
  it('erst ab zwei Zeichen; Lupe im Kopf, Alt+S, Treffer öffnet die Stelle', () => {
    expect(S.findAll(world(), 'k', O)).toEqual([]);
    expect(app).toMatch(/className="round find-open"/);
    expect(app).toMatch(/e\.code === 'KeyS'/);
    expect(app).toMatch(/const goTo = \(t: Target(, from\?: 'find')?\)/); // A412: Herkunft „Suche“ dazu
    expect(GD.PLACES['Suchen']).toBeTruthy();
  });
});

describe('A411 W8 Vorschlag beim Befinden (Vorschlag B)', () => {
  it('„angespannt“ zeigt eigene Einträge über feste Stichworte, ohne Mittel zuerst, nie abhängig machende', () => {
    const h = G.moodHits(world(), 'angespannt');
    expect(h.map((x) => (x.kind === 'good' ? x.item.name : x.med.name))).toEqual(['Spaziergang am Wasser', 'Lasea']);
  });
  it('angenehmes Befinden bekommt keinen Vorschlag; nur feste Paare', () => {
    expect(G.moodHits(world(), 'ruhig')).toEqual([]);
    expect(G.moodKey('glücklich')).toBeUndefined();
    for (const t of Object.values(G.MOOD_TAGS).flat()) expect(G.TAG_SUGGEST as readonly string[]).toContain(t);
  });
  it('abschaltbar unter „Hinweise einstellen“; Kasten sagt nie, dass etwas hilft', () => {
    expect(T.SWITCHES.some((x) => x.id === 'guttut')).toBe(true);
    const box = good.slice(good.indexOf('export function MoodBox'));
    expect(box).toMatch(/G\.ONLY_YOURS/);
    expect(box).not.toMatch(/hilft dir|nimm|Dosis/i);
    expect(app).toMatch(/T\.tipOn\(profile, 'guttut'\)/);
  });
});
