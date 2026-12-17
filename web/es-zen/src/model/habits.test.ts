import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as D from './data';
import { outFile } from './folderData';
import * as H from './habits';
import { type Marks, marksOf, mergeSides, toCells } from './merge';

const T = '2026-12-17';
const h = (id: string, o: Partial<H.Habit> = {}): H.Habit => ({ id, day: T, time: '20:00', group: 'alk', name: 'Bier 0,33 l', n: 1, ml: 330, vol: 5, created: Date.now(), ...o });
const base = () => D.cleanProfile(JSON.parse(JSON.stringify(D.activeProfile(D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 2 }, accent: '#e4522c' }))!)))!;
const again = (p: D.Profile) => D.cleanProfile(JSON.parse(JSON.stringify(p)))!;
const side = (profile: D.Profile, at = 1) => ({ profile, foods: [], at });
const marks = (p: D.Profile): Marks => marksOf(toCells(p, []));
const ids = (p: D.Profile) => (p.habits ?? []).map((x) => x.id);

describe('Gewohnheiten: Einwilligung und Löschen', () => {
  it('ohne Einwilligung wird nichts gespeichert, auch nicht aus einer Datei', () => {
    const p = base(); expect(H.putHabit(p, h('a')).habits).toBeUndefined(); expect(again({ ...p, habits: [h('a')] }).habits).toBeUndefined();
    const q = H.putHabit(H.agree(p), h('a')); expect(ids(again(q))).toEqual(['a']); expect(D.usedDays(q)).toEqual([T]);
    const s = { ...D.EMPTY, profiles: [p], active: p.id }; const f = JSON.parse(JSON.stringify(D.fileOf({ ...s, profiles: [q] }, q))) as D.ZenFile;
    expect(ids(D.loadFile(s, f, 'add').profiles[0]!)).toEqual([]); expect(ids(D.loadFile(s, f, 'replace').profiles[0]!)).toEqual([]);
    expect(ids(D.loadFile({ ...s, profiles: [H.agree(p)] }, f, 'add').profiles[0]!)).toEqual(['a']); expect(ids(D.loadFile(D.EMPTY, f, 'add').profiles[0]!)).toEqual(['a']);
  });
  it('eine Datei ohne diesen Bereich löscht hier nichts', () => { const p = base(); const q = H.putHabit(H.agree(p), h('a')); const s = { ...D.EMPTY, profiles: [q], active: q.id }; for (const how of ['add', 'replace'] as const) expect(ids(D.loadFile(s, D.fileOf(s, p), how).profiles[0]!)).toEqual(['a']); });
  it('Zurücknehmen löscht nur diesen Bereich; später wieder Zugestimmtes und bewusst Geladenes bleibt', () => {
    const q = H.putHabit(H.agree({ ...base(), notes: { [T]: 'Notiz' } }), h('a')); const w = again(H.wipe(q, true));
    expect(w.habits).toBeUndefined(); expect(H.agreed(w)).toBe(false); expect(w.notes[T]).toBe('Notiz'); expect(JSON.stringify(w)).not.toContain('Bier'); expect(H.wipe(q, false).habitSet).toBeUndefined();
    const neu = again(H.putHabit(H.agree(w), h('b'))); expect(ids(neu)).toEqual(['b']);
    const s = { ...D.EMPTY, profiles: [neu], active: neu.id }; expect(ids(again(D.loadFile(s, D.fileOf(s, q), 'add').profiles[0]!)).sort()).toEqual(['a', 'b']);
  });
  it('Löschen schlägt auch Geändertes auf einem Gerät, das lange offline war', () => {
    const p = again(H.putHabit(H.agree(base()), h('a', { created: Date.now() + 1 }))); const w = again(H.wipe(p, true));
    const off = again({ ...H.editSet(p, { plain: true }), habits: [{ ...p.habits![0]!, n: 4, changed: Date.now() + 5 }] });
    for (const m of [mergeSides(side(w), side(off, 9), marks(p)), mergeSides(side(off, 9), side(w), marks(p)), mergeSides(side(off), side(w), {})]) { expect(ids(m.profile)).toEqual([]); expect(H.agreed(m.profile)).toBe(false); }
  });
  it('zwei Geräte tragen gleichzeitig ein: beides bleibt, einzeln Gelöschtes bleibt weg', () => {
    const p = again(H.putHabit(H.agree(base()), h('a'))); const a = H.putHabit(H.dropHabit(p, 'a'), h('b')); const b = H.putHabit(p, h('c'));
    expect(ids(mergeSides(side(a), side(b), marks(p)).profile).sort()).toEqual(['b', 'c']);
  });
  it('im verbundenen Ordner stehen nie Gewohnheiten, in der Workbook-Sicherung auch keine Körperwerte', () => {
    const p = { ...H.putHabit(H.agree(base()), h('a')), vitals: [{ id: 'v', day: T, time: '', kind: 'puls' as const, v: 66, created: 1 }] }; const s = { ...D.EMPTY, profiles: [p], active: p.id };
    expect(outFile(s, p, true).text).not.toMatch(/habit|Bier/); expect(outFile(s, p, true).text).toContain('puls'); expect(outFile(s, p, false).text).not.toMatch(/habit|Bier|puls/);
  });
});

/** Nachgebautes GitHub: Gists mit Verlauf; jedes Gerät hat eigenen Speicher und eigene Module */
describe('Gewohnheiten: überall löschen', () => {
  type G = { id: string; description: string; updated_at: string; history: { version: string; content: string }[] };
  let gists: G[] = []; let n = 0; let down = false; let seen: string[] = [];
  const full = (g: G, v = g.history[0]!) => ({ ...g, files: { 'es-zen.json': { content: v.content } }, history: g.history.map(({ version }) => ({ version })) });
  const reply = (x: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(x), { status });
  const hub = async (url: string, init: RequestInit = {}) => {
    if (down) throw new Error('offline');
    const path = url.replace('https://api.github.com', ''); const m = init.method ?? 'GET'; seen.push(`${m} ${path}`);
    if (path === '/user') return reply({ login: 'probe' });
    if (path.startsWith('/gists?')) return reply(gists.map((g) => full(g)));
    const body = init.body ? (JSON.parse(String(init.body)) as { description: string; files: Record<string, { content: string }> }) : null; const v = body && { version: `v${++n}`, content: body.files['es-zen.json']!.content };
    if (m === 'POST') { const g: G = { id: `g${++n}`, description: body!.description, updated_at: new Date(1e12 + n * 1000).toISOString(), history: [v!] }; gists.push(g); return reply(full(g)); }
    const [, , id, ver] = path.split('/'); const g = gists.find((x) => x.id === id); if (!g) return reply({}, 404);
    if (m === 'DELETE') { gists = gists.filter((x) => x !== g); return reply(null, 204); }
    if (m === 'PATCH') { g.history.unshift(v!); g.updated_at = new Date(1e12 + n * 1000).toISOString(); }
    return reply(full(g, g.history.find((x) => x.version === ver)));
  };
  const device = async () => {
    const box = new Map<string, string>(); const local = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) };
    vi.stubGlobal('localStorage', local); vi.resetModules();
    const S = await import('./store'); const Y = await import('./sync'); const HH = await import('./habits'); const DD = await import('./data');
    return { on: async <R,>(f: (x: { S: typeof S; Y: typeof Y; H: typeof HH; D: typeof DD }) => R | Promise<R>) => { vi.stubGlobal('localStorage', local); return f({ S, Y, H: HH, D: DD }); }, box };
  };
  beforeEach(() => { gists = []; down = false; seen = []; vi.stubGlobal('fetch', hub); });

  it('altes Gist samt Verlauf ist weg, das zweite Gerät zieht um und verliert nichts', async () => {
    const A = await device(); const B = await device(); const C = await device(); let pid = '';
    await A.on(async ({ S, Y, H, D }) => { S.update((s) => D.addProfile(s, 'Probe', { kenn: { color: 2 }, accent: '#e4522c' })); pid = S.current().active!; S.update((s) => D.editProfile(s, pid, (p) => H.putHabit(H.agree(p), h('a')))); await Y.begin(pid, await Y.look('ghp_probe'), 'vier kurze Wörter'); });
    const join = async (X: typeof A) => X.on(async ({ S, Y }) => { const f = await Y.look('ghp_probe'); await Y.join(f, await Y.unlock(f, 'vier kurze Wörter')); expect(S.current().profiles[0]!.habits).toHaveLength(1); });
    await join(B); await join(C); const old = gists[0]!.id;
    // C trägt kurz vorher noch etwas ein und sendet es; A kennt diese Fassung beim Löschen schon, B hat Ungesendetes
    await C.on(async ({ S, Y, D }) => { S.update((s) => D.editProfile(s, pid, (p) => ({ ...p, notes: { [T]: 'von C' } }))); await Y.syncNow(pid); });
    await B.on(async ({ S, D, H }) => { S.update((s) => D.editProfile(s, pid, (p) => H.putHabit({ ...p, notes: { '2026-12-16': 'von B' } }, h('b')))); });
    await A.on(async ({ S, Y }) => { expect(await Y.wipeHabits(pid)).toBe('all'); expect(S.current().profiles[0]!.habits).toBeUndefined(); expect(S.current().profiles[0]!.notes[T]).toBe('von C'); });
    expect(gists).toHaveLength(1); expect(gists[0]!.id).not.toBe(old); expect(gists[0]!.history).toHaveLength(1); expect(seen).toContain(`DELETE /gists/${old}`);
    for (const X of [B, C]) await X.on(async ({ S, Y }) => { await Y.syncNow(pid); expect(Y.syncState(pid).status).toBe('idle'); const p = S.current().profiles[0]!; expect(p.habits).toBeUndefined(); expect(p.habitSet?.ok).toBeUndefined(); expect(p.notes[T]).toBe('von C'); expect([...X.box.values()].join()).not.toContain('Bier'); });
    await A.on(async ({ S, Y }) => { await Y.syncNow(pid); expect(S.current().profiles[0]!.notes['2026-12-16']).toBe('von B'); }); expect(gists).toHaveLength(1);
  }, 60_000);

  it('ohne Netz: hier sofort weg, auf GitHub beim nächsten Abgleich', async () => {
    const A = await device(); let pid = '';
    await A.on(async ({ S, Y, H, D }) => {
      S.update((s) => D.addProfile(s, 'Probe', { kenn: { color: 2 }, accent: '#e4522c' })); pid = S.current().active!; S.update((s) => D.editProfile(s, pid, (p) => H.putHabit(H.agree(p), h('a')))); await Y.begin(pid, await Y.look('ghp_probe'), 'vier kurze Wörter'); const old = gists[0]!.id;
      down = true; expect(await Y.wipeHabits(pid)).toBe('later'); expect(S.current().profiles[0]!.habits).toBeUndefined(); expect(gists[0]!.id).toBe(old);
      down = false; await Y.syncNow(pid); expect(gists).toHaveLength(1); expect(gists[0]!.id).not.toBe(old); expect(Y.connOf(pid)!.renew).toBeUndefined();
    });
  }, 60_000);

  it('gesendet, während ein anderes Gerät umzieht: nichts davon geht verloren', async () => {
    const A = await device(); const B = await device(); let pid = '';
    await A.on(async ({ S, Y, D }) => { S.update((s) => D.addProfile(s, 'Probe', { kenn: { color: 2 }, accent: '#e4522c' })); pid = S.current().active!; await Y.begin(pid, await Y.look('ghp_probe'), 'vier kurze Wörter'); });
    await B.on(async ({ Y }) => { const f = await Y.look('ghp_probe'); await Y.join(f, await Y.unlock(f, 'vier kurze Wörter')); });
    const before = structuredClone(gists[0]!);
    await B.on(async ({ S, Y, D }) => { S.update((s) => D.editProfile(s, pid, (p) => ({ ...p, notes: { [T]: 'spät' } }))); await Y.syncNow(pid); });
    const late = gists[0]!; gists = [before]; // A sieht die späte Fassung von B nicht mehr
    await A.on(async ({ Y }) => { expect(await Y.wipeHabits(pid)).toBe('all'); }); expect(gists.some((g) => g.id === late.id)).toBe(false);
    await B.on(async ({ S, Y }) => { await Y.syncNow(pid); expect(S.current().profiles[0]!.notes[T]).toBe('spät'); }); await A.on(async ({ S, Y }) => { await Y.syncNow(pid); expect(S.current().profiles[0]!.notes[T]).toBe('spät'); });
  }, 60_000);

  it('Gist von Hand gelöscht: erst warten, dann neu anlegen', async () => {
    const A = await device(); await A.on(async ({ S, Y, D }) => {
      S.update((s) => D.addProfile(s, 'Probe', { kenn: { color: 2 }, accent: '#e4522c' })); const pid = S.current().active!; await Y.begin(pid, await Y.look('ghp_probe'), 'vier kurze Wörter'); gists = [];
      await Y.syncNow(pid); expect(Y.syncState(pid).status).toBe('error'); expect(gists).toHaveLength(0);
      vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 130_000); await Y.syncNow(pid); vi.restoreAllMocks(); expect(Y.syncState(pid).status).toBe('idle'); expect(gists).toHaveLength(1);
    });
  }, 60_000);
});
