/** F-253 Schritt 5 (V268, Doc V225 R7): Verrechnungssatz, Unterschrift unter einem Blatt, Vorschlag aus dem Steckbrief. */
import { describe, expect, it } from 'vitest';
import type { Project, Workspace } from './types';
import * as W from './workspace';
import * as Fk from './formKit';
import * as Pj from './projects';
import * as G from './gpm';
import * as Psp from './psp';
import * as Pf from './projectCopyForms';
import { formSignHtml, reportInkRefs } from './gpmReport';

const pj = (ws: Workspace, id: string): Project => ws.projects!.find((p) => p.id === id)!;
const setup = () => {
  const made = Pj.addProject(W.defaultWorkspace(), 'R7-Rest', {}, 1)!;
  let ws: Workspace = {
    ...made.ws,
    persons: [
      { id: 'pl', name: 'Anna', kind: 'person', rate: 80, group: 'Projektleitung', surcharge: 25 },
      { id: 'f1', name: 'Ben', kind: 'person', rate: 50, org: 'Fachkraft' },
      { id: 'f2', name: 'Cem', kind: 'person', rate: 50, org: 'Fachkraft' },
      { id: 'x', name: 'Dora', kind: 'person' },
    ],
  };
  ws = Psp.addPspTask(ws, made.id, 'Planen', { id: 't1' })!.ws;
  for (const [p, h] of [['pl', 10], ['f1', 4], ['f2', 2], ['x', 1]] as const) ws = G.setUse(ws, 't1', p, { hours: h });
  return { ws, pid: made.id };
};

describe('V268: Verrechnungssatz (Report 11.1)', () => {
  it('Verrechnungssatz = Stundensatz × (1 + Zuschläge); Kosten der Einsätze rechnen damit', () => {
    expect(G.billRate({ rate: 80, surcharge: 25 })).toBe(100);
    expect(G.billRate({ rate: 50 })).toBe(50);
    expect(G.billRate({ surcharge: 10 })).toBeUndefined();
    const { ws } = setup();
    // 10 h × 100 + 4 h × 50 + 2 h × 50 (Dora ohne Satz)
    expect(G.useTotals(ws, ws.notes!.find((n) => n.id === 't1')!)).toEqual({ hours: 17, cost: 1300, missingRate: ['x'] });
  });

  it('Tabelle aus den Ressourcen: Gruppe (sonst Firma/Funktion), gleiche Sätze zusammen, ohne Satz nicht', () => {
    const { ws, pid } = setup();
    expect(Fk.rateGroups(ws, pid)).toEqual([
      { id: 'Projektleitung|80|25', group: 'Projektleitung', members: 'Anna', rate: 80, surcharge: 25, bill: 100 },
      { id: 'Fachkraft|50|0', group: 'Fachkraft', members: 'Ben, Cem', rate: 50, bill: 50 },
    ]);
    const f = Fk.REPORT_2020.forms.find((x) => x.id === 'rates')!;
    expect(f.chapter).toBe('11.1');
    expect(Fk.cellValue(ws, pid, f, 'Fachkraft|50|0', 'bill')).toBe(50);
    expect(Fk.canAddRow(f)).toBe(false);
    const o = Fk.REPORT_2020.forms.map((x) => x.id);
    expect(o.indexOf('rates')).toBe(o.indexOf('costs') + 1);
    const ch = (id: string) => Fk.REPORT_2020.forms.find((x) => x.id === id)!.chapter;
    expect([ch('costs'), ch('rates'), ch('ev'), ch('procure')]).toEqual(['11', '11.1', '11.2', '11.3']);
    // ohne Gruppe und Firma/Funktion steht der Name (Rollen wie „Projektleitung“)
    expect(Fk.rateGroups({ ...ws, persons: [{ id: 'pl', name: 'Projektleitung', kind: 'role', rate: 51 }] }, pid).map((g) => g.group)).toEqual(['Projektleitung']);
  });

  it('Ressourcengruppe und Zuschläge werden gespeichert und geladen', () => {
    expect(G.parsePersonGpm({ group: ' Fachkraft ', surcharge: 12.345, rate: 40 })).toEqual({ rate: 40, group: 'Fachkraft', surcharge: 12.35 });
    expect(G.parsePersonGpm({ surcharge: -3 })).toEqual({});
  });
});

describe('V268: Unterschrift unter einem Blatt (16) und Vorschlag aus dem Steckbrief (1.1)', () => {
  it('16 hat einen Unterschriftsblock; Werte in texts, im Bericht mit Ort, Datum und Name; Tinte wird vorgeladen', () => {
    const f = Fk.REPORT_2020.forms.find((x) => x.id === 'r20-16')!;
    expect(f.sign).toEqual({ label: 'Unterschrift Verfasser' });
    expect(formSignHtml({}, f)).toContain('sign__blank');
    const { ws: w0, pid } = setup();
    let ws = { ...w0, projects: w0.projects!.map((p) => (p.id === pid ? { ...p, forms: { ...p.forms, template: Fk.REPORT_2020_ID } } : p)) } as Workspace;
    for (const [part, v] of [['place', 'Hamburg'], ['date', '2026-12-05'], ['name', 'Enrico Schulz'], ['ink', 'ink-1']] as const)
      ws = Fk.applyForm(ws, { op: 'text', pid, key: Fk.signKey(f.id, part), text: v, at: 2 });
    const p = pj(ws, pid);
    expect(p.texts!['r20-16--sign-place']).toBe('Hamburg');
    expect(G.parseProjectGpm(JSON.parse(JSON.stringify(p))).texts).toEqual(p.texts);
    const html = formSignHtml(p, f);
    expect(html).toContain('Hamburg, 05.12.2026');
    expect(html).toContain('<span class="sign__name">Enrico Schulz</span>');
    expect(formSignHtml(p, f, new Map([['ink-1', '<svg/>']]))).toContain('class="sign__ink"');
    expect(reportInkRefs(ws, pid)).toContain('ink-1');
    const back = Fk.parseFormTemplates([{ ...Fk.REPORT_2020, id: 'kopie', name: 'Kopie' }]);
    expect(back?.[0].forms.find((x) => x.id === 'r20-16')!.sign).toEqual(f.sign);
    expect(back?.[0].forms.find((x) => x.id === 'r20-1-1')!.suggest).toEqual(['benefit', 'benefitMeasure', 'success', 'businessCase']);
  });

  it('1.1 schlägt Nutzen, Erfolgskriterien und Business Case aus dem Steckbrief vor; Leeres fällt weg', () => {
    const f = Fk.REPORT_2020.forms.find((x) => x.id === 'r20-1-1')!;
    expect(Fk.suggestText({}, f)).toBe('');
    expect(Fk.suggestText({ charter: { benefit: 'Weniger Ausschuss', success: ' ', businessCase: 'Amortisation in 2 Jahren' } } as Pick<Project, 'charter'>, f)).toBe(
      'Angestrebter Nutzen: Weniger Ausschuss\n\nBusiness Case und Strategiebezug: Amortisation in 2 Jahren',
    );
    expect(Fk.parseFormTemplates([{ id: 'k', name: 'K', forms: [{ ...f, suggest: ['benefit', 'gibtsnicht'] }] }])?.[0].forms[0].suggest).toEqual(['benefit']);
  });

  it('Erläuterung am Blatt wandert beim Kopieren eines ganzen Blatts mit', () => {
    const a = Pj.addProject(W.defaultWorkspace(), 'Alt', {}, 1)!;
    const b = Pj.addProject(a.ws, 'Neu', {}, 1)!;
    let ws = Fk.applyForm(b.ws, { op: 'note', pid: a.id, form: 'r20-1-1', text: 'Notiz', at: 2 });
    ws = Fk.applyForm(ws, { op: 'text', pid: a.id, key: 'r20-1-1', text: 'Text', at: 2 });
    const r = Pf.copyForm(ws, a.id, { id: 'r20-1-1', source: 'texts' }, [], b.id, 'replace')!;
    expect(pj(r.ws, b.id).texts).toEqual({ 'r20-1-1': 'Text', 'r20-1-1--note': 'Notiz' });
  });
});

describe('V268: Spalten je Blatt wie im Report (R8)', () => {
  const f = (id: string) => Fk.REPORT_2020.forms.find((x) => x.id === id)!;
  it('Report 2020 zeigt die Spalten des Reports in seiner Reihenfolge, der Rest ist ausgeblendet, aber zuschaltbar', () => {
    const made = Pj.addProject(W.defaultWorkspace(), 'R8', {}, 1)!;
    const p = () => pj(ws, made.id);
    let ws = made.ws;
    expect(Fk.columnsOf(p(), f('goals'), false, true).map((c) => c.label)).toEqual(['Code', 'Ziel', 'Operationalisierung/Abnahmekriterien', 'Kategorie', 'Verantwortlich', 'Konsequenz bei Nichteinhaltung']);
    expect(Fk.columnsOf(p(), f('milestones'), false, true).map((c) => c.key)).toEqual(['code', 'title', 'results', 'weeks', 'due']); // V269: SOLL (Wochen)
    expect(Fk.columnsOf(p(), f('roles'), true, true).map((c) => c.key)).toContain('person');
    // zuschalten: eigene Liste des Projekts gilt, die übrigen Vorgaben bleiben ausgeblendet
    ws = Fk.applyForm(ws, { op: 'hide', pid: made.id, form: f('roles'), key: 'person', hidden: false, at: 2 });
    expect(Fk.columnsOf(p(), f('roles'), false, true).map((c) => c.key)).toEqual(['code', 'name', 'tasks', 'powers', 'duty', 'person']); // V269: Code aus dem Stakeholder
    expect(Fk.hiddenOf(p(), f('roles'))).toEqual(['parent', 'kind', 'link', 'org']);
    // GPM Level D bleibt wie es war
    // (V269: nur die neuen gerechneten Spalten Code, Dauer, SOLL sind dort ab Werk ausgeblendet – sichtbar bleibt alles wie vorher)
    expect(Fk.GPM_D.forms.filter((x) => x.hide).map((x) => [x.id, x.hide])).toEqual([['risks', ['prevText', 'prevCost', 'prevOk', 'ewAfter', 'corrText', 'corrCost', 'corrOk']], ['roles', ['code']], ['phases', ['months']], ['milestones', ['weeks']]]);
    // Kopien behalten die Vorgabe
    const back = Fk.parseFormTemplates([{ ...Fk.REPORT_2020, id: 'kopie', name: 'Kopie' }]);
    expect(back?.[0].forms.find((x) => x.id === 'accept')!.hide).toEqual(['doc']);
    expect(back?.[0].forms.find((x) => x.id === 'accept')!.columns[0]).toEqual({ key: 'task', label: 'Leistung' });
  });
});
