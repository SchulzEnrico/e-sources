import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as Cs from './cases';
import * as A from './afterWork';
import * as Pd from './pads';
import { DEVICE_FIELDS, keepDeviceFields, parseWorkspace } from './storage';
import { PART_OF } from './transferParts';
import type { Note, NoteView, Pad, Project, Workspace } from './types';
import type { DocFile } from './docs';

let n = 0;
const nid = () => `a${++n}`;

/** Main Desk + Desk „d2“, Spaces Privat und Geschäftlich, Case „Kunde“ in Geschäftlich, Elemente zum Erben. */
function setup(): { ws: Workspace; priv: string; biz: string; kunde: string } {
  let ws: Workspace = { ...W.defaultWorkspace(), windows: [{ id: 'd2', name: 'Büro' }] };
  const p = Cs.addSpace(ws, 'Privat', nid);
  const b = Cs.addSpace(p.ws, 'Geschäftlich', nid);
  const c = Cs.addCase(b.ws, b.id as string, 'Kunde', nid);
  ws = c.ws;
  ws = { ...ws, panels: [...ws.panels.slice(0, 2), { ...ws.panels[2], win: 'd2' }] };
  const t = 1;
  const note = (id: string, x: Partial<Note> = {}): Note => ({ id, title: id, text: '', state: 'open', trail: [], created: t, changed: t, ...x });
  const view = (id: string, ids: string[]): NoteView => ({ id, kind: 'block', name: id, ids });
  const pads: Pad[] = [{ id: 'pad1', desk: 'd2', sheets: ['s1'], active: 's1' }];
  const projects: Project[] = [{ id: 'pr1', name: 'P', scope: c.id as string, created: t, changed: t }, { id: 'pr2', name: 'Unter', parent: 'pr1', created: t, changed: t }];
  const docs: DocFile[] = [{ id: 'doc1', name: 'a.docx', kind: 'word', at: '2026-12-05', task: 'n2' } as DocFile];
  ws = { ...ws, pads, noteViews: [view('s1', ['n1']), view('s2', ['n4'])], notes: [note('n1'), note('n2', { project: 'pr2' }), note('n3', { parent: 'n2' }), note('n4')], projects, docs };
  return { ws, priv: p.id as string, biz: b.id as string, kunde: c.id as string };
}

describe('V264 F-116 Space am Desk mit Erbe', () => {
  it('„Geschäftlich“ gilt gleich als Arbeit (FS2), andere Namen nicht; Häkchen schaltbar', () => {
    const { ws, priv, biz } = setup();
    expect(A.isWorkSpace(ws, biz)).toBe(true);
    expect(A.isWorkSpace(ws, priv)).toBe(false);
    expect(A.hasWork(ws)).toBe(true);
    const off = A.setSpaceWork(ws, biz, false);
    expect(A.hasWork(off)).toBe(false);
    expect(A.isWorkSpace(A.setSpaceWork(off, priv, true), priv)).toBe(true);
    expect(A.isWorkName(' Arbeit ')).toBe(true);
    expect(A.isWorkName('Schule')).toBe(false);
  });

  it('Desk ohne Space ist privat (FS8); Space am Desk setzen und wegnehmen', () => {
    const { ws, biz } = setup();
    expect(A.deskSpaceOf(ws, '')).toBe('');
    const a = A.setDeskSpace(ws, 'd2', biz);
    expect(A.deskSpaceOf(a, 'd2')).toBe(biz);
    expect(A.setDeskSpace(a, 'gibts-nicht', biz)).toBe(a);
    expect(A.setDeskSpace(a, 'd2', 'unbekannt').deskSpaces).toBeUndefined();
    expect(A.setDeskSpace(a, 'd2', null).deskSpaces).toBeUndefined();
  });

  it('Erbe: Portal und Pad vom Desk, Sheet vom Pad, Notiz vom Sheet, Projekt vom Case, Unter-Projekt, Vorgang, Dokument', () => {
    const { ws: w0, biz, priv } = setup();
    const ws = A.setDeskSpace(w0, 'd2', biz);
    const [p0, , p2] = ws.panels;
    expect(A.spaceOfPanel(ws, p0)).toBe('');
    expect(A.spaceOfPanel(ws, p2)).toBe(biz);
    expect(A.spaceOf(ws, 'pad', 'pad1')).toBe(biz);
    expect(A.spaceOf(ws, 'sheet', 's1')).toBe(biz);
    expect(A.spaceOf(ws, 'sheet', 's2')).toBe('');
    expect(A.spaceOf(ws, 'note', 'n1')).toBe(biz);
    expect(A.spaceOf(ws, 'note', 'n4')).toBe('');
    expect(A.spaceOf(ws, 'project', 'pr1')).toBe(biz);
    expect(A.spaceOf(ws, 'project', 'pr2')).toBe(biz);
    expect(A.spaceOf(ws, 'note', 'n2')).toBe(biz);
    expect(A.spaceOf(ws, 'note', 'n3')).toBe(biz);
    expect(A.spaceOf(ws, 'doc', 'doc1')).toBe(biz);
    // abweichen: '' = bewusst ohne, Id = anderer Space, null = wieder erben
    const own = A.setSpace(A.setSpace(ws, 'panel', p2.id, ''), 'note', 'n2', priv);
    expect(A.spaceOfPanel(own, own.panels[2])).toBe('');
    expect(A.inherits(own, 'panel', p2.id)).toBe(false);
    expect(A.spaceOf(own, 'note', 'n3')).toBe(priv);
    expect(A.spaceOf(own, 'doc', 'doc1')).toBe(priv);
    const back = A.setSpace(own, 'panel', p2.id, null);
    expect(A.inherits(back, 'panel', p2.id)).toBe(true);
    expect(A.spaceOfPanel(back, back.panels[2])).toBe(biz);
    expect(A.setSpace(ws, 'note', 'n1', 'unbekannt')).toBe(ws);
  });

  it('Projekt am gebundenen Desk erbt dessen Space; Kreise im Erbe hängen nicht', () => {
    const { ws: w0, biz } = setup();
    const t = 1;
    let ws = A.setDeskSpace(w0, 'd2', biz);
    ws = { ...ws, projects: [...(ws.projects ?? []), { id: 'pr3', name: 'Frei', created: t, changed: t }], deskProjects: { d2: { project: 'pr3' } } };
    expect(A.spaceOf(ws, 'project', 'pr3')).toBe(biz);
    const loop: Workspace = { ...ws, projects: [{ id: 'x', name: 'X', parent: 'y', created: t, changed: t }, { id: 'y', name: 'Y', parent: 'x', created: t, changed: t }], notes: [{ id: 'm', title: '', text: '', state: 'open', trail: [], created: t, changed: t, parent: 'm' }] };
    expect(A.spaceOf(loop, 'project', 'x')).toBe('');
    expect(A.spaceOf(loop, 'note', 'm')).toBe('');
  });

  it('Space löschen: Desks und Elemente erben wieder, Rückgängig holt alles zurück', () => {
    const { ws: w0, biz, priv } = setup();
    let ws = A.setDeskSpace(w0, 'd2', biz);
    ws = A.setSpace(A.setSpace(ws, 'note', 'n4', biz), 'panel', ws.panels[0].id, biz);
    ws = A.setSpace(ws, 'doc', 'doc1', priv);
    const snap = Cs.snapCases(ws);
    const gone = Cs.deleteSpace(ws, biz);
    expect(gone.deskSpaces).toBeUndefined();
    expect(gone.notes?.find((x) => x.id === 'n4')?.space).toBeUndefined();
    expect(gone.panels[0].sphere).toBeUndefined();
    expect(gone.docs?.[0].space).toBe(priv);
    expect(A.hasWork(gone)).toBe(false);
    const back = Cs.restoreCases(gone, snap);
    expect(A.deskSpaceOf(back, 'd2')).toBe(biz);
    expect(back.notes?.find((x) => x.id === 'n4')?.space).toBe(biz);
    expect(back.panels[0].sphere).toBe(biz);
  });
});

describe('V264 F-116 Schalter Arbeit · Feierabend', () => {
  const at = (d: string) => new Date(d).getTime();
  const plan = { off: '17:30', on: '08:00', free: [0, 6] };

  it('Zeitplan: Feierabend ab 17:30, Arbeit ab 08:00, Wochenende frei; nächster Wechsel', () => {
    expect(A.plannedOff(plan, new Date('2026-12-07T12:00'))).toBe(false); // Montag
    expect(A.plannedOff(plan, new Date('2026-12-07T17:30'))).toBe(true);
    expect(A.plannedOff(plan, new Date('2026-12-07T07:59'))).toBe(true);
    expect(A.plannedOff(plan, new Date('2026-12-05T12:00'))).toBe(true); // Samstag
    expect(A.nextChange(plan, at('2026-12-07T12:00'))).toBe(at('2026-12-07T17:30'));
    expect(A.nextChange(plan, at('2026-12-07T18:00'))).toBe(at('2026-12-08T08:00'));
    expect(A.nextChange(plan, at('2026-12-05T10:00'))).toBe(at('2026-12-07T08:00'));
    expect(A.nextChange({ ...plan, free: [0, 1, 2, 3, 4, 5, 6] }, at('2026-12-07T12:00'))).toBeUndefined();
    // Nachtschicht: Feierabend 06:00–14:00
    expect(A.plannedOff({ off: '06:00', on: '14:00', free: [] }, new Date('2026-12-07T10:00'))).toBe(true);
    expect(A.plannedOff({ off: '06:00', on: '14:00', free: [] }, new Date('2026-12-07T15:00'))).toBe(false);
  });

  it('ohne Zeitplan: von Hand bis zum nächsten Umschalten; ohne Arbeits-Space nie Feierabend', () => {
    const { ws, biz } = setup();
    const now = at('2026-12-07T12:00');
    expect(A.isOff(ws, now)).toBe(false);
    const off = A.setOff(ws, true, now);
    expect(off.afterWork).toEqual({ off: true });
    expect(A.isOff(off, now + 1e9)).toBe(true);
    expect(A.offSource(off, now)).toBe('hand');
    expect(A.setOff(off, false, now).afterWork).toBeUndefined();
    const noWork = A.setSpaceWork(off, biz, false);
    expect(noWork.afterWork).toBeUndefined();
    expect(A.isOff(noWork, now)).toBe(false);
    expect(A.setOff(noWork, true, now).afterWork).toBeUndefined();
  });

  it('mit Zeitplan: Wahl gegen den Plan gilt bis zum nächsten Wechsel (FS6), Wahl wie Plan folgt dem Plan', () => {
    const { ws: w0 } = setup();
    const ws = A.setWorkPlan(w0, plan, at('2026-12-07T12:00'));
    expect(ws.workPlan).toEqual(plan);
    expect(ws.afterWork).toBeUndefined();
    expect(A.isOff(ws, at('2026-12-07T18:00'))).toBe(true);
    expect(A.offSource(ws, at('2026-12-07T18:00'))).toBe('plan');
    expect(A.asksBack(ws, at('2026-12-07T18:00'))).toBe(true);
    expect(A.asksBack(ws, at('2026-12-07T12:00'))).toBe(false);
    // abends doch arbeiten: gilt bis morgen 08:00, dann wieder Plan
    const late = A.setOff(ws, false, at('2026-12-07T18:00'));
    expect(late.afterWork).toEqual({ off: false, until: at('2026-12-08T08:00') });
    expect(A.isOff(late, at('2026-12-07T23:00'))).toBe(false);
    expect(A.asksBack(late, at('2026-12-07T23:00'))).toBe(false);
    expect(A.isOff(late, at('2026-12-08T12:00'))).toBe(false);
    expect(A.isOff(late, at('2026-12-08T18:00'))).toBe(true);
    expect(A.tidyHand(late, at('2026-12-08T09:00')).afterWork).toBeUndefined();
    expect(A.tidyHand(late, at('2026-12-07T19:00')).afterWork).toBeDefined();
    // mittags Feierabend von Hand: bis 17:30, danach sowieso Plan
    expect(A.setOff(ws, true, at('2026-12-07T12:00')).afterWork).toEqual({ off: true, until: at('2026-12-07T17:30') });
    // Plan aus: aktuelle Stellung bleibt erhalten
    const noPlan = A.setWorkPlan(ws, null, at('2026-12-07T18:00'));
    expect(noPlan.workPlan).toBeUndefined();
    expect(A.isOff(noPlan, at('2026-12-07T18:00'))).toBe(true);
    expect(A.setWorkPlan(w0, { off: '25:00', on: '08:00', free: [] }, 0)).toBe(w0);
    // Plan setzen oder ändern: ab dann gilt der Plan, auch wenn vorher von Hand „Arbeit“ stand
    const hand = A.setOff(ws, false, at('2026-12-05T10:00'));
    expect(hand.afterWork).toBeDefined();
    const again = A.setWorkPlan(hand, { ...plan, off: '18:00' }, at('2026-12-05T10:00'));
    expect(again.afterWork).toBeUndefined();
    expect(A.isOff(again, at('2026-12-05T10:00'))).toBe(true);
  });

  it('Feierabend blendet alles aus Arbeits-Spaces aus (FS3), privat und ohne Space bleibt', () => {
    const { ws: w0, biz, priv } = setup();
    let ws = A.setDeskSpace(w0, 'd2', biz);
    ws = A.setSpace(ws, 'note', 'n1', priv);
    const now = at('2026-12-07T12:00');
    expect(A.offFilter(ws, now)).toBeNull();
    const f = A.offFilter(A.setOff(ws, true, now), now) as A.OffFilter;
    expect(f.desk('d2')).toBe(true);
    expect(f.desk('')).toBe(false);
    expect(f.panel(ws.panels[2])).toBe(true);
    expect(f.panel(ws.panels[0])).toBe(false);
    expect(f.pad((ws.pads ?? [])[0])).toBe(true);
    expect(f.sheet((ws.noteViews ?? [])[0])).toBe(true);
    expect(f.note((ws.notes ?? [])[0])).toBe(false);
    expect(f.note((ws.notes ?? [])[3])).toBe(false);
    expect(f.project((ws.projects ?? [])[1])).toBe(true);
    expect(f.doc((ws.docs ?? [])[0])).toBe(true);
    expect(f.space(priv)).toBe(false);
    expect(f.space(undefined)).toBe(false);
  });
});

describe('V264 F-116 Speichern, Abgleich, Dateiteile', () => {
  it('liest Space am Desk, eigene Spaces, Arbeit, Zeitplan und Stellung; Unbekanntes fällt weg', () => {
    const { ws: w0, biz } = setup();
    let ws = A.setDeskSpace(w0, 'd2', biz);
    ws = A.setSpace(A.setSpace(A.setSpace(ws, 'note', 'n4', biz), 'pad', 'pad1', ''), 'project', 'pr2', biz);
    ws = A.setSpace(A.setSpace(A.setSpace(ws, 'doc', 'doc1', biz), 'sheet', 's2', biz), 'panel', ws.panels[0].id, biz);
    ws = A.setOff(A.setWorkPlan(ws, { off: '17:30', on: '08:00', free: [6, 0, 9] }, 0), true, Date.now());
    const raw = JSON.parse(JSON.stringify(ws));
    raw.deskSpaces.weg = biz;
    raw.notes[0].space = 'unbekannt';
    const back = parseWorkspace(raw) as Workspace;
    expect(back.spheres.find((s) => s.id === biz)?.work).toBe(true);
    expect(back.deskSpaces).toEqual({ d2: biz });
    expect(back.notes?.find((x) => x.id === 'n4')?.space).toBe(biz);
    expect(back.notes?.find((x) => x.id === 'n1')?.space).toBeUndefined();
    expect(back.pads?.[0].space).toBe('');
    expect(back.projects?.find((p) => p.id === 'pr2')?.space).toBe(biz);
    expect(back.docs?.[0].space).toBe(biz);
    expect(back.noteViews?.find((v) => v.id === 's2')?.space).toBe(biz);
    expect(back.panels[0].sphere).toBe(biz);
    expect(back.workPlan).toEqual({ off: '17:30', on: '08:00', free: [0, 6] });
    expect(back.afterWork?.off).toBe(ws.afterWork?.off);
    raw.spheres = raw.spheres.map((s: { work?: boolean }) => ({ ...s, work: undefined }));
    expect((parseWorkspace(raw) as Workspace).afterWork).toBeUndefined();
  });

  it('Stellung ist geräteeigen (FS7), Zuordnung und Zeitplan reisen mit', () => {
    expect(DEVICE_FIELDS).toContain('afterWork');
    expect(PART_OF.afterWork).toBe('device');
    expect(PART_OF.deskSpaces).toBe('desks');
    expect(PART_OF.workPlan).toBe('settings');
    const { ws } = setup();
    const local = A.setOff(ws, true, 0);
    const remote = A.setOff(ws, false, 0);
    expect(keepDeviceFields(remote, local).afterWork).toEqual({ off: true });
  });
});

describe('V265 F-116 Ausblenden in Listen und eigener Space', () => {
  it('shownWs: im Feierabend fehlen Notizen, Sheets, Dokumente und Projekte aus Arbeits-Spaces – sonst unverändert', () => {
    const { ws: w0, biz } = setup();
    const ws = A.setOff(A.setDeskSpace(w0, 'd2', biz), true, 0);
    const f = A.offFilter(ws, 0);
    const shown = A.shownWs(ws, f);
    expect(shown.noteViews?.map((v) => v.id)).toEqual(['s2']);
    expect(shown.notes?.map((x) => x.id)).toEqual(['n4']);
    expect(shown.projects).toEqual([]);
    expect(shown.docs).toEqual([]);
    const withDec: Workspace = { ...ws, decisions: [{ id: 'dc1', title: 'X', state: 'draft', at: '', projectId: 'pr1', criteria: [], options: [], scores: {} } as unknown as NonNullable<Workspace['decisions']>[number]] };
    const sd = A.shownWs(withDec, A.offFilter(withDec, 0));
    expect(sd.decisions).toEqual([]);
    expect(A.keepHidden(withDec, sd, sd).decisions?.map((d) => d.id)).toEqual(['dc1']);
    expect(shown.pads?.[0].sheets).toEqual([]);
    expect(A.shownWs(ws, null)).toBe(ws);
  });

  it('keepHidden: eine aus der Ansicht zurückgeschriebene Arbeitsfläche verliert nichts Ausgeblendetes', () => {
    const { ws: w0, biz } = setup();
    const ws = A.setOff(A.setDeskSpace(w0, 'd2', biz), true, 0);
    const shown = A.shownWs(ws, A.offFilter(ws, 0));
    const edited: Workspace = { ...shown, notes: [...(shown.notes ?? []), { id: 'n9', title: 'neu', text: '', state: 'open', trail: [], created: 2, changed: 2 }] };
    const back = A.keepHidden(ws, shown, edited);
    expect(back.notes?.map((x) => x.id).sort()).toEqual(['n1', 'n2', 'n3', 'n4', 'n9']);
    expect(back.projects?.map((x) => x.id)).toEqual(['pr1', 'pr2']);
    // eine in der Ansicht gelöschte sichtbare Notiz bleibt gelöscht
    const del = A.keepHidden(ws, shown, { ...shown, notes: [] });
    expect(del.notes?.map((x) => x.id).sort()).toEqual(['n1', 'n2', 'n3']);
  });

  it('spaceChoices: erbt (mit geerbtem Namen), ohne Space, jeder Space mit Arbeit-Kennung', () => {
    const { ws: w0, biz, priv } = setup();
    const ws = A.setDeskSpace(w0, 'd2', biz);
    const c = A.spaceChoices(ws, 'sheet', 's1');
    expect(c.from).toMatchObject({ space: null, name: 'Geschäftlich', work: true, checked: true });
    expect(c.now).toBe('Geschäftlich');
    expect(c.list[0]).toMatchObject({ space: '', checked: false });
    const own = A.setSpace(ws, 'sheet', 's1', priv);
    const c2 = A.spaceChoices(own, 'sheet', 's1');
    expect(c2.from.checked).toBe(false);
    expect(c2.list.find((x) => x.space === priv)?.checked).toBe(true);
    expect(c2.now).toBe('Privat');
    expect(A.spaceChoices(A.setSpace(ws, 'sheet', 's1', ''), 'sheet', 's1').now).toBe('');
  });

  it('Pad mit nur ruhenden Sheets ruht selbst; Sheets kommen beim Zurückschreiben in ihr Pad zurück', () => {
    const { ws: w0, biz } = setup();
    // Pad auf dem Main Desk (privat) mit zwei Sheets, eines davon Arbeit
    const pads = [{ id: 'pad2', desk: '', sheets: ['s2', 's1'], active: 's1' }];
    let ws: Workspace = { ...w0, pads };
    ws = A.setOff(A.setSpace(ws, 'sheet', 's1', biz), true, 0);
    const f = A.offFilter(ws, 0)!;
    expect(f.pad(ws.pads![0])).toBe(false);
    const shown = A.shownWs(ws, f);
    expect(shown.pads?.[0]).toMatchObject({ sheets: ['s2'], active: 's2' });
    const back = A.keepHidden(ws, shown, { ...shown, pads: [{ ...shown.pads![0], sheets: ['s2', 's9'] }] });
    expect(back.pads?.[0]).toMatchObject({ sheets: ['s2', 's1', 's9'], active: 's1' });
    const allWork = A.setOff(A.setSpace(ws, 'sheet', 's2', biz), true, 0);
    expect(A.offFilter(allWork, 0)!.pad(allWork.pads![0])).toBe(true);
  });
  it('offSpaceOfPad nennt den Arbeits-Space, wegen dem ein Pad ruht', () => {
    const { ws: w0, biz } = setup();
    const ws: Workspace = A.setSpace({ ...w0, pads: [{ id: 'pad2', desk: '', sheets: ['s2'], active: 's2' }] }, 'sheet', 's2', biz);
    expect(A.offSpaceOfPad(ws, ws.pads![0])).toBe('Geschäftlich');
    expect(A.offSpaceOfPad(A.setDeskSpace(w0, 'd2', biz), w0.pads![0])).toBe('Geschäftlich');
  });
});

describe('V266 F-116 Positionen und Zähler im Feierabend', () => {
  /** Privates Kanban-Sheet s2 mit einer Arbeits-Karte n5 zwischen n4 und n6; Pad auf dem Main Desk mit s2 und dem Arbeits-Sheet s1. */
  function board(): { ws: Workspace; shown: Workspace } {
    const { ws: w0, biz } = setup();
    const note = (id: string, x: Partial<Note> = {}): Note => ({ id, title: id, text: '', state: 'open', trail: [], created: 1, changed: 1, ...x });
    let ws: Workspace = {
      ...w0,
      notes: [...(w0.notes ?? []), note('n5', { space: biz, assignee: 'pe2' }), note('n6', { assignee: 'pe1' })],
      noteViews: [w0.noteViews![0], { id: 's2', kind: 'kanban', name: 's2', ids: [], cols: [{ id: 'c1', name: 'Offen', ids: ['n4', 'n5', 'n6'] }, { id: 'c2', name: 'Erledigt', ids: [] }] }],
      pads: [{ id: 'pad2', desk: '', sheets: ['s2', 's1'], active: 's2' }],
      persons: [{ id: 'pe1', name: 'Ich', kind: 'person', me: true }, { id: 'pe2', name: 'Kunde', kind: 'person' }, { id: 'pe3', name: 'Frei', kind: 'person' }],
      feedback: [{ id: 'fb1', kind: 'bug', title: 'X', state: 'new', at: '', project: 'pr1' }, { id: 'fb2', kind: 'bug', title: 'Y', state: 'new', at: '' }] as unknown as Workspace['feedback'],
    };
    ws = A.setOff(A.setSpace(ws, 'sheet', 's1', biz), true, 0);
    ws = { ...ws, projects: ws.projects!.map((p) => (p.id === 'pr1' ? { ...p, space: biz } : p)) };
    return { ws, shown: A.shownWs(ws, A.offFilter(ws, 0)) };
  }

  it('Spalten zeigen nur sichtbare Karten; Meldungen und Personen ruhender Projekte bzw. Karten ruhen mit', () => {
    const { shown } = board();
    expect(shown.noteViews?.find((v) => v.id === 's2')?.cols?.[0].ids).toEqual(['n4', 'n6']);
    expect(shown.feedback?.map((x) => x.id)).toEqual(['fb2']);
    expect(shown.persons?.map((x) => x.id)).toEqual(['pe1', 'pe3']);
  });

  it('keepHidden und sheetRestore holen ruhende Karten an ihre Stelle zurück', () => {
    const { ws, shown } = board();
    const v = shown.noteViews!.find((x) => x.id === 's2')!;
    const moved = { ...v, cols: [{ ...v.cols![0], ids: ['n6'] }, { ...v.cols![1], ids: ['n4'] }] };
    const back = A.keepHidden(ws, shown, { ...shown, noteViews: shown.noteViews!.map((x) => (x.id === 's2' ? moved : x)) });
    expect(back.noteViews?.find((x) => x.id === 's2')?.cols?.map((c) => c.ids)).toEqual([['n5', 'n6'], ['n4']]);
    expect(back.persons?.map((x) => x.id).sort()).toEqual(['pe1', 'pe2', 'pe3']);
    const [r] = A.mapShown(ws, shown, { type: 'sheetRestore', view: v });
    expect((r.view as NoteView).cols?.[0].ids).toEqual(['n4', 'n5', 'n6']);
  });

  it('fullIndex: sichtbare Stelle → Stelle in der ganzen Liste', () => {
    expect(A.fullIndex(['a', 'x', 'b', 'c'], ['a', 'b', 'c'], 'c', 1)).toBe(2);
    expect(A.fullIndex(['a', 'x', 'b', 'c'], ['a', 'b', 'c'], 'a', 2)).toBe(3);
    expect(A.fullIndex(['x', 'y'], [], undefined, 0)).toBe(2);
    expect(A.fullIndex(['a', 'x'], ['a'], undefined, 5)).toBe(1);
  });

  it('mapShown: Karte und Sheet landen neben dem sichtbaren Nachbarn; Spalte „Alle verschieben“ nur sichtbare Karten', () => {
    const { ws, shown } = board();
    expect(A.mapShown(ws, shown, { type: 'cardMove', view: 's2', note: 'n6', col: 'c1', index: 1 })[0].index).toBe(1);
    expect(A.mapShown(ws, shown, { type: 'cardMove', view: 's2', note: 'n4', col: 'c1', index: 1 })[0].index).toBe(2);
    expect(A.mapShown(ws, shown, { type: 'sheetShift', view: 's2', note: 'n6', by: -1 })[0].by).toBe(-2);
    const all = A.mapShown(ws, shown, { type: 'colMoveAll', view: 's2', col: 'c1', to: 'c2' });
    expect(all.map((x) => [x.type, (x as Record<string, unknown>).note])).toEqual([['cardMove', 'n4'], ['cardMove', 'n6']]);
    expect(A.mapShown(ws, ws, { type: 'colMoveAll', view: 's2', col: 'c1', to: 'c2' })).toHaveLength(1);
  });

  it('Pad mit ruhenden Sheets: Schließen nimmt nur die sichtbaren, Rückgängig legt sie zurück', () => {
    const { ws, shown } = board();
    const [close] = A.mapShown(ws, shown, { type: 'padClose', id: 'pad2' });
    expect(close).toEqual({ type: 'padCloseSheet', id: 'pad2', sheet: 's2' });
    const u = Pd.padUndoOf(shown, 'pad2')!;
    const after = Pd.closeSheet(ws, 'pad2', 's2');
    expect(after.pads?.[0].sheets).toEqual(['s1']);
    expect(Pd.restorePad(after, u).pads?.[0]).toMatchObject({ sheets: ['s2', 's1'], active: 's2' });
    expect(A.mapShown(ws, shown, { type: 'padMoveSheet', id: 'pad2', sheet: 's2', to: 0 })[0].to).toBe(0);
  });
});
