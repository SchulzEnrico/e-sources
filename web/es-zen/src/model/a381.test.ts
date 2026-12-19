/** A381 (Doc A380 „Was mir guttut“, GT1–GT9): Sammlung, Erfahrungen mit Datum, Suche in „Wenn es zu viel wird“, Schutz bei Mitteln */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as G from './good';
import * as M from './meds';
import { outFile } from './folderData';
import { fromCells, marksOf, mergeCells, toCells } from './merge';
import { codeFromText } from './share';
import shareUi from '../ui/Share.tsx?raw';
import good from '../ui/Good.tsx?raw';
import help from '../ui/ProfileSheets.tsx?raw';
import meds from '../ui/Meds.tsx?raw';
import guide from './guide.ts?raw';
import getShare from '../ui/GetShare.tsx?raw';

const T = '2026-12-18';
const base = (): D.Profile => D.cleanProfile({ id: 'p1', name: 'Enrico', tiles: [], entries: [], books: [], pages: [], rules: { name: 'Meine Spielregeln', list: [] }, notes: {}, base: { weights: [] } })!;
const med = (id: string, name: string, group?: M.MedGroup, x: Partial<M.Med> = {}): M.Med => ({ id, name, dose: '1 Tablette', times: ['08:00'], from: T, created: 1, ...(group ? { group } : {}), ...x });
const withMeds = () => {
  let p = M.agreeMeds(base());
  for (const m of [med('m1', 'Zopiclon', 'benzo'), med('m2', 'Baldrian', 'homoe'), med('m3', 'Ibuprofen', 'schmerz', { fuer: { text: 'Leichte bis mäßige Schmerzen wie Kopfschmerzen', src: 'packung' } })]) p = M.putMed(p, m);
  return p;
};
const exp = (of: string, text: string, day = T, help?: 'ja' | 'nein'): M.Exp => ({ id: `${of}-${text.length}-${day}`, of, day, text, created: Date.now(), ...(help ? { help } : {}) });

describe('A381 Sammlung (GT1, E3) – auch Essen, Getränk, Bewegung, Schlaf (Enrico 14:58)', () => {
  it('Arten: Essen, Getränk, Bewegung, Schlaf und Ruhe, Menschen, Spielregel, Anderes', () => {
    expect(G.GOOD_KINDS.map((k) => k.id)).toEqual(['essen', 'trinken', 'bewegung', 'schlaf', 'mensch', 'regel', 'anders']);
  });
  it('anlegen, Erfahrung mit Datum, entfernen bleibt als Vermerk', () => {
    let p = G.putGood(base(), { id: 'g1', name: 'Kamillentee', kind: 'trinken', tags: ['Schlaf', 'schlaf', 'Unruhe'], created: 1 });
    expect(G.goodsOf(p)[0]!.tags).toEqual(['Schlaf', 'Unruhe']);
    p = G.putExp(p, exp('g1', 'Abends Tee, danach ruhiger eingeschlafen', '2026-12-10', 'ja'));
    p = G.putExp(p, exp('g1', 'Heute eher nicht', T, 'nein'));
    expect(G.expsOf(p, 'g1').map((e) => e.day)).toEqual([T, '2026-12-10']);
    p = G.dropGood(p, 'g1'); expect(G.goodsOf(p)).toEqual([]); expect(p.good!.items![0]!.gone).toBe(true);
  });
  it('ohne Mittel braucht es keine Einwilligung', () => {
    const p = G.putGood(base(), { id: 'g1', name: 'Spaziergang', kind: 'bewegung', created: 1 });
    expect(M.medsOk(p)).toBe(false); expect(G.allHits(p)).toHaveLength(1);
  });
});

describe('A381 Mittel (GT1, GT7)', () => {
  it('Einwilligung neu erfragt (MED_CONSENT ab 3, A401: 4), der Plan bleibt', () => {
    expect(M.MED_CONSENT).toBeGreaterThanOrEqual(3);
    const p = withMeds(); const old = D.cleanProfile({ ...p, meds: { ...p.meds, ok: { at: 5, v: 2 } } })!;
    expect(M.medsOk(old)).toBe(false); expect(old.meds!.list).toHaveLength(3);
  });
  it('Stichworte am Mittel und Erfahrungen nur mit Einwilligung, im Bereich Medikamente', () => {
    let p = withMeds(); p = G.setMedTags(p, 'm3', ['Kopfschmerz']); p = G.putExp(p, exp('m3', 'Hat bei Kopfschmerz geholfen', T, 'ja'));
    expect(p.meds!.exps).toHaveLength(1); expect(p.good).toBeUndefined();
    expect(G.medsWithGood(p).map((m) => m.id)).toEqual(['m3']);
    const off = M.wipeMeds(p, true); expect(G.allHits(off)).toEqual([]); expect(G.putExp(off, exp('m3', 'x'))).toEqual(off);
  });
  it('Speichern des Plans behält die Stichworte (MedForm liest sie frisch)', () => {
    expect(meds).toContain('tags: m ? M.medOf(y, m.id)?.tags : undefined');
    expect(meds).toContain('<MedGood');
  });
  it('Prüfen behält Stichworte und Erfahrungen, Löschmarke wirft Älteres weg', () => {
    let p = withMeds(); p = G.setMedTags(p, 'm2', ['Unruhe']); p = G.putExp(p, exp('m2', 'Ruhiger'));
    const c = M.cleanMeds(p.meds)!; expect(c.list!.find((m) => m.id === 'm2')!.tags).toEqual(['Unruhe']); expect(c.exps).toHaveLength(1);
    expect(M.cleanMeds({ ...p.meds, wiped: Date.now() + 10, ok: undefined })!.exps).toBeUndefined();
  });
});

describe('A381 Suche und Reihenfolge (GT2–GT5)', () => {
  const setup = () => {
    let p = withMeds();
    for (const [id, tag] of [['m1', 'Schlaf'], ['m2', 'Schlaf'], ['m3', 'Kopfschmerz']] as const) p = G.setMedTags(p, id, [tag]);
    p = G.putGood(p, { id: 'g1', name: 'Kamillentee', kind: 'trinken', tags: ['Schlaf'], created: 1 });
    p = G.putGood(p, { id: 'g2', name: 'Früh ins Bett', kind: 'schlaf', tags: ['Schlaf', 'Erschöpfung'], created: 2 });
    return G.putExp(p, exp('g2', 'Um 21 Uhr hingelegt, am Morgen klarer'));
  };
  it('erst ohne Mittel, dann Nahrungsergänzung/Homöopathisches, dann Medikamente, abhängig machende zuletzt', () => {
    const h = G.findGood(setup(), '', 'Schlaf');
    expect(h.map((x) => (x.kind === 'good' ? x.item.name : x.med.name))).toEqual(['Früh ins Bett', 'Kamillentee', 'Baldrian', 'Zopiclon']);
    const z = h.at(-1)!; expect(z.kind === 'med' && z.risky).toBe(true);
  });
  it('Wörter suchen in Namen, Stichworten, eigenen Worten und „Wofür“; ohne Akzent und Großschreibung', () => {
    const p = setup();
    expect(G.findGood(p, 'kopfschmerz').map((x) => x.kind === 'med' && x.med.id)).toEqual(['m3']);
    expect(G.findGood(p, 'morgen klarer').map((x) => x.kind === 'good' && x.item.id)).toEqual(['g2']);
    expect(G.findGood(p, 'fruh')).toHaveLength(0); expect(G.findGood(p, 'frueh')).toHaveLength(1);
    expect(G.findGood(p, '')).toHaveLength(5);
  });
  it('Stichwort-Knöpfe: benutzte zuerst, häufigste vorn; Vorschläge danach', () => {
    const p = setup(); expect(G.tagsInUse(p)[0]).toBe('Schlaf'); expect(G.tagChoices(p)).toContain('Unruhe');
  });
  it('„hat geholfen“ ändert die Reihenfolge nicht (GT6), zuletzt Erlebtes zuerst', () => {
    let p = G.putGood(base(), { id: 'a', name: 'A', kind: 'anders', created: 1 }); p = G.putGood(p, { id: 'b', name: 'B', kind: 'anders', created: 2 });
    p = G.putExp(p, exp('a', 'alt', '2026-12-01', 'ja')); p = G.putExp(p, exp('b', 'neu', T, 'nein'));
    expect(G.allHits(p).map((x) => x.kind === 'good' && x.item.id)).toEqual(['b', 'a']);
  });
});

describe('A381 Schutzregeln (GT3, GT4, GT6, Doc A362)', () => {
  it('fester Satz bei Mitteln, die abhängig machen können', () => {
    expect(G.RISKY).toEqual(expect.arrayContaining(['benzo', 'opi', 'kombi'])); expect(G.RISKY_NOTE).toBe('Nur so, wie es verordnet ist. Bei Unsicherheit: Praxis oder Apotheke.');
    expect(good).toContain('{hit.risky && <p className="good__risky"');
  });
  it('ein Treffer zeigt nie Menge, Uhrzeiten oder „nimm“; keine Sterne, kein Rot', () => {
    const hit = good.slice(good.indexOf('export function GoodHit'), good.indexOf('// ---------------------------------------------------------------- Suche'));
    for (const w of ['dose', 'times', 'planText', 'Nimm', 'nimm ', '★', 'Stern', 'Punkte']) expect(hit).not.toContain(w);
    expect(good).not.toMatch(/--red|color:\s*red/);
  });
  it('Nummern bleiben oben, die Suche steht darunter (GT8)', () => {
    const h = help.slice(help.indexOf('export function HelpSheet'));
    expect(h.indexOf('className="phones"')).toBeLessThan(h.indexOf('<GoodFind'));
  });
});

describe('A381 Abgleich, Ordner, Teilen (GT7)', () => {
  it('nie im verbundenen Ordner', () => {
    let p = G.putGood(base(), { id: 'g1', name: 'Kamillentee', kind: 'trinken', created: 1 }); p = G.putExp(p, exp('g1', 'geheim-tee'));
    const s = { ...D.EMPTY, profiles: [p], active: p.id };
    for (const all of [true, false]) expect(outFile(s, p, all).text).not.toContain('geheim-tee');
    expect(JSON.stringify(D.fileOf(s, p))).toContain('geheim-tee'); // die eigene Sicherung nimmt alles mit
  });
  it('zwei Geräte ergänzen beide – nichts geht verloren', () => {
    const p0 = G.putGood(base(), { id: 'g1', name: 'Tee', kind: 'trinken', created: 1 });
    const a = G.putExp(p0, exp('g1', 'Am Mac eingetragen')); const b = G.putExp(p0, exp('g1', 'Am iPhone eingetragen dazu'));
    const marks = marksOf(toCells(p0, []));
    const c = fromCells(a, mergeCells(toCells(a, []), toCells(b, []), marks, 1, 2));
    expect(G.expsOf(c.profile, 'g1').map((e) => e.text).sort()).toEqual(['Am Mac eingetragen', 'Am iPhone eingetragen dazu']);
  });
  it('cleanGood: unbekannte Art wird „Etwas anderes“, leere Namen fallen weg', () => {
    expect(G.cleanGood({ items: [{ id: 'x', name: 'Musik', kind: 'quatsch', created: 1 }, { id: 'y', name: ' ', kind: 'essen', created: 1 }] })!.items).toEqual([{ id: 'x', name: 'Musik', kind: 'anders', created: 1 }]);
    expect(G.cleanGood({})).toBeUndefined();
  });
});

describe('A381 Hilfe', () => {
  it('Fenster und Themen stehen in der Hilfe', () => {
    for (const k of ["'Was mir guttut'", "'Etwas, das mir guttut'", "'Meine Erfahrung mit einem Mittel'", "id: 'gt-find'", "id: 'gt-exp'", "id: 'gt-med'", "id: 'mn-good'"]) expect(guide).toContain(k);
  });
});

describe('A381 Geteilte Kachel in den eigenen Pool (Enrico 15:09)', () => {
  it('Link aus der Zwischenablage: ganze Adresse oder nur der Teil ab „#“', () => {
    expect(codeFromText('https://schulzenrico.github.io/e-sources/es-zen/#kachel=jABC_12-x')).toBe('jABC_12-x');
    expect(codeFromText('  #kachel=zXYZ \n')).toBe('zXYZ');
    expect(codeFromText('https://example.com/')).toBeNull();
  });
  it('ohne Profil: Knopf „In meinen Kachelpool übernehmen“ kopiert den Link; im Menü „Geteilte Kachel einfügen“ zeigt erst die Vorschau', () => {
    // A382 (KT2, KT4): Knopf heißt jetzt „In ES-zen öffnen – Link kopieren“, Einfügen sitzt im Fenster „Geteilte Kachel“ (GetShare.tsx)
    expect(shareUi).toContain('S.TO_APP'); expect(shareUi).toContain('navigator.clipboard.writeText(link)');
    expect(help).toContain("props.go('getshare')"); expect(getShare).toContain('offerShare(sh)'); expect(getShare).toContain('navigator.clipboard.readText()');
    expect(guide).toContain("id: 'rc-app'"); expect(guide).toContain("id: 'mn-paste'");
  });
});
