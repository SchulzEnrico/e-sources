/** F-253 Schritt 5 (V269, Doc V225 R8-Reste): Oberziel als Zwischenzeile, Wort statt Haken, Rollen-Code aus dem
 *  Stakeholder-Code, Dauer der Phase und SOLL in Wochen gerechnet, Phasenziel in der Zelle des Schwerpunkts. */
import { describe, expect, it } from 'vitest';
import type { Project, Workspace } from './types';
import * as W from './workspace';
import * as Fk from './formKit';
import * as Pj from './projects';
import * as Psp from './psp';
import { displayValue, reportHtml } from './gpmReport';

const R = (id: string) => Fk.REPORT_2020.forms.find((x) => x.id === id)!;
const setup = () => {
  const made = Pj.addProject(W.defaultWorkspace(), 'R8-Rest', {}, 1)!;
  let ws: Workspace = { ...made.ws, persons: [{ id: 'a', name: 'Anna Alt', kind: 'person' }, { id: 'b', name: 'Ben Bauer', kind: 'person' }] };
  ws = Psp.addPspTask(ws, made.id, 'Abnahme Bau', { id: 'm1' })!.ws;
  ws = { ...ws, notes: ws.notes!.map((n) => (n.id === 'm1' ? { ...n, milestone: true, due: '2026-03-30', accept: [{ text: 'Protokoll', ok: true }, { text: 'Mängelliste' }] } : n)) };
  const patch: Partial<Project> = {
    start: '2026-01-05',
    goals: [
      { id: 'g1', code: 'L1', text: 'Halle steht', kind: 'perf' },
      { id: 'g2', code: 'L1.1', text: 'Dach dicht', kind: 'perf', parent: 'g1', measure: 'Prüfung' },
      { id: 'g3', code: 'S1', text: 'Team zufrieden', kind: 'social' },
    ],
    phases: [{ id: 'ph1', name: 'Planung', focus: 'Entwurf', goal: 'Plan freigegeben', start: '2026-01-05', end: '2026-03-04', share: 30 }],
    stakeholders: [{ id: 's1', code: 'SH-IN 01', name: 'Anna Alt', person: 'a' }, { id: 's2', code: 'SH-EX 02', name: 'Bauamt' }],
    roles: [{ id: 'lead', name: 'Projektleitung', person: 'a' }, { id: 'r2', name: 'Bauamt' }, { id: 'r3', name: 'Statik', person: 'b' }],
  };
  ws = { ...ws, projects: ws.projects!.map((p) => (p.id === made.id ? { ...p, ...patch } : p)) };
  ws = Fk.setTemplate(ws, made.id, Fk.REPORT_2020_ID);
  return { ws, pid: made.id, p: () => ws.projects!.find((x) => x.id === made.id)! };
};

describe('V269: R8-Reste (Spalten wie im Report)', () => {
  it('rechnet Dauer in Monaten und SOLL in Wochen', () => {
    expect(Fk.monthsBetween('2026-01-05', '2026-03-04')).toBe(1.9);
    expect(Fk.monthsBetween('2026-01-01', '2026-12-31')).toBe(12);
    expect(Fk.monthsBetween('2026-02-01', '2026-01-01')).toBeUndefined();
    expect(Fk.monthsBetween(undefined, '2026-01-01')).toBeUndefined();
    expect(Fk.weeksBetween('2026-01-05', '2026-03-30')).toBe(12);
    expect(Fk.weeksBetween('2026-01-05', undefined)).toBeUndefined();
    const { ws, pid } = setup();
    expect(Fk.cellValue(ws, pid, R('phases'), 'ph1', 'months')).toBe(1.9);
    expect(Fk.cellValue(ws, pid, R('milestones'), 'm1', 'weeks')).toBe(12);
  });

  it('Rollen-Code aus dem Stakeholder: gleiche Person, sonst gleicher Name', () => {
    const { ws, pid } = setup();
    const f = R('roles');
    expect(Fk.cellValue(ws, pid, f, 'lead', 'code')).toBe('SH-IN 01');
    expect(Fk.cellValue(ws, pid, f, 'r2', 'code')).toBe('SH-EX 02');
    expect(Fk.cellValue(ws, pid, f, 'r3', 'code')).toBeUndefined();
    expect(Fk.columnsOf(undefined, f).map((c) => c.key)).toEqual(['code', 'name', 'tasks', 'powers', 'duty']);
    // GPM Level D: Code gerechnet, aber ab Werk ausgeblendet (über „Felder“ zuschaltbar)
    const d = Fk.GPM_D.forms.find((x) => x.id === 'roles')!;
    expect(Fk.columnsOf(undefined, d).some((c) => c.key === 'code')).toBe(false);
    expect(Fk.columnsOf(undefined, d, true).find((c) => c.key === 'code')?.readonly).toBe(true);
  });

  it('Spalten der Phasen und Meilensteine wie im Report; Phasenziel steht in der Zelle des Schwerpunkts', () => {
    expect(Fk.columnsOf(undefined, R('phases')).map((c) => c.key)).toEqual(['name', 'focus', 'months', 'share']);
    expect(Fk.columnsOf(undefined, R('milestones')).map((c) => c.key)).toEqual(['code', 'title', 'results', 'weeks', 'due']);
    const focus = Fk.columnsOf(undefined, R('phases'), false, true).find((c) => c.key === 'focus')!;
    expect(focus.join).toMatchObject([{ key: 'goal', prefix: 'Ziel:', kind: 'long' }]);
    // blendet man „Phasenziel“ als eigene Spalte ein, steht es nicht doppelt in der Zelle
    const own = { id: 'x', name: 'x', forms: { hidden: { phases: ['start', 'end', 'release'] } } } as unknown as Project;
    expect(Fk.columnsOf(own, R('phases')).find((c) => c.key === 'focus')!.join).toBeUndefined();
  });

  it('„abgenommen“ als Wort; Oberziele als Zwischenzeile', () => {
    const { ws, pid, p } = setup();
    const ok = Fk.columnsOf(p(), R('accept'), false, true).find((c) => c.key === 'ok')!;
    expect(ok.words).toEqual(['offen', 'abgenommen']);
    expect(displayValue(ws, p(), ok, true)).toBe('abgenommen');
    expect(displayValue(ws, p(), ok, false)).toBe('offen');
    const rows = Fk.rowsOf(ws, pid, R('goals'));
    expect([...Fk.bandRows(R('goals'), rows)]).toEqual(['g1']);
    expect(Fk.bandRows(Fk.GPM_D.forms.find((x) => x.id === 'goals')!, rows).size).toBe(0);
  });

  it('Kopien einer Vorlage behalten Wort, zweites Feld und Zwischenzeile', () => {
    const back = Fk.parseFormTemplates([{ ...Fk.REPORT_2020, id: 'kopie', name: 'Kopie' }])[0];
    const g = (id: string) => back.forms.find((x) => x.id === id)!;
    expect(g('goals').band).toBe(true);
    expect(g('accept').columns.find((c) => c.key === 'ok')!.words).toEqual(['offen', 'abgenommen']);
    expect(g('phases').columns.find((c) => c.key === 'focus')!.join).toEqual([{ key: 'goal', prefix: 'Ziel:' }]);
    expect(Fk.parseFormTemplates([{ id: 'k', name: 'K', forms: [{ id: 'phases', source: 'phases', columns: [{ key: 'focus', join: { key: 'gibtsnicht' }, words: ['a'] }] }] }])[0].forms[0].columns[0]).toEqual({ key: 'focus' });
  });

  it('Bericht: Zwischenzeile, „Ziel:“ in der Zelle, Wort statt ja/nein, Code und Wochen', () => {
    const { ws, pid } = setup();
    const html = reportHtml(ws, pid, { day: '2026-01-10' });
    const has = (x: string | RegExp) => (typeof x === 'string' ? html.includes(x) : x.test(html));
    expect(has(/<tr class="band"><td colspan="\d+">L1 Halle steht<\/td><\/tr>/)).toBe(true);
    expect(has('Entwurf\nZiel: Plan freigegeben')).toBe(true);
    expect([has('>abgenommen</td>'), has('>offen</td>')]).toEqual([true, true]);
    const roles = html.slice(html.indexOf('id="f-roles"'), html.indexOf('id="f-comms"'));
    expect(roles.includes('-IN 01</td>')).toBe(true);
    expect([has('>1,9</td>'), has('>12</td>')]).toEqual([true, true]);
  });
});

describe('V269: R9 Risiken 5.1–5.3 und Stakeholder wie im Report', () => {
  const risky = () => {
    const s = setup();
    let ws = s.ws;
    const f1 = R('risks');
    const add = Fk.addRow(ws, s.pid, f1, { id: 'r1', at: 1 })!;
    ws = add.ws;
    const set = (f: string, k: string, v: Fk.CellValue) => { ws = Fk.setCell(ws, s.pid, R(f), add.id, k, v, { now: 5 }); };
    set('risks', 'title', 'Termin-Risiko');
    set('risks2', 'ew', 30);
    set('risks2', 'impact', 10000);
    set('risks', 'prevText', 'Stellen ausschreiben\nKammern fragen');
    set('risks', 'corrText', 'Meister aus Berlin');
    set('risks2', 'prevCost', 2000);
    set('risks2', 'prevOk', true);
    set('risks2', 'ewAfter', 10);
    set('risks2', 'corrCost', 3000);
    return { ...s, ws: () => ws, id: add.id };
  };

  it('Maßnahmen-Felder schreiben in dieselben Maßnahmen wie die Steuerung', () => {
    const { ws, pid, id } = risky();
    const r = ws().notes!.find((n) => n.id === id)!.risk!;
    expect(r.measures!.map((m) => [m.kind, m.text, m.cost, m.decided, m.ewAfter])).toEqual([
      // EW danach hängt an der zuletzt beschlossenen Maßnahme – so rechnet auch die Steuerung den Wert nach Maßnahme
      ['prev', 'Stellen ausschreiben', 2000, true, undefined],
      ['prev', 'Kammern fragen', undefined, true, 10],
      ['corr', 'Meister aus Berlin', 3000, undefined, undefined],
    ]);
    const v = (k: string) => Fk.cellValue(ws(), pid, R('risks2'), id, k);
    expect([v('prevCost'), v('prevOk'), v('corrOk'), v('ewAfter'), v('value'), v('valueAfter')]).toEqual([2000, true, false, 10, 3000, 1000]);
    // Summe ändern: die erste Maßnahme gleicht aus; Zeile weg = Maßnahme weg
    const r2 = Fk.setMeasure({ no: 1, measures: [{ id: 'a', kind: 'prev', text: 'A', cost: 100 }, { id: 'b', kind: 'prev', text: 'B', cost: 50 }] }, 'prevCost', 400, (i) => `n${i}`)!;
    expect(r2.map((m) => m.cost)).toEqual([350, 50]);
    expect(Fk.setMeasure({ no: 1, measures: [{ id: 'a', kind: 'prev', text: 'A' }, { id: 'b', kind: 'corr', text: 'B' }] }, 'prevText', '', (i) => `n${i}`)).toEqual([{ id: 'b', kind: 'corr', text: 'B' }]);
    // Kosten ohne Maßnahme legen eine an; leer lassen legt nichts an
    expect(Fk.setMeasure({ no: 1 }, 'corrCost', 70, (i) => `n${i}`)).toEqual([{ id: 'n0', kind: 'corr', text: 'Korrektivmaßnahme', cost: 70 }]);
    expect(Fk.setMeasure({ no: 1 }, 'corrCost', null, (i) => `n${i}`)).toBeNull();
  });

  it('5.1, 5.2, 5.3 zeigen dieselben Risiken in den Spalten des Reports', () => {
    const { ws, pid, id } = risky();
    expect(Fk.columnsOf(undefined, R('risks')).map((c) => c.key)).toEqual(['code', 'cause', 'effect', 'prevText']);
    expect(Fk.columnsOf(undefined, R('risks2')).map((c) => c.key)).toEqual(['code', 'title', 'ew', 'impact', 'value', 'strategy', 'prevCost', 'prevOk', 'corrCost', 'owner']);
    expect(Fk.columnsOf(undefined, R('chances')).map((c) => c.key)).toEqual(['code', 'cause', 'effect', 'ew', 'prevText', 'owner']);
    expect(Fk.rowsOf(ws(), pid, R('risks2')).map((r) => r.id)).toEqual([id]);
    expect(Fk.rowsOf(ws(), pid, R('chances'))).toEqual([]);
    const sum = Fk.sumRow(ws(), pid, R('risks2'), Fk.columnsOf(undefined, R('risks2'), false, true), Fk.rowsOf(ws(), pid, R('risks2')))!;
    expect([sum.code, sum.value, sum.prevCost, sum.corrCost]).toEqual(['Summe', '3.000 €\nnach: 1.000 €', '2.000 €', '3.000 €']);
  });

  it('Stakeholder: zusammengefasste Zellen, Bewertungen als Wort', () => {
    const { ws, p } = setup();
    const cs = Fk.columnsOf(p(), R('stakeholders'), false, true);
    expect(cs.map((c) => c.label)).toEqual(['Code/Stakeholder', 'Interessen, Erwartungen/Befürchtungen', 'Strategie und Maßnahmen', 'Einstellung', 'Konfliktpotenzial', 'Macht/Einfluss']);
    expect(cs[0].join!.map((j) => j.key)).toEqual(['name']);
    const att = cs.find((c) => c.key === 'attitude')!;
    expect([displayValue(ws, p(), att, 1), displayValue(ws, p(), att, -2), displayValue(ws, p(), cs.find((c) => c.key === 'power')!, 3)]).toEqual(['positiv', 'sehr negativ', 'hoch']);
    const en = Fk.columnsOf(p(), R('stakeholders')).find((c) => c.key === 'conflict')!;
    expect(en.scale!.from).toBe(1);
  });

  it('Bericht: 5.1 mit EW und Tragweite in der Zelle, 5.2 mit Entscheidung und Summenzeile', () => {
    const { ws, pid } = risky();
    const html = reportHtml(ws(), pid, { day: '2026-01-10' }).replace(/\u00a0/g, ' ').replace(/<a class="abk"[^>]*>([^<]*)<\/a>/g, '$1');
    const sec = (id: string) => html.slice(html.indexOf(`<section id="f-${id}"`), html.indexOf('</section>', html.indexOf(`<section id="f-${id}"`)));
    expect(sec('risks').includes('Termin-Risiko\nEW 30 %')).toBe(true);
    expect(sec('risks').includes('präventiv: Stellen ausschreiben\nKammern fragen\nkorrektiv: Meister aus Berlin')).toBe(true);
    expect(sec('risks').includes('geschätzte Tragweite 10.000 €')).toBe(true);
    expect(sec('risks2').includes('präventiv: ja\nkorrektiv: nein')).toBe(true);
    expect(sec('risks2').includes('<tr class="sum">')).toBe(true);
    expect(sec('risks2').includes('3.000 €\nnach: 1.000 €')).toBe(true);
  });
});
