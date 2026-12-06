import { describe, expect, it } from 'vitest';
import * as Cm from './comments';
import * as Ps from './persons';
import * as Mb from './mailbox';
import * as Pl from './pruefliste';
import { createNote, noteById, updateNote } from './notes';
import { addProject } from './projects';
import { defaultWorkspace } from './workspace';
import { mentionPersons } from './mentionScope';
import { tipPlace } from './tipPlace';

const mk = () => {
  let ws = defaultWorkspace();
  ws = { ...ws, profile: { ...(ws.profile ?? {}), name: 'Enrico' } } as any;
  ws = Ps.addPerson(ws, 'Enrico', 'person', { me: true })!.ws;
  return ws;
};

describe('V310 Namensvorschläge folgen dem Projekt-Filter', () => {
  const setup = () => {
    let ws = mk();
    const a = Ps.addPerson(ws, 'Anna', 'person')!;
    ws = a.ws;
    const b = Ps.addPerson(ws, 'Bernd', 'person')!;
    ws = b.ws;
    const pr = addProject(ws, 'E-Sources')!;
    ws = pr.ws;
    ws = createNote(ws, { title: 'Karte', project: pr.id, assignee: a.id } as any, { id: 'k1' }).ws;
    return { ws, anna: a.id, bernd: b.id, pid: pr.id };
  };
  it('ohne Filter: alle Personen samt Claude', () => {
    const { ws } = setup();
    const names = mentionPersons(ws, undefined).map((p) => p.name);
    for (const n of ['Anna', 'Bernd', 'Claude']) expect(names).toContain(n);
  });
  it('mit Filter: nur Personen des Projekts – ich und Claude immer', () => {
    const { ws, pid } = setup();
    const names = mentionPersons(ws, pid).map((p) => p.name);
    expect(names).toContain('Anna');
    expect(names).not.toContain('Bernd');
    expect(names[0]).toBe('Enrico');
    expect(names.at(-1)).toBe('Claude');
    expect(names.filter((n) => n === 'Claude')).toHaveLength(1);
  });
  it('unbekanntes Projekt: wie ohne Filter', () => {
    const { ws } = setup();
    expect(mentionPersons(ws, 'weg').map((p) => p.name)).toContain('Bernd');
  });
});

describe('V310 Tooltip bleibt im Fenster', () => {
  it('oben genug Platz: darüber', () => {
    expect(tipPlace(300, 320, 40, 768)).toEqual({ below: false, y: 294 });
  });
  it('oben zu wenig Platz (hoher Tooltip in der Kopfleiste): darunter', () => {
    expect(tipPlace(62, 84, 90, 768)).toEqual({ below: true, y: 90 });
  });
  it('unten zu wenig Platz: wieder darüber', () => {
    expect(tipPlace(700, 740, 60, 768, true)).toEqual({ below: false, y: 694 });
  });
  it('passt nirgends: Seite mit mehr Platz, Oberkante im Fenster', () => {
    const r = tipPlace(100, 120, 700, 768);
    expect(r.below).toBe(true);
    expect(r.y).toBeGreaterThanOrEqual(4);
    expect(r.y + 700).toBeLessThanOrEqual(764);
  });
});

describe('V310 Briefkasten: Notiztext mit Abhaken', () => {
  it('Antwort mit Schlüssel und „abhaken“ erledigt den Absatz und hakt ab', () => {
    let ws = mk();
    ws = createNote(ws, { title: '3. Seite mit dem Stern merken' }, { id: 'pruef-3' }).ws;
    ws = updateNote(ws, 'pruef-3', { text: '# 3. Seite mit dem Stern merken\n\n**Erwartet:** x\n\n@claude Sieht so aus als ob das klappt...\n![Bild](data:image/png;base64,AAA)' });
    const c = Ps.claudeOf(ws);
    const key = Mb.outboxFor(ws, c, 'V310').offen.find((o) => o.art === 'Notiztext')!.kommentar;
    ws = Mb.applyReplies(ws, Mb.parseReplies(ws, { von: 'Claude', antworten: [{ id: 'v310-1', aufgabe: 'pruef-3', kommentar: key, text: '@Enrico Abgehakt.', erledigt: true, abhaken: true }] }, c)).ws;
    expect(noteById(ws, 'pruef-3')!.state).toBe('done');
    expect(Mb.outboxFor(ws, c, 'V310').offen).toHaveLength(0);
    expect(Mb.openFor(ws, c)).toHaveLength(0);
    // der alte Eintrag aus der Datei kommt nicht als „fremd“ zurück (Fehler bis V309)
    const prev = { offen: [{ art: 'Notiztext', aufgabe: 'pruef-3', titel: 't', kommentar: key, von: 'Enrico', zeit: '2026-12-06T11:48:12.781Z', text: '@claude …' }] };
    expect(Mb.keepForeign(ws, Mb.outboxFor(ws, c, 'V310'), prev).offen).toHaveLength(0);
  });
  it('Notiztext aus einem anderen Stand (Notiz oder Absatz unbekannt) bleibt stehen', () => {
    const ws = mk();
    const c = Ps.claudeOf(ws);
    const prev = { offen: [{ art: 'Notiztext', aufgabe: 'pruef-9', titel: 't', kommentar: 'text-pn-claude-abc', von: 'Enrico', zeit: 'x', text: '@claude' }] };
    expect(Mb.keepForeign(ws, Mb.outboxFor(ws, c, 'V310'), prev).offen).toHaveLength(1);
  });
});

describe('V310 Prüfliste', () => {
  it('Punkt 4: Alt/⌥+N legt die Notiz sofort an, alter Wortlaut zieht nach', () => {
    const p4 = Pl.PRUEFLISTE.find((p) => p.nr === 4)!;
    // V311: Punkt 4 nennt jetzt den Knopf „+ Notiz“; der V310-Wortlaut steht in PRUEF_ALT
    expect(Pl.PRUEF_ALT[4].some((p) => p.erwartet.includes('ohne Umweg'))).toBe(true);
    expect(p4.schritte.join(' ')).toContain('+ Notiz');
    expect(Pl.PRUEF_REV).toBeGreaterThanOrEqual(7);
  });
  it('neue Punkte 154–157 am Ende', () => {
    const neu = Pl.PRUEFLISTE.slice(153, 157);
    expect(neu.map((p) => p.nr)).toEqual([154, 155, 156, 157]);
    for (const p of neu) expect(p.schritte.length > 0 && p.erwartet.length > 10).toBe(true);
  });
  void Cm;
});
