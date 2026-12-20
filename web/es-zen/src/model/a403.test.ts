/** A403 (F-282): Profil löschen zählt auch die Tage im Bereich Medikamente */
import { describe, expect, it } from 'vitest';
import * as D from './data';
import type * as M from './meds';

const base = () => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); return D.activeProfile(s0)!; };
const once = (id: string, day: string, o: Partial<M.Once> = {}): M.Once => ({ id, day, time: '22:00', group: 'benzo', name: 'Zopiclon', created: 1000, ...o });

describe('A403 Profil löschen', () => {
  it('einmal Genommenes und Einnahmen nach Plan zählen als Tage, Gelöschtes nicht', () => {
    const p = { ...base(), meds: { once: [once('a', '2026-12-18'), once('b', '2026-12-19'), once('c', '2026-12-10', { gone: true })], takes: [{ id: 't', med: 'm', day: '2026-12-19', time: '08:00', created: 1 }, { id: 'u', med: 'm', day: '2026-12-01', time: '08:00', created: 1, gone: true as const }] } } as D.Profile;
    expect(D.dropText(p)).toBe('„Probe“ mit Einträgen an 2 Tagen löschen?');
  });
  it('ohne Einträge bleibt der kurze Satz', () => {
    expect(D.dropText(base())).toBe('„Probe“ löschen?');
  });
});

import ui from '../ui/MedOnce.tsx?raw';
import * as G from './guide';
describe('A403 Eigene Kachel bei Medikamenten (online geprüft)', () => {
  it('„Schon eingetragen“ zeigt alle Arten, Antippen setzt auch die Art', () => {
    expect(ui).toContain('M.MED_GROUPS.flatMap((g) => M.untiledOnce(p, g.id)');
    expect(ui).toContain('setGroup(x.group); setName(x.name)');
  });
  it('doppelt anlegen sagt es am Ort und leert die Felder nicht', () => {
    expect(ui).toContain('gibt es schon als Kachel');
    expect(ui).toContain("aria-disabled={!name.trim() || twin}");
  });
  it('auf der Kachel bricht die Stärke nicht um', () => {
    expect(ui).toContain("x.str.replace(/ /g, '\\u00a0')");
  });
  it('Hilfe nennt „Schon eingetragen“ auf der Seite Medikamente', () => {
    expect(JSON.stringify(G)).toContain('me-ownrecent');
  });
});

import * as R from './soll';
import * as E from './energy';
import soll from '../ui/Soll.tsx?raw';
import app from '../App.tsx?raw';
const grown = (o: Partial<D.Profile> = {}): D.Profile => ({ ...base(), base: { birthYear: 1981, height: 180, sex: 'm', activity: 'sitzend', weights: [{ day: '2026-12-01', kg: 80 }] }, ...o } as D.Profile);
const DAY = '2026-12-19';
describe('A403 Ringe zum Soll (Enrico 19.12. 19:50)', () => {
  it('Kohlenhydrate: mindestens die Hälfte des Energieziels des Tages, 4 kcal je g, mit Quelle', () => {
    const p = grown(); const e = R.sollOf(p, 'kcal', DAY)!; expect(e).toBeTruthy();
    const k = R.sollOf(p, 'kh', DAY)!;
    expect(k.v).toBe(Math.round(e.v * 0.5 / 4)); expect(k.max).toBe(false); expect(k.from).toBe('standard'); expect(k.source?.name).toMatch(/DGE/);
  });
  it('Kohlenhydrate: ohne Energieziel, unter 18 und in der Ausnahmesituation nichts', () => {
    expect(R.sollOf(base(), 'kh', DAY)).toBeNull();
    expect(R.sollOf(grown({ base: { birthYear: 2012, height: 160, sex: 'm', activity: 'sitzend', weights: [{ day: '2026-12-01', kg: 50 }] } }), 'kh', DAY)).toBeNull();
    const h = grown({ energy: { halt: DAY } } as Partial<D.Profile>); expect(E.inHalt(h, DAY)).toBe(true);
    expect(R.ringsOf({ foods: [] }, h, ['kh'], [DAY], DAY)).toEqual([]);
  });
  it('kein Platzhalter mehr für Mahlzeiten, ein eigenes Ziel bleibt', () => {
    expect(R.openOf(grown(), ['essen'])).toEqual([]);
    expect(R.sollOf(grown({ aims: { essen: 3 } } as Partial<D.Profile>), 'essen', DAY)?.from).toBe('eigen');
  });
  it('Ring zeigt die Quelle nicht mehr, nur ärztlich oder dein Ziel', () => {
    expect(soll).toContain("{r.soll.from !== 'standard' && <small>{r.from}</small>}");
    expect(app).toContain("essen: ['essen', 'eiweiss', 'kh', 'fett', 'ballast', 'salz']"); // A407: Fett dazu (Enrico 20.12.)
  });
});
describe('A403 Tagesablauf (Enrico 19.12. 19:54 „oben das letzte“)', () => {
  it('neueste oben, auf der Seite und im Fenster; die letzten sechs bleiben die letzten', () => {
    expect(app).toContain('(all ? rows : rows.slice(-DAY_SHORT)).slice().reverse().map((r) =>');
    expect(app).toContain('return <>{props.children}{props.after}</>;');
  });
});
