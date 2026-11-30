import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import * as W from './workspace';
import * as Sp from './sampleProject';
import * as Tf from './tableFiles';
import * as Pj from './projects';
import { ganttOf } from './gantt';
import * as No from './notes';
import * as Sc from './sprints';

const cg = (): Workspace => Sp.addSampleProject({ ...W.defaultWorkspace(), notes: [] } as Workspace, 5);
const day = '2026-11-27';

describe('V141 F-230 F7 CSV/Excel und iCal', () => {
  it('Vorgänger wie MS Project lesen und schreiben', () => {
    expect(Tf.parsePreds('3;5AA+2 Tage, 7FS-1')).toEqual([
      { nr: 3, rel: 'EA', lag: 0 },
      { nr: 5, rel: 'AA', lag: 2 },
      { nr: 7, rel: 'EA', lag: -1 },
    ]);
    expect(Tf.parseDay('Mo 26.01.27')).toBe('2027-01-26');
    expect(Tf.parseDay('1/26/2027')).toBe('2027-01-26');
  });

  it('CSV: Kopf wie MS Project, BOM und Semikolon; Rundlauf ergibt dieselben Vorgänge und dasselbe Ende', () => {
    const ws = cg();
    const csv = Tf.exportCsv(ws, Sp.SAMPLE_PROJECT, { today: day });
    expect(csv.startsWith('﻿Nr.;PSP-Code;Name;')).toBe(true);
    const rows = Tf.parseCsv(csv);
    const g = ganttOf(ws, Sp.SAMPLE_PROJECT, day);
    expect(rows.length).toBe(g.rows.length + 1);
    const r = Tf.importCsv(ws, csv, { name: 'ColorGentlemen.csv', now: 9 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(Pj.projectById(r.ws, r.project)!.name).toBe('ColorGentlemen (Import)');
    expect(r.tasks).toBe(g.rows.length);
    expect(r.links).toBeGreaterThan(0);
    const g2 = ganttOf(r.ws, r.project, day);
    expect(g2.rows.map((x) => x.node.title)).toEqual(g.rows.map((x) => x.node.title));
    expect(g2.end).toBe(g.end);
  });

  it('CSV aus Excel/MS Project englisch (Komma, Anführungszeichen, Wochen, Ressourcen)', () => {
    const csv = 'Task Name,Duration,Start,Finish,Predecessors,Resource Names,Outline Level\n"Planung, grob",1 wk,1/4/2027,1/8/2027,,Anna,1\nUmsetzen,3 days,1/11/2027,1/13/2027,1,"Anna,Ben",1\nFertig,0 days,1/13/2027,1/13/2027,2,,1\n';
    const r = Tf.importCsv(W.defaultWorkspace(), csv, { name: 'plan.csv' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const ns = (r.ws.notes ?? []).filter((n) => n.project === r.project);
    expect(ns.map((n) => n.title)).toEqual(['Planung, grob', 'Umsetzen', 'Fertig']);
    expect(ns[0].duration).toBe(5);
    expect(ns[2].milestone).toBe(true);
    expect(ns[1].after).toEqual([{ id: ns[0].id, rel: 'EA' }]);
    expect(ns[1].use!.length).toBe(2);
    expect(r.persons).toBe(2);
    expect(Tf.importCsv(W.defaultWorkspace(), 'a;b\n1;2\n')).toEqual({ ok: false, error: 'noName' });
  });

  it('iCal: ein Termin je Vorgang; Rundlauf mit gleichen Titeln und Terminen', () => {
    const ws = cg();
    const ics = Tf.exportIcs(ws, Sp.SAMPLE_PROJECT, { today: day, now: 0 });
    expect(Tf.isIcs(ics)).toBe(true);
    expect(ics.split('\r\n').every((l) => l.length <= 75)).toBe(true);
    const g = ganttOf(ws, Sp.SAMPLE_PROJECT, day);
    const tasks = g.rows.filter((x) => x.planned && !x.node.summary);
    expect((ics.match(/BEGIN:VEVENT/g) ?? []).length).toBe(tasks.length);
    const r = Tf.importIcs(ws, ics, { now: 9 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.tasks).toBe(tasks.length);
    const ns = (r.ws.notes ?? []).filter((n) => n.project === r.project);
    expect(ns.filter((n) => n.milestone).length).toBe(tasks.filter((x) => x.node.milestone).length);
    const g2 = ganttOf(r.ws, r.project, day);
    expect(g2.start).toBe(g.start);
    expect(Tf.importIcs(ws, 'kein Kalender')).toEqual({ ok: false, error: 'ics' });
  });
});

describe('V148 CSV-Import: gleichnamige Personen mit Rückfrage', () => {
  const csv = 'Task Name,Duration,Resource Names\nA,1 day,Anna\nB,1 day,"Anna,Ben"\n';
  it('meldet vorhandene Namen einmal und führt nur die gewählten zusammen', () => {
    const r0 = Tf.importCsv(W.defaultWorkspace(), csv, { name: 'erst.csv' });
    if (!r0.ok) throw new Error('import');
    const ws = r0.ws;
    expect(Tf.csvNameClashes(ws, csv)).toEqual(['Anna', 'Ben']);
    const r = Tf.importCsv(ws, csv, { name: 'zwei.csv', merge: ['anna'] });
    if (!r.ok) throw new Error('import');
    const names = (r.ws.persons ?? []).map((p) => p.name);
    expect(names.filter((n) => n === 'Anna').length).toBe(1);
    expect(names.includes('Ben (Import)')).toBe(true);
    expect(r.persons).toBe(1);
    // „Ben (Import)“ ist in beiden Zeilen dieselbe Person
    const ns = (r.ws.notes ?? []).filter((n) => n.project === r.project);
    const ben = (r.ws.persons ?? []).find((p) => p.name === 'Ben (Import)')!.id;
    expect(ns[1].use!.some((u) => u.person === ben)).toBe(true);
    // ohne Angabe wie bisher: alles zusammen
    const all = Tf.importCsv(ws, csv);
    expect(all.ok && all.persons).toBe(0);
  });
});

/** V208 (F-209): CSV-Exporte von Asana, Jira, Planner und Todoist. */
describe('V208 F-209 weitere Dienste über CSV', () => {
  const empty = (): Workspace => ({ ...W.defaultWorkspace(), notes: [] }) as Workspace;
  const tasks = (ws: Workspace, pid: string) => (ws.notes ?? []).filter((n) => n.project === pid);
  it('Asana: Abschnitte werden Sammelvorgänge, erledigt, Tags, Person', () => {
    const csv = [
      'Task ID,Created At,Completed At,Last Modified,Name,Section/Column,Assignee,Assignee Email,Start Date,Due Date,Tags,Notes',
      '1,2026-11-01,2026-11-20,2026-11-20,Konzept schreiben,Planung,Anna Berg,a@b.de,2026-11-02,2026-11-10,"wichtig,doku",Erste Fassung',
      '2,2026-11-01,,2026-11-21,Termine abstimmen,Planung,,,,2026-12-04,,',
      '3,2026-11-02,,2026-11-22,Bühne bauen,Umsetzung,Ben Ohl,,,,,',
    ].join('\n');
    const r = Tf.importCsv(empty(), csv, { name: 'asana.csv', now: 5 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const all = tasks(r.ws, r.project);
    expect(all.map((n) => n.title)).toEqual(['Planung', 'Konzept schreiben', 'Termine abstimmen', 'Umsetzung', 'Bühne bauen']);
    const plan = all[0];
    expect(all[1].parent).toBe(plan.id);
    expect(all[1].state).toBe('done');
    expect(all[1].tags).toEqual(['wichtig', 'doku']);
    expect(all[1].text).toBe('Erste Fassung');
    expect(all[2].due).toBe('2026-12-04');
    expect(r.persons).toBe(2);
    expect(Pj.projectById(r.ws, r.project)?.name).toBe('asana');
  });
  it('Jira: Summary, Status, mehrere Labels-Spalten', () => {
    const csv = [
      'Summary,Issue key,Issue Type,Status,Assignee,Labels,Labels,Description',
      'Login reparieren,ES-1,Bug,In Progress,Cara Dee,web,dringend,Fehler beim Anmelden',
      'Release vorbereiten,ES-2,Task,Done,,,,',
      'Doku,ES-3,Task,To Do,,,,',
    ].join('\n');
    const r = Tf.importCsv(empty(), csv, { now: 5 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const all = tasks(r.ws, r.project);
    expect(all.map((n) => n.state)).toEqual(['doing', 'done', 'open']);
    expect(all[0].tags).toEqual(['web', 'dringend']);
  });
  it('Planner (deutsch und englisch): Bucket, Status als Text', () => {
    const de = ['Aufgaben-ID;Aufgabenname;Bucketname;Status;Zugewiesen an;Startdatum;Fälligkeitsdatum;Bezeichnungen;Beschreibung', 'x1;Flyer drucken;Werbung;Abgeschlossen;Dana Ott;01.12.2026;03.12.2026;Druck;', 'x2;Stand buchen;Werbung;Nicht begonnen;;;;;'].join('\n');
    const a = Tf.importCsv(empty(), de, { now: 5 });
    expect(a.ok && tasks(a.ws, a.project).map((n) => `${n.title}:${n.state}`)).toEqual(['Werbung:open', 'Flyer drucken:done', 'Stand buchen:open']);
    const en = ['Task ID,Task Name,Bucket Name,Progress,Assigned To,Due Date', 'y1,Plakat,Werbung,In progress,,12/4/2026'].join('\n');
    const b = Tf.importCsv(empty(), en, { now: 5 });
    expect(b.ok && tasks(b.ws, b.project).map((n) => `${n.title}:${n.state}:${n.due ?? ''}`)).toEqual(['Werbung:open:', 'Plakat:doing:2026-12-04']);
  });
  it('Todoist: nur Aufgaben, Abschnitte und Einrückung', () => {
    const csv = [
      'TYPE,CONTENT,DESCRIPTION,PRIORITY,INDENT,AUTHOR,RESPONSIBLE,DATE,DATE_LANG,TIMEZONE',
      'task,Einkaufen,,4,1,Ich,,2026-12-02,de,Europe/Berlin',
      'section,Projekt,,,,,,,,',
      'task,Angebot schreiben,,1,1,Ich,,,de,',
      'task,Preise prüfen,,1,2,Ich,,,de,',
      'note,Nur ein Kommentar,,,,,,,,',
    ].join('\n');
    const r = Tf.importCsv(empty(), csv, { now: 5 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const all = tasks(r.ws, r.project);
    expect(all.map((n) => n.title)).toEqual(['Einkaufen', 'Projekt', 'Angebot schreiben', 'Preise prüfen']);
    expect(all[2].parent).toBe(all[1].id);
    expect(all[3].parent).toBe(all[2].id);
    expect(all[0].due).toBe('2026-12-02');
    expect(r.skipped).toBe(1);
  });
  it('MS-Project-CSV bleibt wie bisher (keine Gruppen)', () => {
    const ws = cg();
    const csv = Tf.exportCsv(ws, Sp.SAMPLE_PROJECT, { today: day });
    const r = Tf.importCsv(empty(), csv, { now: 5 });
    expect(r.ok && r.tasks).toBe(ganttOf(ws, Sp.SAMPLE_PROJECT, day).rows.length);
  });
});

describe('V209 F-209 Export für Asana und Jira, Eltern-Verweise beim Import', () => {
  const empty = (): Workspace => ({ ...W.defaultWorkspace(), notes: [] }) as Workspace;
  const tasks = (ws: Workspace, pid: string) => (ws.notes ?? []).filter((n) => n.project === pid);
  it('Asana: Kopf, Abschnitte statt oberster Sammelvorgänge, Rundlauf', () => {
    const ws = cg();
    const csv = Tf.exportAsanaCsv(ws, Sp.SAMPLE_PROJECT, { today: day });
    const rows = Tf.parseCsv(csv);
    expect(rows[0]).toEqual(Tf.ASANA_HEAD);
    const g = ganttOf(ws, Sp.SAMPLE_PROJECT, day);
    const top = g.rows.filter((r) => r.node.depth === 0 && r.node.summary).length;
    expect(rows.length - 1).toBe(g.rows.length - top);
    expect(rows.slice(1).every((r) => /^\d{4}-\d{2}-\d{2}$/.test(r[6]))).toBe(true);
    const back = Tf.importCsv(empty(), csv, { now: 5 });
    expect(back.ok && back.tasks).toBe(g.rows.length);
  });
  it('Jira: Epic/Task/Sub-task mit Parent Id, Status, Labels ohne Leerzeichen', () => {
    const ws = cg();
    const csv = Tf.exportJiraCsv(ws, Sp.SAMPLE_PROJECT, { today: day });
    const rows = Tf.parseCsv(csv);
    expect(rows[0].slice(0, 9)).toEqual(['Issue Id', 'Parent Id', 'Issue Type', 'Summary', 'Description', 'Assignee', 'Status', 'Start date', 'Due date']);
    const ids = new Set(rows.slice(1).map((r) => r[0]));
    for (const r of rows.slice(1)) {
      if (r[1]) expect(ids.has(r[1])).toBe(true);
      expect(['Epic', 'Task', 'Sub-task']).toContain(r[2]);
      expect(['To Do', 'In Progress', 'Done']).toContain(r[6]);
      for (const l of r.slice(9)) expect(/\s/.test(l)).toBe(false);
    }
    const g = ganttOf(ws, Sp.SAMPLE_PROJECT, day);
    const back = Tf.importCsv(empty(), csv, { now: 5 });
    expect(back.ok && back.tasks).toBe(g.rows.length);
  });
  it('Import: Jira „Parent id“ und Asana „Parent task“ bauen die Gliederung', () => {
    const jira = ['Issue key,Issue id,Parent id,Summary,Issue Type', 'ES-1,100,,Release,Epic', 'ES-2,101,100,Login,Story', 'ES-3,102,101,Formular,Sub-task', 'ES-4,103,,Einzeln,Task'].join('\n');
    const a = Tf.importCsv(empty(), jira, { now: 5 });
    expect(a.ok).toBe(true);
    if (!a.ok) return;
    const all = tasks(a.ws, a.project);
    const by = (t: string) => all.find((n) => n.title === t)!;
    expect(all.map((n) => n.title)).toEqual(['Release', 'Login', 'Formular', 'Einzeln']);
    expect(by('Login').parent).toBe(by('Release').id);
    expect(by('Formular').parent).toBe(by('Login').id);
    expect(by('Einzeln').parent).toBeUndefined();
    const asana = ['Task ID,Name,Section/Column,Parent task', '1,Website,Planung,', '2,Texte,,Website', '3,Bilder,,Website', '4,Druck,Umsetzung,'].join('\n');
    const b = Tf.importCsv(empty(), asana, { now: 5 });
    expect(b.ok && tasks(b.ws, b.project).map((n) => n.title)).toEqual(['Planung', 'Website', 'Texte', 'Bilder', 'Umsetzung', 'Druck']);
    if (!b.ok) return;
    const bl = tasks(b.ws, b.project);
    expect(bl[2].parent).toBe(bl[1].id);
    expect(bl[1].parent).toBe(bl[0].id);
  });
  it('Import: Eltern-Verweise im Kreis werden Wurzeln', () => {
    const csv = ['Issue id,Parent id,Summary', '1,2,A', '2,1,B'].join('\n');
    const r = Tf.importCsv(empty(), csv, { now: 5 });
    expect(r.ok && r.tasks).toBe(2);
  });
});

describe('V213 (F-104): Jira-CSV mit Sprint und Story Points', () => {
  const empty = (): Workspace => ({ ...W.defaultWorkspace(), notes: [] }) as Workspace;
  const tasks = (ws: Workspace, pid: string) => (ws.notes ?? []).filter((n) => n.project === pid);
  it('Export schreibt „Sprint“ und „Story Points“ nur bei Scrum-Daten; Import legt Sprints an und setzt Points', () => {
    const pr = Pj.addProject(empty(), 'Scrum', {}, 1)!;
    let ws = Pj.editProject(pr.ws, pr.id, { charter: { model: 'agile' } }, 1);
    const plain = Tf.exportJiraCsv(ws, pr.id, { today: '2026-11-30' });
    expect(plain.split('\r\n')[0].includes('Sprint')).toBe(false);
    const a = No.createNote(ws, { title: 'Login', project: pr.id }, { now: 1 });
    const b = No.createNote(a.ws, { title: 'Formular', project: pr.id }, { now: 1 });
    const s = Sc.addSprint(b.ws, pr.id, { makeId: () => 'sx', today: '2026-11-30' })!;
    ws = Sc.setStoryPoints(Sc.setNoteSprint(s.ws, a.id, 'sx'), a.id, 5);
    ws = Sc.setStoryPoints(ws, b.id, 3);
    const csv = Tf.exportJiraCsv(ws, pr.id, { today: '2026-11-30' });
    const lines = Tf.parseCsv(csv);
    const head = lines[0];
    expect(head.slice(9, 11)).toEqual(['Sprint', 'Story Points']);
    const row = (t: string) => lines.find((l) => l[3] === t)!;
    expect(row('Login').slice(9, 11)).toEqual(['Sprint 1', '5']);
    expect(row('Formular').slice(9, 11)).toEqual(['', '3']);
    const back = Tf.importCsv(empty(), csv, { now: 5 });
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    const p = Pj.projectById(back.ws, back.project)!;
    expect(p.sprints?.map((x) => [x.name, x.state])).toEqual([['Sprint 1', 'planned']]);
    expect(p.charter?.model).toBe('hybrid');
    const by = (t: string) => tasks(back.ws, back.project).find((n) => n.title === t)!;
    expect([by('Login').sprint, by('Login').storyPoints]).toEqual([p.sprints![0].id, 5]);
    expect([by('Formular').sprint, by('Formular').storyPoints]).toEqual([undefined, 3]);
  });
  it('Jira „Story point estimate“ und mehrere Sprints einer Story (der letzte zählt)', () => {
    const csv = ['Summary,Sprint,Story point estimate', 'A,"Sprint 1, Sprint 2",8', 'B,Sprint 2,x', 'C,,'].join('\n');
    const r = Tf.importCsv(empty(), csv, { now: 5 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const p = Pj.projectById(r.ws, r.project)!;
    expect(p.sprints?.map((x) => x.name)).toEqual(['Sprint 2']);
    const by = (t: string) => tasks(r.ws, r.project).find((n) => n.title === t)!;
    expect(by('A').storyPoints).toBe(8);
    expect(by('B').storyPoints).toBeUndefined();
    expect(by('C').sprint).toBeUndefined();
  });
});
