/** A376 (Doc A376 G1–G13): Gast-Modus am fremden Gerät ohne Spuren */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const T = '2026-12-18';
const SRC = import.meta.glob<string>(['../**/*.ts', '../**/*.tsx', '!../**/*.test.ts', '!../**/*.test.tsx', '!../vendor/**'], { query: '?raw', import: 'default', eager: true });
const PASS = 'vier kurze Wörter';

/** Nachgebautes GitHub wie in habits.test.ts */
type G = { id: string; description: string; updated_at: string; history: { version: string; content: string }[] };
let gists: G[] = []; let n = 0; let down = false;
const full = (g: G, v = g.history[0]!) => ({ ...g, files: { 'es-zen.json': { content: v.content } }, history: g.history.map(({ version }) => ({ version })) });
const reply = (x: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(x), { status });
const hub = async (url: string, init: RequestInit = {}) => {
  if (down) throw new Error('offline');
  const path = url.replace('https://api.github.com', ''); const m = init.method ?? 'GET';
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
  const mods = { S: await import('./store'), Y: await import('./sync'), D: await import('./data'), K: await import('./keep'), G: await import('./guest'), P: await import('./pin'), F: await import('./feedbackStore'), U: await import('../ui/drafts'), O: await import('../ui/out') };
  return { on: async <R,>(f: (x: typeof mods) => R | Promise<R>) => { vi.stubGlobal('localStorage', local); return f(mods); }, box };
};
const snap = (box: Map<string, string>) => JSON.stringify([...box.entries()].sort());

beforeEach(() => { gists = []; n = 0; down = false; vi.stubGlobal('fetch', hub); });

describe('A376 Gast-Modus', () => {
  it('Regel: nirgends direkt localStorage, immer über keep.ts', () => {
    expect(Object.keys(SRC).length).toBeGreaterThan(50);
    const bad = Object.entries(SRC).filter(([p, t]) => !/keep\.ts$|esources\.ts$/.test(p) && /localStorage\b/.test(t)).map(([p]) => p);
    expect(bad).toEqual([]);
  });

  it('fremdes Gerät: nur das Gast-Profil sichtbar, Speicher des Besitzers unverändert, alles kommt im Abgleich an', async () => {
    const A = await device(); let pid = '';
    await A.on(async ({ S, Y, D }) => { S.update((s) => D.addProfile(s, 'Enrico', { kenn: { color: 2 }, accent: '#e4522c' })); pid = S.current().active!; await Y.begin(pid, await Y.look('ghp_probe'), PASS); });
    const F = await device();
    await F.on(({ S, D }) => { S.update((s) => D.addProfile(s, 'Besitzer', { kenn: { color: 3 }, accent: '#2c7be4' })); });
    F.box.set('esource.zen.guide.v1', '1');
    const before = snap(F.box);
    await F.on(async ({ S, G, K, D, U, P }) => {
      expect(await G.enterGuest(await G.guestLook('ghp_probe'), PASS, 5)).toBe(pid);
      expect(K.isGuest()).toBe(true);
      expect(S.current().profiles.map((p) => p.name)).toEqual(['Enrico']); // G (C): Besitzer-Profil ungesehen
      expect(G.guestState()!.minutes).toBe(5);
      S.update((s) => D.editProfile(s, pid, (p) => ({ ...p, notes: { [T]: 'vom fremden Gerät' } })));
      U.setDraft('x', 'angefangen'); expect(U.draft('x')).toBe('angefangen'); expect(P.isOpen(pid)).toBe(false); P.failed(pid); expect(P.waitLeft(pid)).toBe(0);
      expect(await G.leaveGuest({ reload: false })).toBe('left');
    });
    expect(snap(F.box)).toBe(before); // nichts geschrieben, nichts gelöscht
    await A.on(async ({ S, Y }) => { await Y.syncNow(pid); expect(S.current().profiles[0]!.notes[T]).toBe('vom fremden Gerät'); });
  }, 60_000);

  it('falsches Kennwort: nichts umgeschaltet; ohne Abgleich kein Gast (G12)', async () => {
    const F = await device();
    await F.on(async ({ G, K }) => { await expect(G.guestLook('ghp_probe')).rejects.toThrow(/noch keinen Abgleich/); expect(K.isGuest()).toBe(false); });
    const A = await device();
    await A.on(async ({ S, Y, D }) => { S.update((s) => D.addProfile(s, 'Enrico', { kenn: { color: 2 }, accent: '#e4522c' })); await Y.begin(S.current().active!, await Y.look('ghp_probe'), PASS); });
    await F.on(async ({ G, K, S }) => { await expect(G.enterGuest(await G.guestLook('ghp_probe'), 'falsch')).rejects.toThrow(/Kennwort/); expect(K.isGuest()).toBe(false); expect(S.current().profiles).toHaveLength(0); });
  }, 60_000);

  it('ohne Netz: Abmelden fragt erst, mit force geht es trotzdem (G3, G5)', async () => {
    const A = await device(); let pid = '';
    await A.on(async ({ S, Y, D }) => { S.update((s) => D.addProfile(s, 'Enrico', { kenn: { color: 2 }, accent: '#e4522c' })); pid = S.current().active!; await Y.begin(pid, await Y.look('ghp_probe'), PASS); });
    const F = await device();
    await F.on(async ({ S, G, D }) => {
      await G.enterGuest(await G.guestLook('ghp_probe'), PASS);
      down = true; S.update((s) => D.editProfile(s, pid, (p) => ({ ...p, notes: { [T]: 'ungesendet' } })));
      expect(G.guestUnsent()).toBe(true);
      expect(await G.leaveGuest({ reload: false })).toBe('unsent');
      expect(await G.leaveGuest({ force: true, reload: false })).toBe('left');
      expect(G.guestState()).toBeNull();
    });
  }, 60_000);

  it('Dateien als Gast nur nach Rückfrage (G6), Zeit bis zum Abmelden (G5)', async () => {
    const A = await device();
    await A.on(async ({ S, Y, D }) => { S.update((s) => D.addProfile(s, 'Enrico', { kenn: { color: 2 }, accent: '#e4522c' })); await Y.begin(S.current().active!, await Y.look('ghp_probe'), PASS); });
    const F = await device();
    await F.on(async ({ G, O }) => {
      await G.enterGuest(await G.guestLook('ghp_probe'), PASS, 15);
      const asked: string[] = []; O.setOutAsk(async (name) => { asked.push(name); return false; });
      expect(await O.shareOrDownload(new Blob(['x']), 'Bericht.pdf')).toBe('shared'); expect(asked).toEqual(['Bericht.pdf']);
      const t = G.guestState()!.last; expect(G.leftMs(t + 14 * 60_000)).toBe(60_000); G.touch(t + 10 * 60_000); expect(G.leftMs(t + 24 * 60_000)).toBe(60_000);
      expect(G.guestUrl('https://schulzenrico.github.io/e-sources/es-zen/?x=1#a')).toBe('https://schulzenrico.github.io/e-sources/es-zen/?gast');
    });
  }, 60_000);
});
