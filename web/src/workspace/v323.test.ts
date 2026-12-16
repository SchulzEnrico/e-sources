import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import * as No from './notes';
import * as Sh from './sheets';
import * as W from './workspace';
import * as Pl from './plan';
import * as Db from './dayBoards';
import { taskDiag } from './mailDiag';
import * as Mb from './mailbox';
import * as Pe from './persons';
import * as Cm from './comments';
import * as Pr from './pruefliste';
import { APP_VERSION } from './feedback';

// V323: Lage im Briefkasten zeigt Pläne und Tagesboards (ob „Prüfliste als Plan“ angekommen ist, ob das Board entstand).

const setup = (n: number): Workspace => {
  let ws: Workspace = W.defaultWorkspace();
  ws = No.createView(ws, 'todo', 'Liste', { id: 'td' }).ws;
  for (let i = 1; i <= n; i++) ws = Sh.addTask(ws, 'td', `Punkt ${i}`, { id: `p${i}` })!.ws;
  return ws;
};
const at = (day: string, h = 8) => new Date(`${day}T${String(h).padStart(2, '0')}:00:00`).getTime();

describe('V323 Lage: Pläne und Tagesboards', () => {
  it('ohne Plan und Tagesboard kein Block', () => {
    expect(taskDiag(setup(2), 'open', at('2026-12-06')).plaene).toBeUndefined();
  });
  it('übernommener Plan und Tagesboard stehen in der Lage', () => {
    let ws = setup(3);
    ws = No.updateNote(ws, 'p1', { due: '2026-12-07' });
    ws = No.updateNote(ws, 'p2', { due: '2026-12-07' });
    ws = No.updateNote(ws, 'p3', { due: '2026-12-08' });
    ws = Pl.adoptPlan(ws, 'td', '2026-12-07', '2026-12-13', { now: 1, today: '2026-12-06' });
    ws = Db.setDayBoards(ws, 'td', true);
    ws = Db.makeDayBoard(ws, 'td', '2026-12-07', { id: 'b1' })!.ws;
    const p = taskDiag(ws, 'open', at('2026-12-07')).plaene!;
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ sheet: 'Liste', tagesboard: true, plan: { von: '2026-12-07', bis: '2026-12-13', aufgaben: 3, heute: 2 } });
    expect(p[0]!.boards[0]).toMatchObject({ tag: '2026-12-07', karten: 2, offen: 2 });
  });
});

describe('V323 Briefkasten: Zuordnung sichtbar', () => {
  it('Erwähnung nennt, wem sie zugeordnet ist; Fremdes ist markiert', () => {
    let ws = setup(1);
    const m = Pe.addPerson(ws, 'Hr. Meier', 'person')!;
    ws = m.ws;
    ws = Cm.addComment(ws, 'p1', '@Hr. Meier bitte ansehen', { by: 'Ich' })!.ws;
    const p = Pe.personById(ws, m.id)!;
    // A353: fester Zeitpunkt statt echter Uhr (Lauf 420 rot)
    const out = Mb.outboxFor(ws, p, 'V323', Date.parse('2026-12-06T10:00:00.000Z'));
    expect(out.offen[0]).toMatchObject({ art: 'Erwähnung', erkannt: ['Hr. Meier'] });
    expect(out.offen[0]!.fremd).toBeUndefined();
    const prev = { offen: [{ art: 'Erwähnung', aufgabe: 'p1', titel: 'x', kommentar: 'unbekannt-1', von: 'Enrico', zeit: '2026-12-06T09:12:55.639Z', text: '@enrico test' }] };
    const k = Mb.keepForeign(ws, out, prev).offen.find((x) => x.kommentar === 'unbekannt-1')!;
    expect(k.fremd).toBe(true);
    // nach FOREIGN_KEEP_DAYS fällt der fremde Eintrag weg
    const late = { ...out, stand: new Date(Date.parse('2026-12-06T09:12:55.639Z') + (Mb.FOREIGN_KEEP_DAYS + 1) * 86_400_000).toISOString() };
    expect(Mb.keepForeign(ws, late, prev).offen.some((x) => x.kommentar === 'unbekannt-1')).toBe(false);
  });
});

describe('V323 Prüfliste und Version', () => {
  it('Punkt 204 vorhanden', () => {
    expect(Pr.PRUEFLISTE.slice(203, 204).map((p) => p.nr)).toEqual([204]);
    expect(Pr.PRUEFLISTE.length).toBeGreaterThanOrEqual(204);
  });
  it('APP_VERSION ab V323', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(323));
});
