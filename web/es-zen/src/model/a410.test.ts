/** A410 (F-282): Selbstprüfung A409 und Rot auf der ganzen Kachel */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import * as M from './meds';
import { readMedLabel } from './medLabel';
import * as H from './habits';
import * as R from './habitRate';
import { RISKY } from './good';
import med from '../ui/MedOnce.tsx?raw';
import menu from '../ui/TileMenu.tsx?raw';
import form from '../ui/FoodForm.tsx?raw';
import list from '../ui/TileSheet.tsx?raw';
import habits from '../ui/Habits.tsx?raw';
import apply from '../ui/Apply.tsx?raw';
import train from '../ui/Train.tsx?raw';

void D;
describe('A410 Rot auf der ganzen Kachel (Enrico 20.12. 08:05 „die Schlafmittel sind mir weiterhin nicht rot genug“)', () => {
  it('abhängig machende Arten bekommen tile--red, die übrigen nicht', () => {
    expect(med).toMatch(/RED_GROUPS\.includes\(x\.group[^)]*\) \? ' tile--red'/);
    expect([...M.RED_GROUPS].sort()).toEqual(['benzo', 'gaba', 'kombi', 'opi', 'stim']);
  });
});

describe('A410 K4 online geprüft: Meldung blieb aus, Knopf war sofort rot', () => {
  it('die Vorlage wird beim Öffnen festgehalten (nach dem Austausch zeigt die Kachel aufs eigene Produkt)', () => {
    expect(menu).toMatch(/const \[seed\] = useState\(\(\) => D\.poolSeed\(zen, live\)\)/);
    expect(menu).not.toMatch(/useMemo\(\(\) => D\.poolSeed/);
    expect(menu).toMatch(/seed && !made &&/);
  });
  it('aus einer Vorlage erst rot, wenn etwas anders ist als beim Öffnen', () => {
    expect(form).toMatch(/f \? !D\.sameFood\(now, f\) : !D\.sameFood\(now, opened\.current!\)/);
  });
  it('der Hinweis nennt, was sichtbar dasteht', () => {
    expect(menu).not.toMatch(/Unter „Kachel ändern“ merkst du/);
  });
});

describe('A410 Liste: Kachel über die Kennung (Pool-„Brot“ entfernte das eigene „Brot“)', () => {
  it('mine vergleicht ref, Name nur ohne Kennung; gleichnamige Zeile tut nichts', () => {
    expect(list).toMatch(/t\.ref \? t\.ref === r\.key : D\.sameTile/);
    expect(list).toMatch(/if \(clash\) return;/);
    expect(list).toMatch(/Name schon als Kachel/);
  });
});

describe('A410 Gewohnheiten: „Name der Kachel“ über dem Knopf', () => {
  it('lead steht vor dem Knopf, Habits nutzt lead', () => {
    expect(apply.indexOf('{props.lead}')).toBeLessThan(apply.indexOf('tileapply__go'));
    expect(habits).toMatch(/lead=\{<><label className="field">Name der Kachel/);
  });
});

describe('A410 Plan ändern: nach „Plan geändert ✓“ ist nichts mehr offen', () => {
  it('Entwurf wird auf den gespeicherten Plan gesetzt', () => {
    expect(train).toMatch(/const saved = T\.planOf\(current\(\)[^;]*; if \(saved\) setDraft\(saved\); return renamed && n \? /); // A413: Meldung nennt umbenannte Trainings
  });
});

describe('A410 Pflanzliches Arzneimittel (Enrico 20.12. 08:17)', () => {
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const dist = (a: string, b: string) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0]! - y[0]!, x[1]! - y[1]!, x[2]! - y[2]!); };
  it('eigene Art, ohne Rot, wie Nahrungsergänzung nicht in der Mischwarnung', () => {
    expect(M.MED_GROUPS.some((g) => g.id === 'pflanz' && g.name === 'Pflanzliches Arzneimittel')).toBe(true);
    expect(M.NOT_MIXED).toContain('pflanz');
    expect(M.RED_GROUPS).not.toContain('pflanz');
  });
  it('Farbe deutlich anders als alle übrigen Arten', () => {
    const c = M.GROUP_COLORS.pflanz;
    for (const g of M.MED_GROUPS) if (g.id !== 'pflanz') expect(dist(c, M.GROUP_COLORS[g.id])).toBeGreaterThan(60);
  });
});

describe('A410 Packung: „pflanzliches Arzneimittel“ wird erkannt', () => {
  it('traditionelles pflanzliches Arzneimittel → pflanz', () => {
    expect(readMedLabel('Baldrian-Dragees 450 mg\nTraditionelles pflanzliches Arzneimittel zur Anwendung bei').kind).toBe('pflanz');
  });
});

describe('A410 weitere Arten (Enrico 20.12. 08:21 „mach sie mit rein … Asthma und Flüssigen Sachen wie Hustensaft“)', () => {
  const NEW = ['gaba', 'stim', 'antih', 'psych', 'husten', 'asthma', 'auge', 'haut', 'abf', 'hormon'] as const;
  it('jede neue Art steht im Bereich Medikamente, nie unter Gewohnheiten', () => {
    for (const g of NEW) { expect(M.MED_GROUPS.some((x) => x.id === g)).toBe(true); expect(H.groupOf(g).med).toBe(true); expect(M.MOVE_GROUPS).toContain(g); }
  });
  it('Pregabalin/Gabapentin und Stimulanzien sind rot und stehen in „Was mir guttut“ zuletzt', () => {
    expect([...M.RED_GROUPS].sort()).toEqual([...RISKY].sort());
  });
  it('Hustensaft mit Codein gehört zu Opioide – das steht am Feld', () => {
    expect(H.groupOf('husten').hint).toMatch(/Codein.*„Opioide“/);
  });
  it('dämpfende Arten warnen beim Mischen mit Alkohol', () => {
    for (const g of ['gaba', 'antih', 'psych'] as const) expect(R.mixOf([{ id: 'a', day: '2026-12-20', time: '08:00', group: 'alk', name: 'Bier' }], '2026-12-20', { group: g })).not.toBeNull();
    expect(R.mixOf([{ id: 'a', day: '2026-12-20', time: '08:00', group: 'alk', name: 'Bier' }], '2026-12-20', { group: 'asthma' })).toBeNull();
  });
  it('neue Farben je mindestens ΔE 28 (CIELAB, wie das Auge) von jeder anderen (Enrico 08:25 „nicht zu sehr gleichen“)', () => {
    const lab = (h: string) => {
      const lin = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
      const X = (0.4124 * lin[0] + 0.3576 * lin[1] + 0.1805 * lin[2]) / 0.95047, Y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2], Z = (0.0193 * lin[0] + 0.1192 * lin[1] + 0.9505 * lin[2]) / 1.08883;
      const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
      return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))] as const;
    };
    const dE = (a: string, b: string) => { const x = lab(a), y = lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
    for (const g of NEW) for (const o of M.MED_GROUPS) if (o.id !== g) expect(dE(M.GROUP_COLORS[g], M.GROUP_COLORS[o.id])).toBeGreaterThan(28);
  });
});

import * as I from './medInfo';
import * as G from './good';
describe('A410 Doc A409b W1–W4: Indikation, Wirkung, „Hilft auch bei“ mit Verlauf', () => {
  it('Komma trennt, jede Angabe einmal', () => {
    expect(I.splitList('Schlaf, Unruhe; schlaf\nAngst ')).toEqual(['Schlaf', 'Unruhe', 'Angst']);
  });
  it('Weggelassenes bekommt „bis“, Gebliebenes behält „seit“, am selben Tag Angelegtes fällt ganz weg', () => {
    let l = I.setList([], ['Schlaf', 'Unruhe'], '2026-12-18', 'packung');
    l = I.setList(l, ['Schlaf', 'Tippfehlr'], '2026-12-20');
    l = I.setList(l, ['Schlaf', 'Angst'], '2026-12-20');
    expect(l).toEqual([{ text: 'Schlaf', from: '2026-12-18', src: 'packung' }, { text: 'Unruhe', from: '2026-12-18', src: 'packung', to: '2026-12-20' }, { text: 'Angst', from: '2026-12-20' }]);
    expect(I.nowText(l)).toBe('Schlaf, Angst');
  });
  it('ohne Verlauf aus „Wofür“ und „Hilft mir bei“ gelesen; gespeichert führt `fuer`/`tags` mit', () => {
    const x: I.InfoHas = { fuer: { text: 'Schlafstörungen, Unruhe', src: 'beipack' }, tags: ['angespannt'] };
    const l = I.listsOf(x); expect(l.ind.map((i) => i.text)).toEqual(['Schlafstörungen', 'Unruhe']); expect(l.also[0]!.text).toBe('angespannt');
    const y = I.withLists(x, { ...l, eff: I.setList([], ['beruhigend'], '2026-12-20') });
    expect(y.fuer).toEqual({ text: 'Schlafstörungen, Unruhe', src: 'beipack' }); expect(y.tags).toEqual(['angespannt']); expect(y.lists?.eff?.[0]?.text).toBe('beruhigend');
  });
  it('„Wofür“ im Stift oder Plan ändert die Liste mit Verlauf (syncInfo)', () => {
    const x = I.withLists<I.InfoHas>({}, { ind: I.setList([], ['Schlaf'], '2026-12-18'), eff: [], also: [] });
    const y = I.syncInfo<I.InfoHas>({ ...x, fuer: { text: 'Unruhe', src: 'praxis' } }, '2026-12-20');
    expect(y.lists?.ind).toEqual([{ text: 'Schlaf', from: '2026-12-18', to: '2026-12-20' }, { text: 'Unruhe', from: '2026-12-20', src: 'praxis' }]);
  });
  it('Bereinigen lässt nur gültige Angaben durch, Quelle nur bei der Indikation', () => {
    expect(I.cleanLists({ ind: [{ text: ' A ', from: '2026-12-20', src: 'packung' }, { text: '' }], eff: [{ text: 'B', from: 'x', src: 'packung' }] }))
      .toEqual({ ind: [{ text: 'A', from: '2026-12-20', src: 'packung' }], eff: [{ text: 'B', from: '' }] });
  });
  it('eigene Kachel: Listen speichern, Erfahrung landet bei den Medikamenten, „Was mir guttut“ findet sie', () => {
    const p0 = { meds: { ok: { at: 1, v: M.MED_CONSENT }, tiles: [{ id: 't1', group: 'pflanz' as const, name: 'Lasea', created: 2 } as M.OnceTile] } };
    const p1 = M.setInfoLists(p0, 't1', { ind: [], eff: [], also: I.setList([], ['angespannt'], '2026-12-20') });
    expect(p1.meds.tiles![0]!.tags).toEqual(['angespannt']);
    const hits = G.allHits(p1 as never); expect(hits.some((h) => h.kind === 'med' && h.med.name === 'Lasea')).toBe(true);
  });
});

import about from '../ui/MedAbout.tsx?raw';
import once from '../ui/MedOnce.tsx?raw';
describe('A410 Doc A409b W5/W6: „Über dieses Mittel“ im geöffneten Fenster', () => {
  it('steht im Fenster „Etwas genommen“, nicht auf der Kachel; gespeichert nur über den Baustein', () => {
    expect(once).toContain('<MedAbout profile={p} id={forTile ? seed!.kachel! : seed!.plan!}');
    expect(about).toContain('<ApplyChanges'); expect(about).toContain('Als Indikation übernehmen'); expect(about).toContain('Frühere Notizen');
  });
  it('Schutzregel A362/A380: keine Menge, keine Uhrzeit des Plans, kein „nimm“; Quelle und Hinweis an der Indikation', () => {
    expect(about).not.toMatch(/\.dose|\.times|\bnimm\b/); expect(about).toContain('ASK_THERE'); expect(about).toContain('Woher steht das?');
  });
});
