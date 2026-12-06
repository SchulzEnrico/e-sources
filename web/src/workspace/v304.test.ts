import { describe, expect, it } from 'vitest';
import * as Cm from './comments';
import * as No from './notes';
import * as Ps from './persons';
import * as Mb from './mailbox';
import * as CS from './commentSeen';
import * as LG from './loadGuard';
import { createNote } from './notes';
import { defaultWorkspace } from './workspace';
import { unionTrail } from './staleMerge';
import { shrinks } from './useGistSync';
import { PRUEFLISTE } from './pruefliste';
import { MAIL_TEXT, PERSON_TEXT } from './terms';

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
  ws = createNote(ws, { title: 'Aufgabe' }, { id: 'n1' }).ws;
  ws = Ps.addPerson(ws, 'Enrico', 'person', { me: true })!.ws;
  ws = Ps.addPerson(ws, 'Maik')!.ws;
  return ws;
};

describe('V304 C4: Claude als Person', () => {
  it('immer da (gedacht), Art Assistent, am Ende der Liste, erwähnbar', () => {
    const ws = mk();
    const c = Ps.claudeOf(ws);
    expect(c).toMatchObject({ id: Ps.CLAUDE_ID, name: 'Claude', kind: 'assistant' });
    expect(Ps.personList(ws).at(-1)!.id).toBe(Ps.CLAUDE_ID);
    expect(Cm.mentionsIn(ws, 'Bitte @Claude prüfen').map((p) => p.id)).toEqual([Ps.CLAUDE_ID]);
    expect(Ps.addPerson(ws, 'claude')!.id).toBe(Ps.CLAUDE_ID);
    expect(PERSON_TEXT.kind.assistant).toBe('Assistent');
  });
  it('zählt nicht in der Auslastung', async () => {
    expect(await src('workspace/focusLoad.ts')).toContain("p.kind !== 'team' && p.kind !== 'assistant'");
  });
});

describe('V304 C3: gelesen und erledigt je Person (G2)', () => {
  it('neuer Kommentar: Schreibender hat gelesen; alte ohne Feld gelten als gelesen', () => {
    let ws = mk();
    ws = Cm.addComment(ws, 'n1', 'an @Enrico', { by: 'Maik', as: 'maik', now: 10 })!.ws;
    const c = Cm.commentsOf(No.noteById(ws, 'n1'))[0];
    expect(c.seen).toEqual({ maik: 10 });
    expect(Cm.isSeenBy(c, Ps.meId(ws))).toBe(false);
    expect(Cm.isSeenBy({ at: 1, what: 'comment', id: 'x', text: 'alt' }, 'pn-ich')).toBe(true);
    ws = Cm.markCommentsSeen(ws, 'n1', Ps.meId(ws), 20);
    expect(Cm.isSeenBy(Cm.commentsOf(No.noteById(ws, 'n1'))[0], Ps.meId(ws))).toBe(true);
  });
  it('erledigt setzt auch gelesen; Laden behält seen/done', () => {
    let ws = mk();
    const r = Cm.addComment(ws, 'n1', '@Enrico Rechnung', { now: 10 })!;
    ws = Cm.setCommentDone(r.ws, 'n1', r.cid, 'pn-ich', true, 30);
    const c = Cm.commentsOf(No.noteById(ws, 'n1'))[0];
    expect(c.done).toEqual({ 'pn-ich': 30 });
    const back = No.parseNotes(JSON.parse(JSON.stringify(ws.notes)), new Set());
    expect(Cm.commentsOf(back[0])[0]).toMatchObject({ seen: c.seen, done: { 'pn-ich': 30 } });
  });
  it('zwei Fenster: gelesen/erledigt beider Seiten bleiben (unionTrail)', () => {
    const a = { at: 1, what: 'comment' as const, id: 'c', text: 't', seen: { x: 1 } };
    const b = { ...a, seen: { y: 2 }, done: { y: 3 } };
    expect(unionTrail([a], [b])[0]).toMatchObject({ seen: { x: 1, y: 2 }, done: { y: 3 } });
  });
});

describe('V304 Enrico 10:17: Laufband auch für selbst geschriebene Erwähnungen, bis erledigt', () => {
  it('läuft nach Öffnen weiter, endet mit erledigt', () => {
    let ws = mk();
    const r = Cm.addComment(ws, 'n1', '@Enrico an Rechnung denken', { by: 'Enrico', now: 10 })!;
    ws = Cm.markCommentsSeen(r.ws, 'n1', Ps.meId(r.ws), 20);
    expect(CS.newsForMe(ws, No.noteById(ws, 'n1')!).length).toBe(1);
    ws = Cm.setCommentDone(ws, 'n1', r.cid, Ps.meId(ws), true);
    expect(CS.newsForMe(ws, No.noteById(ws, 'n1')!)).toEqual([]);
  });
  it('Mitteilungen: mentionsFor mit own/open', () => {
    let ws = mk();
    ws = Cm.addComment(ws, 'n1', '@Enrico eigene', { by: 'Enrico', now: 10 })!.ws;
    ws = Cm.addComment(ws, 'n1', '@Enrico von Maik', { by: 'Maik', as: 'maik', now: 20 })!.ws;
    expect(Cm.mentionsFor(ws, Ps.meId(ws), { name: 'Enrico' }).map((m) => m.text)).toEqual(['@Enrico von Maik']);
    expect(Cm.mentionsFor(ws, Ps.meId(ws), { name: 'Enrico', own: true, open: true }).map((m) => m.text)).toEqual(['@Enrico von Maik', '@Enrico eigene']);
    expect(MAIL_TEXT.count(3)).toBe('3 neu');
  });
});

describe('V304 C1/C2/C5: Briefkasten', () => {
  it('an-Claude.json enthält offene Erwähnungen; Antworten werden Kommentar „Claude“ und erledigen', () => {
    let ws = mk();
    const r = Cm.addComment(ws, 'n1', 'Bitte @Claude prüfen', { by: 'Enrico', now: 10 })!;
    ws = r.ws;
    const claude = Ps.claudeOf(ws);
    expect(Mb.outName(claude)).toBe('an-Claude.json');
    const out = Mb.outboxFor(ws, claude, 'V304', 100);
    expect(out.offen).toMatchObject([{ aufgabe: 'n1', kommentar: r.cid, von: 'Enrico', text: 'Bitte @Claude prüfen' }]);
    const replies = Mb.parseReplies(ws, { von: 'Claude', antworten: [{ id: 'a1', aufgabe: 'n1', kommentar: r.cid, text: 'Geprüft @Enrico', erledigt: true }, { id: 'a2', aufgabe: 'fehlt', text: 'x' }] }, claude);
    expect(replies.length).toBe(1);
    const a = Mb.applyReplies(ws, replies, 200);
    expect(a.added).toBe(1);
    const cs = Cm.commentsOf(No.noteById(a.ws, 'n1'));
    expect(cs[1]).toMatchObject({ by: 'Claude', text: 'Geprüft @Enrico', seen: { [Ps.CLAUDE_ID]: 200 } });
    expect(Cm.isDoneBy(cs[0], Ps.CLAUDE_ID)).toBe(true);
    expect(Mb.applyReplies(a.ws, replies, 300).added).toBe(0); // nicht doppelt
    expect(Mb.outboxFor(a.ws, claude, 'V304').offen).toEqual([]);
  });
  it('Rechte: fremder Absender in der Datei wird nicht übernommen', () => {
    const ws = mk();
    expect(Mb.parseReplies(ws, { von: 'Fremder', antworten: [{ id: 'a', aufgabe: 'n1', text: 'x' }] }, Ps.claudeOf(ws))).toEqual([]);
  });
  it('Briefkasten-Ordner ist nicht im Repo', async () => {
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName);
    const proc: any = (globalThis as any).process;
    const root = String(proc.cwd()).replace(/\/web\/?.*$/, '');
    expect(String(fs.readFileSync(root + '/.gitignore', 'utf8'))).toContain('docs/Briefkasten/');
  });
});

describe('V304 Regel: ein Ladefehler speichert nie; Abgleich schützt vor viel kleineren Ständen', () => {
  it('loadGuard merkt den Fehler und legt eine Rettungskopie ab', () => {
    const saved: Record<string, string> = {};
    LG.markLoadFailed(new Error('kaputt'), '{"x":1}', { setItem: (k: string, v: string) => void (saved[k] = v) } as any, 5);
    expect(LG.loadFailed()).toEqual({ at: 5, error: 'kaputt' });
    expect(saved[`${LG.RESCUE_PREFIX}5`]).toBe('{"x":1}');
    LG.clearLoadFailed();
    expect(LG.loadFailed()).toBeNull();
  });
  it('shrinks: ab 10 Notizen und weniger als die Hälfte', () => {
    const n = (k: number) => ({ notes: Array.from({ length: k }, (_, i) => ({ id: `n${i}` })) }) as any;
    expect(shrinks(n(20), n(0))).toBe(true);
    expect(shrinks(n(20), n(12))).toBe(false);
    expect(shrinks(n(5), n(0))).toBe(false);
  });
  it('Speichern, Senden und Laden sind abgesichert', async () => {
    const st = await src('workspace/storage.ts');
    expect(st).toContain('if (loadFailed()) return ws;');
    expect(st).toContain('markLoadFailed(e, raw);');
    expect(await src('workspace/gist.ts')).toContain('if (loadFailed()) throw new GistError');
    // V306: Texte liegen jetzt in GIST_VERSIONS_TEXT (Englisch möglich)
    expect(await src('components/Sync.tsx')).toContain('{GV.open}');
    expect(await src('workspace/terms.ts')).toContain("open: 'Frühere Fassungen …'");
  });
});

describe('V304 Oberfläche', () => {
  it('Glocke rechts in der Kopfleiste, nicht mehr im Cockpit; Glas wie die anderen Knöpfe', async () => {
    expect(await src('App.tsx')).toContain('<NewsBell ws={ws} say={sayLive} dispatch={dispatch} />');
    expect(await src('components/Overview.tsx')).not.toContain('<NewsBell');
    const css = await src('App.css');
    expect(css).toContain('.tb-sync, .tb-bell, .tb-launcher, .tb-gear');
    expect(css).toContain('.dpj__chip, .focus-meter)');
  });
  it('C8: gleiche Zeichen in Alle Aufgaben, Notizblock, Bibliothek', async () => {
    expect(await src('components/TaskDesk.tsx')).toContain('<CommentSigns ws={ws} n={t.note} ticker={false} />');
    expect(await src('components/Pad.tsx')).toContain('<CommentSigns ws={ws} n={raw} />');
    expect(await src('components/LibraryNotes.tsx')).toContain('<CommentSigns ws={ws} n={n} />');
  });
  it('Cockpit öffnet in der Ansicht, aus der es kommt', async () => {
    expect(await src('App.tsx')).toContain('setOverviewTasks(tasksModeRef.current);');
  });
  it('Prüfpunkte 121–127', () => {
    const neu = PRUEFLISTE.slice(120, 127);
    expect(neu.map((p) => p.nr)).toEqual([121, 122, 123, 124, 125, 126, 127]);
    for (const p of neu) (expect(p.schritte.length).toBeGreaterThan(1), expect(p.erwartet.length).toBeGreaterThan(40));
  });
});
