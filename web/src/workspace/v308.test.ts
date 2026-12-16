import { describe, expect, it } from 'vitest';
import * as Cm from './comments';
import * as Ps from './persons';
import * as Mb from './mailbox';
import { createNote } from './notes';
import { defaultWorkspace } from './workspace';

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

const mk = () => {
  let ws = defaultWorkspace();
  ws = { ...ws, profile: { ...(ws.profile ?? {}), name: 'Enrico' } } as any;
  ws = createNote(ws, { title: '5. Notiz im schmalen Pad' }, { id: 'pruef-5' }).ws;
  ws = createNote(ws, { title: 'Einkauf' }, { id: 'n1' }).ws;
  ws = Ps.addPerson(ws, 'Enrico', 'person', { me: true })!.ws;
  return ws;
};
const claude = (ws: any) => Ps.claudeOf(ws);

describe('V308 Kommentare an Prüfpunkten gehen immer an Claude', () => {
  it('Kommentar ohne @Claude an einem Prüfpunkt steht im Briefkasten (Art „Prüfliste“)', () => {
    let ws = mk();
    ws = Cm.addComment(ws, 'pruef-5', 'Die Details klappen nicht auf', { by: 'Enrico', now: 1000 })!.ws;
    const out = Mb.outboxFor(ws, claude(ws), 'V308', 2000);
    expect(out.offen).toHaveLength(1);
    expect(out.offen[0]).toMatchObject({ art: 'Prüfliste', aufgabe: 'pruef-5', von: 'Enrico', text: 'Die Details klappen nicht auf' });
  });
  it('Kommentare an anderen Aufgaben nur mit @Claude; Claudes eigene nie; doppelt nur einmal', () => {
    let ws = mk();
    ws = Cm.addComment(ws, 'n1', 'Milch kaufen', { by: 'Enrico', now: 1 })!.ws;
    ws = Cm.addComment(ws, 'pruef-5', '@Enrico Antwort', { by: 'Claude', as: Ps.CLAUDE_ID, now: 2 })!.ws;
    ws = Cm.addComment(ws, 'pruef-5', '@Claude bitte prüfen', { by: 'Enrico', now: 3 })!.ws;
    const out = Mb.outboxFor(ws, claude(ws), 'V308', 9);
    expect(out.offen.map((x) => [x.art, x.text])).toEqual([['Erwähnung', '@Claude bitte prüfen']]);
  });
  it('erledigt durch Claude → fällt weg', () => {
    let ws = mk();
    const r = Cm.addComment(ws, 'pruef-5', 'geht nicht', { by: 'Enrico', now: 5 })!;
    ws = Cm.setCommentDone(r.ws, 'pruef-5', r.cid, Ps.CLAUDE_ID, true, 6);
    expect(Mb.outboxFor(ws, claude(ws), 'V308').offen).toEqual([]);
  });
  it('die Glocke schreibt neu, sobald ein Prüfpunkt-Kommentar dazukommt', async () => {
    expect(await src('components/NewsBell.tsx')).toContain('Mb.openFor(ws, p)');
  });
});

describe('V308 Kein Fenster löscht, was es nicht kennt', () => {
  it('fremde Einträge bleiben, bekannte entscheidet der eigene Stand', () => {
    let ws = mk();
    const r = Cm.addComment(ws, 'pruef-5', 'kenne ich', { by: 'Enrico', now: 5 })!;
    ws = Cm.setCommentDone(r.ws, 'pruef-5', r.cid, Ps.CLAUDE_ID, true, 6);
    const prev = { offen: [
      { art: 'Prüfliste', aufgabe: 'pruef-7', titel: '7.', kommentar: 'c-fremd', von: 'Enrico', zeit: '2026-12-06T11:00:00.000Z', text: 'aus dem anderen Fenster' },
      { art: 'Prüfliste', aufgabe: 'pruef-5', titel: '5.', kommentar: r.cid, von: 'Enrico', zeit: '2026-12-06T10:00:00.000Z', text: 'kenne ich' },
    ] };
    // A353: fester Zeitpunkt – mit der echten Uhr fiel der fremde Eintrag nach FOREIGN_KEEP_DAYS weg (Lauf 420 rot)
    const now = Date.parse('2026-12-06T12:00:00.000Z');
    const out = Mb.keepForeign(ws, Mb.outboxFor(ws, claude(ws), 'V308', now), prev);
    expect(out.offen.map((x) => x.kommentar)).toEqual(['c-fremd']);
    expect(Mb.keepForeign(ws, Mb.outboxFor(ws, claude(ws), 'V308'), null).offen).toEqual([]);
  });
  it('Merker überlebt das Neuladen des Moduls', async () => {
    expect(await src('workspace/mailbox.ts')).toContain('__esMailOut');
  });
});

describe('V308 „@ich“ zählt nur für mich', () => {
  it('„@Enrico“ an einer anderen Aufgabe landet nicht bei Claude, aber bei mir', () => {
    let ws = mk();
    ws = Cm.addComment(ws, 'n1', '@Enrico test Kommentaranzeige', { by: 'Enrico', now: 1 })!.ws;
    expect(Cm.mentionsFor(ws, Ps.CLAUDE_ID, { open: true })).toEqual([]);
    expect(Cm.mentionsFor(ws, Ps.meId(ws), { name: 'Enrico', own: true, open: true })).toHaveLength(1);
  });
});

describe('V308 Starttour zum Prüfen zurückholen', () => {
  it('Zahnrad › Touren: „Starttour beim nächsten Laden zeigen“ setzt den Merker zurück und schaltet „automatisch“ ein', async () => {
    const a = await src('App.tsx');
    expect(a).toContain("setTourSeen(false, 'start');");
    expect(a).toContain('{MENU_TEXT.tourAgain}');
    expect(a).toContain('if (!autoTours) (setToursAuto(true), setAutoTours(true));');
  });
  it('Prüfpunkt 1 nennt den Weg; alte Fassungen ziehen nach (Stand 6)', async () => {
    const Pl = await import('./pruefliste');
    expect(Pl.PRUEFLISTE[0].schritte.join(' ')).toContain('„Starttour beim nächsten Laden zeigen“');
    expect(Pl.PRUEF_REV).toBeGreaterThanOrEqual(6); // V310: 7
    expect(Pl.PRUEF_ALT[1].length).toBe(2);
    let ws = defaultWorkspace();
    ws = Pl.seedPruefliste(ws, { view: false, nrs: [], rev: 5 }, [Pl.PRUEF_ALT[1][0]]).ws;
    ws = Cm.addComment(ws, 'pruef-1', '@Claude Die Starttour erscheint weiterhin nicht', { by: 'Enrico', now: 1 })!.ws;
    const r = Pl.seedPruefliste(ws, { view: true, nrs: [1], rev: 5 });
    const n = r.ws.notes!.find((x) => x.id === 'pruef-1')!;
    expect(n.text).toBe(Pl.pruefText(Pl.PRUEFLISTE[0]));
    expect(Cm.commentsOf(n)).toHaveLength(1);
  });
});

describe('V308 Prüfpunkte', () => {
  it('144–146', async () => {
    const Pl = await import('./pruefliste');
    const neu = Pl.PRUEFLISTE.slice(143, 146);
    expect(neu.map((p) => p.nr)).toEqual([144, 145, 146]);
    for (const p of neu) expect(p.erwartet.length).toBeGreaterThan(40);
  });
});
