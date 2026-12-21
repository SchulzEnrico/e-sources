/** A413 (F-282, Enrico 20.12. 12:11): Training – sortieren am Griff, Gewicht und Hilfsmittel, Beschreibung hinter „i“, „Wert speichern“; Workbooks am Ende */
import { describe, expect, it } from 'vitest';
import * as T from './training';
import train from '../ui/Train.tsx?raw';
import app from '../App.tsx?raw';
import dragSort from '../ui/DragSort.tsx?raw';

const plan = (): T.Plan => ({ id: 'p', name: 'Plan', created: 1, ex: [
  { id: 'a', name: 'Kniebeuge', count: 'wdh', group: 'Beine', band: 'rotes Band' },
  { id: 'b', name: 'Ausfallschritt', count: 'wdh', group: 'Beine' },
  { id: 'c', name: 'Liegestütz', count: 'wdh', how: 'Rücken gerade' },
  { id: 'd', name: 'Alt', count: 'wdh', off: true },
] });
const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
const prof = (sessions: T.Session[] = []) => ({ train: { plans: [plan()], sessions } });
const sess = (id: string, d: string, done: T.Done[]): T.Session => ({ id, day: d, plan: 'p', planName: 'Plan', done, created: 1 });

describe('A413 Hilfsmittel nie zweimal tippen', () => {
  it('erst die dieser Übung, neueste zuerst, dann andere, dann aus dem Plan – jedes einmal', () => {
    const p = prof([
      sess('s1', day(1), [{ ex: 'a', name: 'Kniebeuge', count: 'wdh', v: [10], band: 'grünes Band' }, { ex: 'c', name: 'Liegestütz', count: 'wdh', v: [5], band: 'Matte' }]),
      sess('s2', day(2), [{ ex: 'a', name: 'Kniebeuge', count: 'wdh', v: [12], band: 'blaues Band' }]),
    ]);
    expect(T.bandsOf(p, 'a')).toEqual(['blaues Band', 'grünes Band', 'Matte', 'rotes Band']);
    expect(T.bandsOf(p, 'c')[0]).toBe('Matte');
  });
  it('Groß- und Kleinschreibung zählt nicht doppelt', () => {
    const p = prof([sess('s1', day(1), [{ ex: 'a', name: 'Kniebeuge', count: 'wdh', v: [10], band: 'Rotes  band' }])]);
    expect(T.bandsOf(p, 'a')).toEqual(['Rotes  band']);
  });
  it('Gewicht und Band landen in der Abschrift; leeres Band heißt ohne', () => {
    const e = plan().ex[0]!;
    expect(T.doneOf(e, [10], 20, 'grünes Band')).toMatchObject({ kg: 20, band: 'grünes Band' });
    expect(T.doneOf(e, [10], undefined, '')?.band).toBeUndefined();
    expect(T.doneOf(e, [10])?.band).toBe('rotes Band');
  });
});

describe('A413 Reihenfolge aus dem Training', () => {
  it('orderKey erkennt Umsortieren, takeOrder ändert nur Stelle und Gruppe', () => {
    const st = plan(); const local = T.moveEx(st, 'c', 0);
    expect(T.orderKey(local)).not.toBe(T.orderKey(st));
    const stored = { ...st, ex: st.ex.map((e) => (e.id === 'c' ? { ...e, how: 'neu' } : e)) };
    const out = T.takeOrder(stored, local);
    expect(T.shownEx(out).map((e) => e.id)).toEqual(T.shownEx(local).map((e) => e.id));
    expect(out.ex.find((e) => e.id === 'c')?.how).toBe('neu');
    expect(out.ex.find((e) => e.id === 'd')?.off).toBe(true);
    expect(T.orderKey(out)).toBe(T.orderKey(local));
  });
  it('über eine Gruppengrenze gezogen wechselt die Gruppe – auch im Plan', () => {
    const st = plan(); const local = T.moveEx(st, 'c', 1);
    const out = T.takeOrder(st, local);
    expect(out.ex.find((e) => e.id === 'c')?.group).toBe('Beine');
  });
  it('neue Übungen im gespeicherten Plan gehen nicht verloren', () => {
    const st = plan(); const local = T.moveEx(st, 'b', 0);
    const later = { ...st, ex: [...st.ex, { id: 'e', name: 'Plank', count: 'sek' as const }] };
    expect(T.takeOrder(later, local).ex.map((e) => e.id)).toContain('e');
  });
});

describe('A413 Übungsbeschreibung', () => {
  it('länger als früher (2000 Zeichen) und Links werden erkannt', () => {
    const long = 'x'.repeat(1500);
    const c = T.cleanTrain({ plans: [{ ...plan(), ex: [{ id: 'a', name: 'A', count: 'wdh', how: long }] }] });
    expect(c?.plans?.[0]?.ex[0]?.how).toHaveLength(1500);
    const parts = T.howParts('Video: https://example.com/a?b=1. Danach langsam.');
    expect(parts.filter((x) => x.url).map((x) => x.text)).toEqual(['https://example.com/a?b=1']);
    expect(parts.map((x) => x.text).join('')).toBe('Video: https://example.com/a?b=1. Danach langsam.');
  });
  it('kein Link aus javascript: oder ohne http', () => {
    expect(T.howParts('javascript:alert(1) www.x.de').some((x) => x.url)).toBe(false);
  });
});

describe('A413 Oberfläche', () => {
  it('Training: „Wert speichern“ neben den Rädern, Gewicht-Rad immer, Hilfsmittel-Feld, „i“, Griff', () => {
    expect(train).toMatch(/today__take[^]*Wert speichern/);
    expect(train).toMatch(/<Wheel guard label="Gewicht kg"/);
    expect(train).not.toMatch(/\{e\.kg && <Wheel/);
    expect(train).toMatch(/Band oder Hilfsmittel<input value=\{band\}/);
    expect(train).toMatch(/<InfoButton[^]*<ExInfo/);
    expect(train).toMatch(/<ol className="today" data-sortlist>/);
    expect(train).toMatch(/<ol className="exs" data-fb="Übungen im Plan" data-sortlist>/);
  });
  it('kein HTML-Ziehen mehr (ging auf dem iPhone nicht), Griff per Tastatur', () => {
    expect(train).not.toMatch(/draggable/);
    expect(dragSort).toMatch(/ArrowUp/);
    expect(dragSort).toMatch(/touch-action|pointermove/);
  });
  it('Reihenfolge in den Plan nur über „Änderungen übernehmen“', () => {
    expect(train).toMatch(/<ApplyChanges label="Reihenfolge der Übungen"/);
    expect(train).toMatch(/T\.takeOrder\(pl, local\)/);
  });
  it('Workbooks am Ende nach Überblick, Zeitraum-Rad auch dort', () => {
    const i = app.indexOf("const MAINS");
    const l = app.slice(i, app.indexOf('];', i));
    expect(l.indexOf("'over'")).toBeLessThan(l.indexOf("'books'"));
    expect(app).not.toMatch(/main !== 'books' && <div className="mains__span">/);
    expect(app).toMatch(/const span: SpanId = ONDAY\(main\)/);
  });
});

import search from '../ui/Search.tsx?raw';
describe('A413 Esc im Suchfeld (beim Prüfen gefunden)', () => {
  it('schließt das Fenster selbst, weil preventDefault das Schließen des Dialogs verhindert', () => {
    expect(search).toMatch(/if \(e\.key === 'Escape'\) \{ e\.preventDefault\(\); props\.onClose\(\); \}/);
  });
});

import good from '../ui/Good.tsx?raw';
describe('A413 Treffer aus der Suche liegt oben (beim Prüfen gefunden)', () => {
  it('der Eintrag öffnet erst nach dem Fenster „Was mir guttut“', () => {
    expect(good).toContain('const [open, setOpen] = useState<Open>(null);');
    expect(good).toMatch(/useEffect\(\(\) => \{ if \(props\.start\) setOpen\(props\.start\); \}, \[\]\)/);
  });
});

import guideUi from '../ui/Guide.tsx?raw';
describe('A413 Hilfe-Suche liest „7 Treffer“ vor (beim Prüfen gefunden)', () => {
  it('kein „$Treffer“', () => { expect(guideUi).not.toContain('$Treffer'); expect(guideUi).toContain('`${hits.length} Treffer`'); });
});

describe('A413 Plan umbenennen (Enrico 12:31)', () => {
  it('neuer Name auch in allen Trainings dieses Plans, Werte bleiben', () => {
    const p = { train: { plans: [plan(), { id: 'q', name: 'Anderer', created: 1, ex: [] }], sessions: [
      sess('s1', day(1), [{ ex: 'a', name: 'Kniebeuge', count: 'wdh', v: [10] }]),
      { ...sess('s2', day(2), [{ ex: 'a', name: 'Kniebeuge', count: 'wdh', v: [12] }]), plan: 'q', planName: 'Anderer' },
    ] } };
    const out = T.putPlanNamed(p, { ...plan(), name: 'Beine Montag' });
    expect(T.sessionsOf(out, 'p').map((s) => s.planName)).toEqual(['Beine Montag']);
    expect(T.sessionsOf(out, 'p')[0]!.done[0]!.v).toEqual([10]);
    expect(T.sessionsOf(out, 'q')[0]!.planName).toBe('Anderer');
    expect(T.planOf(out, 'p')?.name).toBe('Beine Montag');
  });
  it('Plan ändern nutzt es', () => { expect(train).toContain('T.putPlanNamed(y, plan)'); });
});

describe('A413 Nur Gespeichertes zählt (Enrico 12:34)', () => {
  it('Fertig nimmt nur `saved`, Drehen allein zählt nicht, „Nicht gemacht“ nimmt heraus', () => {
    expect(train).toContain('const items = ex.flatMap((e) => { const x = saved[e.id];');
    expect(train).toMatch(/Gedreht, aber nicht gespeichert/);
    expect(train).toMatch(/onClick=\{\(\) => skipIt\(e\.id\)\}>Nicht gemacht</); // A416: „Nicht gemacht“ klappt zu (skipIt), nimmt den Wert weiter heraus
  });
  it('Tag in der Tabelle öffnet das Training zum Ändern', () => {
    expect(train).toMatch(/aria-label=\{`Training am \$\{T\.dayLabel\(s\.day\)\} ändern`\}/);
    expect(train).toContain('<PlanGrid profile={p} plan={shown.id} onSession={props.onSession} />');
  });
});
