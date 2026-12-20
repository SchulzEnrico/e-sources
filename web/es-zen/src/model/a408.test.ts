/** A408 (F-282): Selbstprüfung A407 – Fenster bleibt offen, wenn die Ringe verschwinden; Umzug nur von Kacheln richtig benannt */
import { describe, expect, it } from 'vitest';
import soll from '../ui/Soll.tsx?raw';
import aims from '../ui/Aims.tsx?raw';
import energy from '../ui/Energy.tsx?raw';
import med from '../ui/MedOnce.tsx?raw';
import { movedDone, movedText } from '../ui/MedOnce';

describe('A408 „Ich esse gerade sehr wenig“ schließt das Fenster nicht', () => {
  it('ohne Ringe bleibt ein offenes Fenster stehen (Ringe auf den Karten, kleine Tagesringe, Kasten auf „Eintragen“)', () => {
    expect(soll).toContain('if (!l.length && !free.length) return open ? <OpenSoll');
    expect(soll).toContain('if (!rings.length && !free.length) return open ? <OpenSoll');
    expect(soll).not.toMatch(/if \(!l\.length && !free\.length\) return null;/);
    expect(aims).toContain('return props.small ? (energy ? <EnergySheet');
  });
  it('der Fokus geht auf den festen Hinweis, nicht ins Leere', () => {
    expect(energy).toMatch(/className="energy__halt" role="status" tabIndex=\{-1\} ref=\{box\}/);
    expect(energy).toContain('if (grab || !a || a === document.body)'); // A409: nach dem Ankreuzen immer (Chrome setzte ihn sonst aufs X)
  });
});

describe('A408 Umzug aus „Gewohnheiten“, wenn nur Kacheln umziehen', () => {
  it('zählt Einträge und Kacheln getrennt, ohne „0 Einträge“', () => {
    expect(movedText(0, 1)).toBe('1 Kachel');
    expect(movedText(2, 1)).toBe('2 Einträge und 1 Kachel');
    expect(movedText(1, 0)).toBe('1 Eintrag');
    expect(movedDone(0, 1)).toBe('1 Kachel steht');
    expect(movedDone(0, 2)).toBe('2 Kacheln stehen');
    expect(movedDone(1, 1)).toBe('1 Eintrag und 1 Kachel stehen');
  });
  it('Überschrift beginnt groß, auch mit nur einer Kachel', () => {
    expect(med).toContain("const what = w.charAt(0).toUpperCase() + w.slice(1);");
  });
});

import * as D from './data';
import * as M from './meds';
import * as H from './habits';
const prof = () => M.agreeMeds(H.agree(D.activeProfile(D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []))!));
const plan = (o: Partial<M.Med> = {}): M.Med => ({ id: 'm1', name: 'Ramipril', group: 'med', strength: '5 mg', dose: '1 Tablette', times: ['08:00'], from: '2026-12-01', created: 10, ...o } as M.Med);

describe('A408 „Änderungen übernehmen“ (Enrico 20.12. 07:15)', () => {
  it('Plan-Mittel: Name und Art sind eine Korrektur, gleiches „Seit“, kein neuer Stand', () => {
    const p = M.putMed(prof(), plan());
    const q = M.editPlanMed(p, 'm1', { group: 'erg', name: 'Ramipril HEXAL', str: '5 mg', dose: '1 Tablette' }, '2026-12-20');
    const m = M.medOf(q, 'm1')!; expect([m.name, m.group, m.from, m.was]).toEqual(['Ramipril HEXAL', 'erg', '2026-12-01', undefined]);
  });
  it('Plan-Mittel: andere Stärke gilt ab heute, der alte Stand bleibt im Verlauf', () => {
    const p = M.putMed(prof(), plan());
    const m = M.medOf(M.editPlanMed(p, 'm1', { group: 'med', name: 'Ramipril', str: '10 mg', dose: '1 Tablette' }, '2026-12-20'), 'm1')!;
    expect([m.strength, m.from]).toEqual(['10 mg', '2026-12-20']); expect(m.was?.[0]).toMatchObject({ strength: '5 mg', until: '2026-12-19' });
  });
  it('Plan-Mittel: ohne Änderung oder ohne Namen dasselbe Objekt', () => {
    const p = M.putMed(prof(), plan());
    expect(M.editPlanMed(p, 'm1', { group: 'med', name: 'Ramipril', str: '5 mg', dose: '1 Tablette' }, '2026-12-20')).toBe(p);
    expect(M.editPlanMed(p, 'm1', { group: 'med', name: ' ', str: '5 mg' }, '2026-12-20')).toBe(p);
    expect(M.editPlanMed(p, 'fehlt', { group: 'med', name: 'X' }, '2026-12-20')).toBe(p);
  });
  it('eigene Kachel: Menge und „ärztlich verordnet“ gehören mit dazu und bleiben nach dem Bereinigen', () => {
    let q = M.addOnceTile(prof(), { id: 't', group: 'schmerz', name: 'Ibuprofen', str: '400 mg', created: 1 });
    q = M.editOnceTile(q, 't', { group: 'schmerz', name: 'Ibuprofen', str: '400 mg', dose: '1 Tablette', rx: true }) as D.Profile;
    expect(M.tilesOfMeds(q)[0]).toMatchObject({ dose: '1 Tablette', rx: true });
    const c = M.cleanMeds(JSON.parse(JSON.stringify(q.meds)));
    expect(c?.tiles?.[0]).toMatchObject({ dose: '1 Tablette', rx: true });
  });
  it('Oberfläche: ein Knopf „Änderungen übernehmen“, rot umrandet bei Änderungen, Art einklappbar', () => {
    expect(med).toContain('Änderungen übernehmen'); expect(med).toContain("differs ? ' is-changed' : ''");
    expect(med).not.toContain('Art im Plan übernehmen'); expect(med).not.toContain("'Für die Kachel übernehmen'");
    expect(med).toContain('<details className="artpick" open={artOpen}'); expect(med).toContain('useState(!s0.group)');
    expect(med).toContain('M.editPlanMed(y, seed!.plan!, now, props.today)');
  });
});
