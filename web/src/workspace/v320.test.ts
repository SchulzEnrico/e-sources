import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import * as No from './notes';
import * as Sh from './sheets';
import * as Pa from './pads';
import * as W from './workspace';
import * as Db from './dayBoards';
import * as Mb from './mailbox';
import * as Pl from './pruefliste';
import { setDeskScope } from './deskProject';
import { addProject } from './projects';
import { APP_VERSION } from './feedback';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fs: any = await import(/* @vite-ignore */ fsName);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

const setup = (n: number): Workspace => {
  let ws: Workspace = W.defaultWorkspace();
  ws = No.createView(ws, 'todo', 'Liste', { id: 'td' }).ws;
  for (let i = 1; i <= n; i++) ws = Sh.addTask(ws, 'td', `Punkt ${i}`, { id: `p${i}` })!.ws;
  return ws;
};
const at = (d: string, h: number) => new Date(`${d}T${String(h).padStart(2, '0')}:30:00`).getTime();

/** V320 (Enrico 18:38): Termine gleichmäßig verteilen, Tagesboard jeden Morgen. */
describe('V320 Termine verteilen', () => {
  it('Tage und Anteile', () => {
    expect(Db.daysBetween('2026-12-07', '2026-12-13')).toHaveLength(7);
    expect(Db.daysBetween('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(Db.daysBetween('2026-12-13', '2026-12-07')).toEqual([]);
    expect(Db.shares(184, 7)).toEqual([27, 27, 26, 26, 26, 26, 26]);
    expect(Db.shares(3, 7)).toEqual([1, 1, 1, 0, 0, 0, 0]);
  });
  it('offene Aufgaben in Reihenfolge, Erledigte bleiben ohne neuen Termin', () => {
    let ws = setup(10);
    ws = No.setState(ws, 'p2', 'done');
    const r = Db.spreadDue(ws, 'td', '2026-12-07', '2026-12-09');
    expect(r.count).toBe(9);
    expect(r.perDay).toEqual([3, 3, 3]);
    expect(['p1', 'p3', 'p4', 'p5'].map((id) => No.noteById(r.ws, id)!.due)).toEqual(['2026-12-07', '2026-12-07', '2026-12-07', '2026-12-08']);
    expect(No.noteById(r.ws, 'p10')!.due).toBe('2026-12-09');
    expect(No.noteById(r.ws, 'p2')!.due).toBeUndefined();
  });
});

describe('V320 Tagesboard', () => {
  const planned = () => {
    let ws = setup(6);
    ws = Pa.createPad(ws, 'main', ['td'], { id: 'pad1' }).ws;
    ws = Db.spreadDue(ws, 'td', '2026-12-07', '2026-12-09').ws;
    return Db.setDayBoards(ws, 'td', true);
  };
  it('erst ab 5 Uhr, nur an Tagen mit fälligen Aufgaben, nur einmal', () => {
    const ws = planned();
    expect(Db.dueDayBoards(ws, at('2026-12-07', 4))).toEqual([]);
    expect(Db.dueDayBoards(ws, at('2026-12-07', 7))).toEqual(['td']);
    expect(Db.dueDayBoards(ws, at('2026-12-10', 7))).toEqual([]);
    const ws2 = Db.ensureDayBoards(ws, at('2026-12-07', 7));
    expect(Db.dueDayBoards(ws2, at('2026-12-07', 9))).toEqual([]);
    expect(Db.ensureDayBoards(ws2, at('2026-12-07', 9))).toBe(ws2);
  });
  it('Board mit den Aufgaben des Tages, Aufgaben bleiben in der Liste, Reiter neben der Liste', () => {
    const ws = Db.ensureDayBoards(planned(), at('2026-12-07', 7));
    const b = Db.dayBoardOf(ws, 'td', '2026-12-07')!;
    expect(b.name).toBe('Liste · Mo 07.12.');
    expect(b.cols![0].ids).toEqual(['p1', 'p2']);
    expect(No.viewById(ws, 'td')!.ids).toContain('p1');
    const pad = Pa.padWith(ws, 'td')!;
    expect(pad.sheets).toEqual(['td', b.id]);
  });
  it('erledigt auf dem Tagesboard = in der Liste abgehakt', () => {
    let ws = Db.ensureDayBoards(planned(), at('2026-12-07', 7));
    const b = Db.dayBoardOf(ws, 'td', '2026-12-07')!;
    const done = b.cols!.find((c) => Sh.colStateOf(c) === 'done')!;
    const r = Sh.moveCard(ws, b.id, 'p1', done.id);
    expect(r.ok).toBe(true);
    if (r.ok) ws = r.ws;
    expect(No.noteById(ws, 'p1')!.state).toBe('done');
  });
  it('Einstellung und Board überstehen Speichern und Laden', () => {
    const ws = Db.ensureDayBoards(planned(), at('2026-12-07', 7));
    const ids = new Set(No.notesOf(ws).map((n) => n.id));
    const back = No.parseNoteViews(JSON.parse(JSON.stringify(ws.noteViews)), ids, new Set());
    expect(back.find((v) => v.id === 'td')!.dayBoards).toBe(true);
    expect(back.find((v) => v.dayOf)!.dayOf).toEqual({ sheet: 'td', date: '2026-12-07' });
  });
  it('Briefkasten: „termine“ verteilt im Sheet der Aufgabe und schaltet das Tagesboard ein', () => {
    const ws = Mb.applyPlan(setup(7), 'p3', { from: '2026-12-07', to: '2026-12-13', boards: true }, 'Claude', at('2026-12-06', 19));
    expect(No.noteById(ws, 'p7')!.due).toBe('2026-12-13');
    expect(No.viewById(ws, 'td')!.dayBoards).toBe(true);
    expect(No.viewsOf(ws).some((v) => v.dayOf)).toBe(false); // heute (06.12.) nichts fällig
  });
});

/** V320: Neue Aufgabe in der persönlichen Matrix bekam das Projekt des Desk-Filters und verschwand sofort (E3). */
describe('V320 Matrix: neue Aufgabe bleibt stehen', () => {
  it('persönliche Matrix gibt kein Projekt, Projekt-Matrix weiter ihres', () => {
    let ws: Workspace = W.defaultWorkspace();
    const p = addProject(ws, 'ColorGentlemen')!;
    ws = p.ws;
    ws = No.createView(ws, 'eisenhower', 'Matrix', { id: 'mx' }).ws;
    ws = No.createView(ws, 'todo', 'Liste', { id: 'td' }).ws;
    setDeskScope({ win: 'main', project: p.id });
    try {
      const a = Sh.addTask(ws, 'mx', 'Probe', { id: 'm1' })!;
      expect(No.noteById(a.ws, 'm1')!.project).toBeUndefined();
      expect(Sh.matrixOf(a.ws, No.viewById(a.ws, 'mx')!).unsorted.map((n) => n.id)).toEqual(['m1']);
      const b = Sh.addTask(a.ws, 'td', 'Liste', { id: 't1' })!;
      expect(No.noteById(b.ws, 't1')!.project).toBe(p.id);
    } finally {
      setDeskScope({});
    }
  });
});

describe('V320 Kontrast Kanban/Matrix und alte Systeme', () => {
  it('dunkel: Schilder abgedunkelt, Matrix-Titel hellste Schrift', async () => {
    const css = await src('App.css');
    expect(css).toContain(":root[data-theme='dark'] .ktag--plain { background: rgba(0, 0, 0, calc(0.3 * var(--chip-a, 1)));");
    expect(css).toContain(":root[data-theme='dark'] .mcard .kcard__title { color: var(--strong); }");
  });
  it('Mitteilungen nehmen die Schrift der Seite, Editor-Knöpfe ≥ 12 px', async () => {
    const css = await src('App.css');
    expect(css).toContain('.news__panel { --text: var(--root-text);');
    expect(css).toContain('.nedit__tools button { font-size: max(12px, 0.9em); }');
  });
});

describe('V320 Prüfliste und Version', () => {
  it('neue Punkte 192–195 am Ende', () => {
    expect(Pl.PRUEFLISTE.slice(191, 195).map((p) => p.nr)).toEqual([192, 193, 194, 195]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(195);
  });
  it('APP_VERSION ab V320', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(320));
});
