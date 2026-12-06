import { describe, expect, it } from 'vitest';
import * as Dr from './drafts';
import * as RS from './rowSigns';
import * as Cm from './comments';
import * as No from './notes';
import * as Ps from './persons';
import { createNote } from './notes';
import { defaultWorkspace } from './workspace';
import { KEPT_TEXT, ROW_SIGN_TEXT } from './terms';
import { EN } from './terms.en';
import { PRUEFLISTE, PRUEF_ALT, PRUEF_REV, PRUEFLISTE_VIEW, pruefId, pruefText, seedPruefliste } from './pruefliste';
import * as Sh from './sheets';
import * as CS from './commentSeen';
import { mergeStale, unionTrail } from './staleMerge';
import * as Lv from './liveProject';

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

const store = (): Dr.Store => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
};

describe('V303 Regel: ungespeicherte Eingaben überleben das Neuladen', () => {
  it('Entwurf merken, lesen, löschen; leerer Text löscht; alte fallen weg', () => {
    const s = store();
    Dr.keepDraft('comment:n1', 'Hallo @Claude', s, 1000);
    expect(Dr.draftOf('comment:n1', s, 2000)?.v).toBe('Hallo @Claude');
    Dr.keepDraft('comment:n1', '   ', s, 3000);
    expect(Dr.draftOf('comment:n1', s, 3000)).toBeUndefined();
    Dr.keepDraft('feedback:quick', '{"title":"x"}', s, 1000);
    expect(Dr.draftOf('feedback:quick', s, 1000 + (Dr.DRAFT_DAYS + 1) * 864e5)).toBeUndefined();
    Dr.keepDraft('park', 'Idee', s, 5000);
    Dr.dropDraft('park', s, 5000);
    expect(Dr.readDrafts(s, 5000)).toEqual({ 'feedback:quick': { v: '{"title":"x"}', at: 1000 } });
  });
  it('kaputter Speicher stört nicht; höchstens DRAFT_MAX Einträge, neueste bleiben', () => {
    const s = store();
    s.setItem(Dr.DRAFT_KEY, 'kein json');
    expect(Dr.readDrafts(s)).toEqual({});
    for (let i = 0; i < Dr.DRAFT_MAX + 5; i++) Dr.keepDraft(`k${i}`, 'x', s, 1e6 + i);
    const all = Dr.readDrafts(s, 1e6 + 10);
    expect(Object.keys(all).length).toBe(Dr.DRAFT_MAX);
    expect(all['k0']).toBeUndefined();
    expect(all[`k${Dr.DRAFT_MAX + 4}`]).toBeDefined();
  });
  it('Schlüssel je Notiz und Kommentar; Hinweis für Listenzeilen', () => {
    expect(Dr.commentDraftKey('n1')).toBe('comment:n1');
    expect(Dr.commentDraftKey('n1', 'c7')).toBe('comment:n1:c7');
    const all = { 'comment:n1:c7': { v: 'x', at: 1 } };
    expect(Dr.hasDraftFor('comment:n1', all)).toBe(true);
    expect(Dr.hasDraftFor('comment:n10', all)).toBe(false);
  });
  it('Oberfläche: Kommentar, Feedback und Parkplatz sichern sich; Netz beim Verlassen der Seite', async () => {
    const c = await src('components/CardComments.tsx');
    expect(c).toContain('useKeptDraft(Dr.commentDraftKey(noteId))');
    expect(c).toContain('kept.clear();');
    expect(c).toContain('<DraftMark onDiscard={props.onDiscard} />');
    const f = await src('components/FeedbackQuick.tsx');
    expect(f).toContain("export const FB_DRAFT = 'feedback:quick';");
    expect(f).toContain('Dr.dropDraft(FB_DRAFT);');
    expect(await src('components/ParkingLot.tsx')).toContain("useKeptDraft('park')");
    expect(await src('main.tsx')).toContain('installDraftNet();');
    expect(await src('components/draftNet.ts')).toContain("window.addEventListener('pagehide', () => leaveField());");
    expect(KEPT_TEXT.mark).toBe('Entwurf');
    expect((EN as any).KEPT_TEXT.discard).toBe('Discard');
  });
});

describe('V303 Wunsch Enrico: Zeile zeigt Kommentare, Erwähnungen, worauf sie wartet, Entwurf', () => {
  const base = () => {
    let ws = defaultWorkspace();
    for (const [id, title] of [['n1', 'Angebot'], ['n2', 'Vorgänger']]) ws = createNote(ws, { title }, { id }).ws;
    const a = Ps.addPerson(ws, 'Claude')!;
    ws = a.ws;
    const b = Ps.addPerson(ws, 'Maik')!;
    return b.ws;
  };
  it('Kommentare und Erwähnungen ohne Doppelte', () => {
    let ws = base();
    ws = Cm.addComment(ws, 'n1', 'Bitte prüfen @Claude', { now: 1 })!.ws;
    ws = Cm.addComment(ws, 'n1', '@Claude und @Maik', { now: 2 })!.ws;
    const r = RS.rowSigns(ws, No.noteById(ws, 'n1')!);
    expect(r.comments).toBe(2);
    expect(r.mentions).toEqual(['Claude', 'Maik']);
    expect(RS.mentionShort(r.mentions)).toBe('@Claude, @Maik');
    expect(RS.mentionShort(['A', 'B', 'C', 'D'])).toBe('@A, @B +2');
    expect(ROW_SIGN_TEXT.comments(2)).toBe('2 Kommentare');
  });
  it('wartet: mit Grund, auf Vorgänger, bis Datum', () => {
    let ws = base();
    ws = No.setState(ws, 'n1', 'waiting', {}, 'Rückruf Kunde');
    expect(RS.rowSigns(ws, No.noteById(ws, 'n1')!).waits).toBe('wartet: Rückruf Kunde');
    let w2 = base();
    w2 = { ...w2, notes: (w2.notes ?? []).map((n) => (n.id === 'n1' ? { ...n, after: [{ id: 'n2', rel: 'EA', wait: true }] } : n)) } as any;
    expect(RS.rowSigns(w2, No.noteById(w2, 'n1')!, {}, '2026-12-06').waits).toBe('wartet auf „Vorgänger“');
    let w3 = base();
    w3 = { ...w3, notes: (w3.notes ?? []).map((n) => (n.id === 'n1' ? { ...n, notBefore: '2026-12-24' } : n)) } as any;
    expect(RS.rowSigns(w3, No.noteById(w3, 'n1')!, {}, '2026-12-06').waits).toBe('wartet bis 24.12.2026');
    expect(RS.rowSigns(w3, No.noteById(w3, 'n2')!, {}, '2026-12-06').waits).toBeUndefined();
  });
  it('Entwurf eines Kommentars zeigt sich in der Zeile', () => {
    const ws = base();
    expect(RS.rowSigns(ws, No.noteById(ws, 'n1')!, { 'comment:n1': { v: 'x', at: 1 } }).draft).toBe(true);
    expect(RS.rowSigns(ws, No.noteById(ws, 'n2')!, { 'comment:n1': { v: 'x', at: 1 } }).draft).toBe(false);
  });
  it('Oberfläche: dieselben Zeichen in To-do, Kanban und Matrix (Signs)', async () => {
    const s = await src('components/SheetViews.tsx');
    expect(s).toContain('const rs = RS.rowSigns(ws, n, drafts);');
    expect(s).toContain('className="sign sign--cm"');
    expect(s).toContain('className="sign sign--at"');
    expect(s).toContain('className="sign draft__chip"');
    expect(await src('components/KanbanSheet.tsx')).toContain('<Signs ws={ws} n={n} />');
    expect(await src('components/MatrixSheet.tsx')).toContain('<Signs ws={ws} n={n} />');
  });
});

describe('V303 Wunsch Enrico 09:46/09:47: neue Kommentare laufen in der Zeile durch – nur für Erwähnte', () => {
  const mk = () => {
    let ws = defaultWorkspace();
    ws = { ...ws, profile: { ...(ws.profile ?? {}), name: 'Enrico' } } as any;
    ws = createNote(ws, { title: 'Aufgabe' }, { id: 'n1' }).ws;
    ws = Ps.addPerson(ws, 'Enrico', 'person', { me: true })!.ws;
    ws = Ps.addPerson(ws, 'Claude')!.ws;
    return ws;
  };
  it('gelesen je Gerät: erster Start zählt Altes als gelesen; Öffnen markiert', () => {
    const s = store();
    const seen0 = CS.readSeen(s, 100);
    expect(seen0).toEqual({ since: 100, notes: {} });
    let ws = mk();
    ws = Cm.addComment(ws, 'n1', 'alt @Enrico', { now: 50, by: 'Claude' })!.ws;
    ws = Cm.addComment(ws, 'n1', 'neu @Enrico', { now: 150, by: 'Claude' })!.ws;
    ws = Cm.addComment(ws, 'n1', 'eigener @Enrico', { now: 160, by: 'Enrico' })!.ws;
    ws = Cm.addComment(ws, 'n1', 'an @Claude', { now: 170, by: 'Maik' })!.ws;
    const n = No.noteById(ws, 'n1')!;
    // V304 (Enrico 10:17): auch selbst geschriebene, und bis „erledigt“ – Öffnen beendet es nicht mehr
    expect(CS.newsForMe(ws, n, CS.readSeen(s, 200)).map((c) => c.text)).toEqual(['alt @Enrico', 'neu @Enrico', 'eigener @Enrico']);
    CS.markSeen('n1', s, 300);
    expect(CS.newsForMe(ws, n, CS.readSeen(s, 400))).toHaveLength(3);
    expect(CS.tickerText([{ at: 1, what: 'comment', by: 'Claude', text: 'Zeile 1\nZeile 2' }])).toBe('Claude: Zeile 1 Zeile 2');
  });
  it('Oberfläche: Laufband in Signs, hält bei Maus/Fokus an, still bei „Bewegung reduzieren“; Kartenfenster liest', async () => {
    const s = await src('components/SheetViews.tsx');
    expect(s).toContain('const news = CS.newsForMe(ws, n, seen);');
    expect(s).toContain('CS.markSeen(noteId);');
    const css = await src('App.css');
    expect(css).toContain('@keyframes tick-run');
    expect(css).toContain('animation-play-state: paused');
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{\n  \.tick__run \{ animation: none; \}/);
    expect(ROW_SIGN_TEXT.news(2)).toBe('2 neue Kommentare');
  });
});

describe('V303 Prüfliste', () => {
  it('Punkt 1 neu: Tour kommt einmal je Gerät, erneut über Zahnrad › Touren; alte Fassung wird ersetzt', () => {
    const p1 = PRUEFLISTE[0];
    expect(p1.schritte.join(' ')).toContain('einmal je'); // V308: „je Browser“
    expect(p1.schritte.join(' ')).toContain('„Touren“ › „Tour starten“');
    expect(PRUEF_REV).toBeGreaterThanOrEqual(5); // V308: 6
    let ws = defaultWorkspace();
    const first = seedPruefliste(ws, { view: false, nrs: [], rev: 4 }, [PRUEF_ALT[1][0]]);
    ws = first.ws;
    expect(No.noteById(ws, pruefId(1))?.text).toBe(pruefText(PRUEF_ALT[1][0]));
    const again = seedPruefliste(ws, { view: true, nrs: [1], rev: 4 });
    expect(No.noteById(again.ws, pruefId(1))?.text).toBe(pruefText(p1));
    // von Enrico geänderter Text bleibt
    const mine = { ...ws, notes: (ws.notes ?? []).map((n) => (n.id === pruefId(1) ? { ...n, text: 'eigener Text' } : n)) };
    expect(No.noteById(seedPruefliste(mine, { view: true, nrs: [1], rev: 4 }).ws, pruefId(1))?.text).toBe('eigener Text');
    expect(Sh && PRUEFLISTE_VIEW).toBe('pruefliste-testphase');
  });
  it('neue Punkte 117–120 mit Schritten und „Erwartet“', () => {
    const neu = PRUEFLISTE.slice(116, 120);
    expect(neu.map((p) => p.nr)).toEqual([117, 118, 119, 120]);
    for (const p of neu) (expect(p.schritte.length).toBeGreaterThan(1), expect(p.erwartet.length).toBeGreaterThan(40));
  });
});

describe('V303 Regel: kein Fenster überschreibt neuere Änderungen eines anderen', () => {
  const mk = () => {
    let ws = defaultWorkspace();
    for (const [id, title] of [['a', 'Aufgabe A'], ['b', 'Aufgabe B']]) ws = createNote(ws, { title }, { id }).ws;
    return ws;
  };
  it('schlafendes Fenster: sein alter Stand löscht den neuen Kommentar nicht', () => {
    const base = mk();
    const theirs = Cm.addComment(base, 'a', 'Bitte prüfen @Claude', { now: 10, cid: 'c1' })!.ws; // anderes Fenster
    const mine2 = { ...base, notes: (base.notes ?? []).map((n) => (n.id === 'b' ? { ...n, title: 'B neu' } : n)) };
    const out = mergeStale(base, mine2, theirs);
    expect(Cm.commentsOf(No.noteById(out, 'a')).map((c) => c.id)).toEqual(['c1']);
    expect(No.noteById(out, 'b')?.title).toBe('B neu');
  });
  it('beide ändern dieselbe Notiz: meine Fassung, Kommentare beider bleiben', () => {
    const base = mk();
    const theirs = Cm.addComment(base, 'a', 'von dort', { now: 10, cid: 'c1' })!.ws;
    const mine = Cm.addComment(base, 'a', 'von hier', { now: 11, cid: 'c2' })!.ws;
    const out = mergeStale(base, mine, theirs);
    expect(Cm.commentsOf(No.noteById(out, 'a')).map((c) => c.id)).toEqual(['c1', 'c2']);
  });
  it('neu angelegt bleibt auf beiden Seiten; gelöscht nur, wenn die andere Seite nicht geändert hat', () => {
    const base = mk();
    const theirs = createNote(base, { title: 'dort neu' }, { id: 'c' }).ws;
    const mine = { ...createNote(base, { title: 'hier neu' }, { id: 'd' }).ws };
    const out = mergeStale(base, mine, theirs);
    expect(['a', 'b', 'c', 'd'].every((id) => !!No.noteById(out, id))).toBe(true);
    const mineDel = { ...base, notes: (base.notes ?? []).filter((n) => n.id !== 'b') };
    expect(No.noteById(mergeStale(base, mineDel, theirs), 'b')).toBeUndefined();
    const theirsEdit = { ...base, notes: (base.notes ?? []).map((n) => (n.id === 'b' ? { ...n, title: 'dort geändert' } : n)) };
    expect(No.noteById(mergeStale(base, mineDel, theirsEdit), 'b')?.title).toBe('dort geändert');
  });
  it('Spur vereinigen: jeder Eintrag einmal, nach Zeit', () => {
    const e = (at: number, id?: string) => ({ at, what: id ? 'comment' : 'edited', ...(id ? { id, text: id } : {}) }) as any;
    expect(unionTrail([e(1), e(3, 'x')], [e(1), e(2, 'y'), e(3, 'x')]).map((x) => x.at)).toEqual([1, 2, 3]);
  });
  it('Speichern führt zusammen und übernimmt; Aufwachen übernimmt verpasste Änderungen', async () => {
    const st = await src('workspace/storage.ts');
    expect(st).toContain('out = mergeStale(base, ws, theirs);');
    expect(st).toContain('export function newerStored(): string | null {');
    const u = await src('workspace/useWorkspace.ts');
    expect(u).toContain('const out = saveWorkspace(ws);');
    expect(u).toContain("document.addEventListener('visibilitychange', wake);");
    expect(u).toContain('noteKnown(e.newValue);');
  });
});

describe('V303 Regel: Kommentare am Live-Projekt sind nie gesperrt und überleben das Aktualisieren', () => {
  it('Aktualisieren behält Kommentare an Claudes Notizen', () => {
    let ws = Lv.refreshLiveProject(defaultWorkspace(), 1000);
    const id = No.notesOf(ws).find((n) => n.id.startsWith('es-n-f'))!.id;
    ws = Cm.addComment(ws, id, 'Bitte @Claude ansehen', { now: 2000, cid: 'k1' })!.ws;
    const again = Lv.refreshLiveProject(ws, 3000);
    expect(Cm.commentsOf(No.noteById(again, id)).map((c) => c.id)).toEqual(['k1']);
  });
  it('Kommentar-Aktionen sind von der Sperre frei', async () => {
    expect(await src('workspace/useWorkspace.ts')).toContain("'liveProject', 'commentAdd', 'commentEdit', 'commentDelete', 'commentPut']");
  });
});
