/** A395 (F-282): Werte derselben Minute zusammenfassen (Enrico 19.12. 13:51: 10 Herzfrequenzen einer Messung kamen sekundenweise) */
import { describe, expect, it } from 'vitest';
import * as G from './guide';
import { ROWS_MAX, minuteTaken, readShortcut, sameMinute, secIn } from './vitalLink';
import scan from '../ui/VitalScan.tsx?raw';
(globalThis as unknown as { process: { env: Record<string, string> } }).process.env.TZ = 'Europe/Berlin'; // Zeiten mit Zeitzone (Lauf bei GitHub ist UTC)

const T = '2026-12-19';
// wie vom Kurzbefehl: neueste zuerst, eine Messung der Uhr schreibt jede Sekunde einen Wert
const burst = Array.from({ length: 10 }, (_, i) => `Herzfrequenz; ${70 + i}; 2026-12-19T13:45:${String(50 - i * 3).padStart(2, '0')}+01:00`).join('\n');

describe('A395 gleiche Minute', () => {
  it('liest Sekunden, ohne sie zu speichern', () => {
    expect(secIn('2026-12-19T13:45:07+01:00')).toBe(7);
    expect(secIn('19.12.2026 13:45')).toBe(-1);
    expect(readShortcut('Herzfrequenz; 72; 2026-12-19T13:45:07+01:00', T)[0]).toMatchObject({ time: '13:45' });
  });
  it('10 Werte einer Minute: nur der letzte ist gewählt, 9 heißen „gleiche Minute“', () => {
    const f = readShortcut(burst, T);
    expect(f).toHaveLength(10);
    const main = f.filter((x) => !x.same);
    expect(main).toHaveLength(1);
    expect(main[0]).toMatchObject({ kind: 'puls', v: 70, time: '13:45' }); // 13:45:50 ist die letzte Sekunde
    expect(f[f.length - 1]).toBe(main[0]); // die gewählte steht in ihrer Minute zuletzt (bleibt bei ROWS_MAX)
  });
  it('kein Schnitt: alle Werte bleiben einzeln stehen', () => {
    const v = readShortcut(burst, T).map((x) => x.v).sort((a, b) => a - b);
    expect(v).toEqual([70, 71, 72, 73, 74, 75, 76, 77, 78, 79]);
  });
  it('ohne Sekunden gilt die erste Zeile (Health liefert die neueste zuerst)', () => {
    const f = readShortcut('Herzfrequenz; 80; 19.12.2026 09:00\nHerzfrequenz; 81; 19.12.2026 09:00', T);
    expect(f.find((x) => !x.same)?.v).toBe(80);
  });
  it('andere Minute, andere Art oder anderer Tag sind nie „gleiche Minute“', () => {
    const f = readShortcut(['Herzfrequenz; 80; 2026-12-19T09:00:10+01:00', 'Herzfrequenz; 81; 2026-12-19T09:01:10+01:00', 'Blutsauerstoff; 0,97; 2026-12-19T09:00:20+01:00', 'Herzfrequenz; 82; 2026-12-18T09:00:10+01:00', 'Ruheherzfrequenz; 60; 2026-12-19T09:00:30+01:00'].join('\n'), T);
    expect(f.filter((x) => x.same)).toHaveLength(0);
    expect(f).toHaveLength(5);
  });
  it('ohne Tag oder Uhrzeit wird nichts zusammengefasst', () => {
    const f = sameMinute([{ kind: 'puls', v: 70, line: 'a' }, { kind: 'puls', v: 71, line: 'b' }], () => ({ sec: -1, at: 0 }));
    expect(f.some((x) => x.same)).toBe(false);
  });
  it('Blutdruck aus zwei Hälften zählt als eine Messung je Minute', () => {
    const f = readShortcut(['Blutdruck systolisch; 128; 2026-12-19T08:00:05+01:00', 'Blutdruck diastolisch; 82; 2026-12-19T08:00:05+01:00', 'Blutdruck systolisch; 131; 2026-12-19T08:00:40+01:00', 'Blutdruck diastolisch; 84; 2026-12-19T08:00:40+01:00'].join('\n'), T);
    expect(f.filter((x) => x.kind === 'rr' && !x.same)).toEqual([expect.objectContaining({ v: 131, v2: 84 })]);
  });
  it('steht die Minute schon im Tag, ist auch ein neuer Wert „gleiche Minute“', () => {
    const vit = [{ kind: 'puls', day: T, time: '13:45', v: 70 }];
    expect(minuteTaken(vit, { kind: 'puls', v: 75, day: T, time: '13:45', line: '' })).toBe(true);
    expect(minuteTaken(vit, { kind: 'puls', v: 75, day: T, time: '13:46', line: '' })).toBe(false);
    expect(minuteTaken(vit, { kind: 'spo2', v: 97, day: T, time: '13:45', line: '' })).toBe(false);
    expect(minuteTaken([{ kind: 'gewicht', day: T, time: '07:00' }], { kind: 'gewicht', v: 80, day: T, time: '07:00', line: '' })).toBe(false);
  });
  it('bei mehr als ROWS_MAX bleibt die gewählte Messung der neuesten Minute', () => {
    const many = Array.from({ length: ROWS_MAX + 5 }, (_, i) => `Herzfrequenz; ${60 + (i % 30)}; 2026-12-19T12:${String(Math.floor(i / 2)).padStart(2, '0')}:${String(i % 2 ? 10 : 40)}+01:00`).join('\n');
    const f = readShortcut(many, T);
    expect(f.length).toBeLessThanOrEqual(ROWS_MAX);
    expect(f[f.length - 1]!.same).toBeUndefined();
  });
  it('Fenster: „gleiche Minute“ nicht vorgewählt und in der Meldung gezählt', () => {
    expect(scan).toMatch(/on: !known && !same/);
    expect(scan).toContain('gleiche Minute');
    expect(scan).toContain('aus derselben Minute');
  });
  it('Hilfe erklärt „gleiche Minute“, ohne Gedankenstrich', () => {
    const t = G.TOPICS.find((x) => x.id === 'ko-scan-list')!;
    expect(t.what).toContain('„gleiche Minute“');
    expect(t.what).not.toContain('–');
  });
});

import train from '../ui/Train.tsx?raw';
describe('A395 Plan übernehmen (Enrico 15:27)', () => {
  it('Tage in der Vorschau änderbar, nie Zukunft, nie doppelt', () => {
    expect(train).toContain('className="ttable__day"');
    expect(train).toMatch(/badDay = .*d > props\.today.*indexOf\(d\) !== k/);
  });
  it('„erledigt“ als Knopf Gemacht / Nicht gemacht (Enrico 15:30)', () => {
    expect(train).toContain('take__ok'); expect(train).toContain("'✓ Gemacht' : 'Nicht gemacht'");
  });
});

import app from '../App.tsx?raw';
import menu from '../ui/ProfileSheets.tsx?raw';
import aims from '../ui/Aims.tsx?raw';
import * as TR from './training';
describe('A395 Training direkt (Enrico 16:02)', () => {
  it('aktueller Plan = Plan des letzten Trainings, sonst der letzte mit Übungen', () => {
    const ex = (id: string) => ({ id, name: id, count: 'wdh' as const });
    const a = { id: 'a', name: 'A', ex: [ex('x')] }, b = { id: 'b', name: 'B', ex: [ex('y')] };
    const p = { train: { plans: [a, b], sessions: [{ id: 's', plan: 'a', planName: 'A', day: '2026-12-06', vals: {}, created: 1 }] } } as unknown as Parameters<typeof TR.currentPlan>[0];
    expect(TR.currentPlan(p)?.id).toBe('a');
    expect(TR.currentPlan({ train: { plans: [a, b], sessions: [] } } as unknown as Parameters<typeof TR.currentPlan>[0])?.id).toBe('b');
  });
  it('Knopf oben unter Bewegung, Kurve unter der Übung', () => {
    expect(app).toMatch(/cat === 'bewegung' && <TrainNow[^\n]*\n\s*<div className="tiles"/);
    expect(train).toContain('ttable__curve'); expect(train).not.toMatch(/\{row && <ExCurve/);
    expect(G.TOPICS.find((x) => x.id === 'ein-now')).toBeTruthy();
  });
});

describe('A395 Tabelle und Rad (Enrico 16:06)', () => {
  it('Tage bleiben stehen (hohe Hülle), Rad startet beim letzten Wert ohne zu zählen', () => {
    expect(train).toContain('ttable__wrap--tall'); expect(train).toContain('ttable--plan');
    // A413: gleiche Regel über shownV (letzter Wert, nie gezählt ohne Drehen oder „Wert speichern“)
    expect(train).toMatch(/value=\{x\?\.v\[k\] \?\? shownV\(d, k\)\}/);
    expect(train).toMatch(/const shownV = \(d: T\.Done \| undefined, k: number\): number => \(d && d\.count !== 'ok' \? d\.v\[k\]/);
    expect(train).toContain("is-pending"); expect(train).toContain('„Wert speichern“ nimmt sie so, Drehen ändert sie');
  });
});

describe('A395 Training oben (Enrico 16:08)', () => {
  it('Seiten-Rad rechts mit Training nach Eintragen, Zeitraum-Rad links (A395 16:39)', () => {
    // A413 (Enrico 20.12. 12:11): Workbooks ans Ende nach Überblick; PAGES folgt MAINS
    expect(app).toMatch(/MAINS[^=]*= \[\{ id: 'tag', name: 'Eintragen'[^\]]*\{ id: 'train', name: 'Training'[^\]]*\{ id: 'over', name: 'Überblick'[^\]]*\{ id: 'books', name: 'Workbooks'/);
    expect(app).toContain('const PAGES: { id: Main; name: string }[] = MAINS.map(');
    // A400 (Enrico 19.12. 18:32): „Training“ ist eine eigene Seite, kein Fenster mehr – Entscheidung A395 16:52 aufgehoben
    expect(app).toContain('<ModeDial bare label="Seite" options={PAGES} value={main} onChange={goMain} />');
    expect(app).toContain('className="mains__span"'); expect(app).toContain('className="mains__pages"');
  });
  it('Synchronisieren und Health im Menü, nicht mehr oben (16:39); Alkohol nicht auf „Eintragen“ (16:40)', () => {
    expect(menu).toContain("<SyncBar pid={profile.id} onSetup={() => props.go('sync')} />"); expect(menu).toContain("<HealthBar onOpen={() => props.go('health')} />");
    expect(app).not.toContain('<SyncBar'); expect(app).not.toContain('<HealthBar');
    expect(aims).toContain("filter((x) => !props.small || x.aim.id !== 'frei')");
  });
});

describe('A395 leerer Plan (Enrico 16:22)', () => {
  it('nur Pläne ohne Übungen und ohne Training gelten als leer', () => {
    const a = { id: 'a', name: 'Neuer Plan', ex: [], created: 1 }, b = { id: 'b', name: 'Startplan', ex: [{ id: 'x', name: 'x', count: 'wdh' }], created: 1 }, c = { id: 'c', name: 'Alt', ex: [], created: 1 };
    const p = { train: { plans: [a, b, c], sessions: [{ id: 's', plan: 'c', planName: 'Alt', day: '2026-12-06', done: [], created: 1 }] } } as unknown as Parameters<typeof TR.emptyPlans>[0];
    expect(TR.emptyPlans(p).map((x) => x.id)).toEqual(['a']);
    expect(train).toContain('T.emptyPlans(p)');
  });
});

import * as ST from './stats';
import * as D from './data';
describe('A395 Training im Überblick (Enrico 16:52)', () => {
  const mk = () => { const s0 = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 1 }, accent: '#64a970' }, []); return D.editProfile(s0, s0.active!, (p) => ({ ...p, train: { plans: [{ id: 'a', name: 'Startplan', ex: [{ id: 'x', name: 'Liegestütz', count: 'wdh' }], created: 1 }], sessions: [{ id: 's', plan: 'a', planName: 'Startplan', day: '2026-12-06', done: [{ ex: 'x', name: 'Liegestütz', count: 'wdh', v: [10] }], created: 1 }] } } as D.Profile)); };
  const week = Array.from({ length: 7 }, (_, i) => D.addDays('2026-12-19', i - 6));
  it('ohne Training im Zeitraum: Karte mit dem letzten Training, nur im Überblick', () => {
    const s = mk(); const p = s.profiles[0]!;
    const x = ST.sections(s, p, week, (c) => c === 'training').find((y) => y.id === 'training')!;
    expect(x.recent).toBe(true); expect(x.plans).toEqual(['a']); expect(x.facts[0]).toContain('Zuletzt am 6.12.');
    expect(ST.sections(s, p, week, (c) => c === 'training', true).find((y) => y.id === 'training')?.recent).toBeUndefined();
  });
});
