import { describe, expect, it } from 'vitest';
import * as Pl from './pruefliste';
import { PORTAL_HEAD_TEXT, EXPLAIN_TEXT } from './terms';
import { EN } from './terms.en';
import { EXPLAIN } from './explain';
import { APP_VERSION } from './feedback';
import * as Ps from './persons';
import { scopedPick } from './mentionScope';
import { createNote } from './notes';
import { addProject } from './projects';
import { defaultWorkspace } from './workspace';

/** V311 (Enrico 13:29 an Prüfpunkt 4 „Mach erstmal einen Button fertig“): „+ Notiz“ im Portal-Kopf. */
describe('V311 Knopf „+ Notiz“ im Portal-Kopf', () => {
  it('Texte de/en mit Wort, Name und Tooltip (Alt/⌥+N genannt)', () => {
    expect(PORTAL_HEAD_TEXT.newNoteWord).toBe('+ Notiz');
    expect(PORTAL_HEAD_TEXT.newNote).toBe('Neue Notiz zu dieser Seite');
    expect(PORTAL_HEAD_TEXT.newNoteTitle).toContain('Alt/⌥+N');
    const en = (EN as any).PORTAL_HEAD_TEXT;
    expect(en.newNoteWord).toBe('+ Note');
    expect(en.newNoteTitle).toContain('Alt/⌥+N');
  });
  it('Erklär-Modus kennt den Knopf', () => {
    expect(EXPLAIN.some((e: any) => e.id === 'winNewNote' && e.sel === '.win__newnote')).toBe(true);
    expect(JSON.stringify(EXPLAIN_TEXT)).toContain('"winNewNote"');
    expect(JSON.stringify(EN)).toContain('"winNewNote"');
  });
  it('Version ab V311', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(311));
});

describe('V311 Prüfliste', () => {
  it('Punkt 4 nennt den Knopf, alter Wortlaut zieht nach (Stand 8)', () => {
    const p4 = Pl.PRUEFLISTE.find((p) => p.nr === 4)!;
    expect(p4.schritte.join(' ')).toContain('„+ Notiz“');
    expect(Pl.PRUEF_ALT[4]).toHaveLength(2);
    expect(Pl.PRUEF_REV).toBeGreaterThanOrEqual(8); // V313: 9
  });
  it('neue Punkte 158–161 am Ende', () => {
    const neu = Pl.PRUEFLISTE.slice(157, 161);
    expect(neu.map((p) => p.nr)).toEqual([158, 159, 160, 161]);
    for (const p of neu) expect(p.schritte.length > 0 && p.erwartet.length > 10).toBe(true);
  });
});

describe('V311 „Zuständig“ folgt dem Projekt-Filter (Vorschlag e)', () => {
  const setup = () => {
    let ws = defaultWorkspace();
    ws = { ...ws, profile: { ...(ws.profile ?? {}), name: 'Enrico' } } as any;
    ws = Ps.addPerson(ws, 'Enrico', 'person', { me: true })!.ws;
    const a = Ps.addPerson(ws, 'Anna', 'person')!;
    ws = a.ws;
    const b = Ps.addPerson(ws, 'Bernd', 'person')!;
    ws = b.ws;
    const pr = addProject(ws, 'E-Sources')!;
    ws = pr.ws;
    ws = createNote(ws, { title: 'Karte', project: pr.id, assignee: a.id } as any, { id: 'k1' }).ws;
    return { ws, pid: pr.id };
  };
  it('mit Filter: Projektpersonen zuerst, Bernd unter „Weitere Personen“', () => {
    const { ws, pid } = setup();
    const r = scopedPick(ws, Ps.findPersons(ws, ''), pid);
    expect(r.first.map((p) => p.name)).toContain('Anna');
    expect(r.first.map((p) => p.name)).not.toContain('Bernd');
    expect(r.rest.map((p) => p.name)).toContain('Bernd');
  });
  it('ohne Filter: eine Liste', () => {
    const { ws } = setup();
    const all = Ps.findPersons(ws, '');
    const r = scopedPick(ws, all, undefined);
    expect(r.rest).toHaveLength(0);
    expect(r.first).toHaveLength(all.length);
  });
  it('Suche trifft nur Fremde: keine Trennung', () => {
    const { ws, pid } = setup();
    const r = scopedPick(ws, Ps.findPersons(ws, 'Bern'), pid);
    expect(r.rest).toHaveLength(0);
    expect(r.first.map((p) => p.name)).toEqual(['Bernd']);
  });
});
