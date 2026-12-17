import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeSecret } from './cipher';
import * as D from './data';
import { EMPTY_FORM, type Feedback, makeFeedback } from './feedback';
import { feedbackNow, retag, setFeedback, withdrawnNow } from './feedbackStore';
import { outFile } from './folderData';
import { KEY } from './store';
import * as P from './post';

vi.hoisted(() => { (globalThis as { localStorage?: unknown }).localStorage = { getItem: () => null, setItem: () => undefined, removeItem: () => undefined }; });
/** Zwei Geräte = zwei Speicher; GitHub als kleiner Nachbau mit Kennung je Fassung */
type Files = Record<string, { content: string }>;
let gists: Map<string, { files: Files; v: number }>; let calls: string[]; let count = 0;
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
let phone = mem(); let mac = mem(); const on = (x: ReturnType<typeof mem>) => { (globalThis as { localStorage?: unknown }).localStorage = x; };
const json = (b: unknown, status = 200, etag = '') => new Response(status === 304 ? null : JSON.stringify(b), { status, headers: etag ? { etag } : {} });
const server = async (url: string, o: RequestInit = {}) => {
  const path = url.replace('https://api.github.com', ''); const m = o.method ?? 'GET'; calls.push(`${m} ${path}`);
  const body = o.body ? (JSON.parse(String(o.body)) as { files: Record<string, { content: string } | null> }) : null;
  if (m === 'POST') { const id = `g${++count}`; gists.set(id, { files: body!.files as Files, v: 1 }); return json({ id, files: body!.files }); }
  const g = gists.get(path.split('/')[2]!); if (!g) return json({}, 404);
  if (m === 'PATCH') { for (const [k, v] of Object.entries(body!.files)) { if (v) g.files[k] = v; else if (g.files[k]) delete g.files[k]; else return json({}, 422); } g.v++; return json({ id: 'x', files: g.files }); }
  const tag = `"${path}-${g.v}"`; return (o.headers as Record<string, string>)['If-None-Match'] === tag ? json(null, 304) : json({ id: 'x', files: g.files }, 200, tag);
};
let disk: Map<string, string | Blob>;
const shelf: P.Shelf = { names: async () => [...disk.keys()], read: async (n) => String(disk.get(n) ?? ''), write: async (n, d) => void disk.set(n, d) };
const report = (id: string, o: Partial<Feedback> = {}): Feedback => ({ ...makeFeedback({ ...EMPTY_FORM, title: 'Rad / springt: oft', what: 'GEHEIMTEXT', goals: 'ruhig' }, { id, at: '2026-12-17T18:00:00.000Z', place: 'Seite „Eintragen“', env: 'ES-zen · iPhone', steps: '' }), pid: 'p', ...o });
const profile = () => D.cleanProfile(JSON.parse(localStorage.getItem(KEY)!).profiles[0])!;
/** der Abgleich: das Telefon bekommt `post` vom Rechner */
const sync = () => { on(mac); const { post } = profile(); on(phone); const s = JSON.parse(phone.getItem(KEY)!); s.profiles[0].post = post; phone.setItem(KEY, JSON.stringify(s)); };
const atMac = async () => { on(mac); P.postHere('p'); return P.takePost('p', shelf); };
const atPhone = async () => { on(phone); P.postHere(null); await P.sendPost('p'); };
const files = () => Object.keys([...gists.values()][0]?.files ?? {}).filter((f) => f !== P.INFO);

beforeEach(async () => {
  gists = new Map(); calls = []; disk = new Map(); phone = mem(); mac = mem(); vi.stubGlobal('fetch', server);
  const s = D.addProfile(D.EMPTY, 'Probe', { kenn: { color: 2 }, accent: '#e4522c' }); s.profiles[0]!.id = 'p'; s.active = 'p'; const secret = await makeSecret('kennwort', undefined, 1000);
  for (const d of [phone, mac]) { d.setItem(KEY, JSON.stringify(s)); d.setItem('esource.zen.sync.v1', JSON.stringify({ p: { token: 't', login: 'x', gist: 'haupt', secret, seen: '', seenAt: '', marks: {}, at: 0 } })); }
});
describe('A368 Feedback kommt von selbst im Ordner an', () => {
  it('ohne verbundenen Ordner verlässt nichts das Gerät', async () => { on(phone); setFeedback(() => [report('mld1')]); await atPhone(); expect(calls).toEqual([]); });
  it('iPhone → Gist (verschlüsselt) → Ordner → Quittung → aufgeräumt', async () => {
    await atMac(); sync(); setFeedback(() => [report('mld1', { pics: ['data:image/jpeg;base64,AAAA'] })]); await atPhone();
    expect(files()).toEqual(['mld1.json']); expect(JSON.stringify([...gists.values()])).not.toMatch(/GEHEIMTEXT|springt|base64/); expect(feedbackNow()[0]!.arrived).toBeUndefined();
    expect(await atMac()).toBe(1); const md = [...disk.keys()].find((n) => n.endsWith('.md'))!; expect(md).toMatch(/^2026-12-17_\d\d-00_Wunsch_Rad-springt-oft_mld1\.md$/);
    expect(disk.get(md)).toContain('GEHEIMTEXT'); expect(disk.get(md)).toContain(md.replace('.md', '_Bild-1.jpg')); expect(disk.get(md.replace('.md', '_Bild-1.jpg'))).toBeInstanceOf(Blob);
    expect(await atMac()).toBe(0); await atPhone(); expect(feedbackNow()[0]!.arrived).toBe('2026-12-17T18:00:00.000Z'); expect(files()).toEqual([]);
    const n = calls.length; await atPhone(); expect(calls.length).toBe(n); // fertig: keine Abfragen mehr
  });
  it('geändert, während der Rechner die alte Fassung annimmt: die neue kommt nach, in dieselbe Datei', async () => {
    await atMac(); sync(); setFeedback(() => [report('mld1')]); await atPhone(); await atMac();
    on(phone); setFeedback((l) => l.map((f) => ({ ...f, title: 'Neuer Titel', changed: '2026-12-17T18:05:00.000Z' }))); await atPhone(); expect(await atMac()).toBe(1);
    expect(disk.size).toBe(1); expect([...disk.values()][0]).toContain('Neuer Titel'); await atPhone(); expect(feedbackNow()[0]!.arrived).toBe('2026-12-17T18:05:00.000Z');
  });
  it('gelöscht: unterwegs verschwindet es, im Ordner wird es gekennzeichnet, „Rückgängig“ hebt es auf', async () => {
    await atMac(); sync(); setFeedback(() => [report('weg1'), report('da01')]); await atPhone(); setFeedback((l) => l.filter((f) => f.id !== 'weg1')); await atPhone(); expect(files()).toEqual(['da01.json']);
    await atMac(); await atPhone(); const keep = feedbackNow(); setFeedback(() => []); expect(withdrawnNow()).toHaveLength(1); setFeedback(() => keep); expect(withdrawnNow()).toEqual([]);
    setFeedback(() => []); await atPhone(); await atMac(); await atMac(); expect([...disk.values()][0]).toMatch(/^> \*\*Zurückgezogen/); expect(disk.size).toBe(1); expect(files()).toEqual([]); expect(withdrawnNow()).toEqual([]);
  });
  it('am Rechner gemeldet: ohne Umweg in den Ordner; getrennter Ordner stoppt das Senden', async () => {
    on(mac); setFeedback(() => [report('mac1')]); expect(await atMac()).toBe(1); expect(files()).toEqual([]);
    P.stopPost('p'); sync(); calls = []; setFeedback(() => [report('mld1')]); await atPhone(); expect(calls).toEqual([]);
    await atMac(); expect(profile().post!.on).toBe(true); expect(gists.size).toBe(1);
  });
  it('anderes Kennwort: nicht lesbar, nicht quittiert, später neu geschickt', async () => {
    await atMac(); sync(); const c = JSON.parse(phone.getItem('esource.zen.sync.v1')!); const right = c.p.secret; c.p.secret = await makeSecret('alt', undefined, 1000); phone.setItem('esource.zen.sync.v1', JSON.stringify(c));
    setFeedback(() => [report('mld1')]); await atPhone(); expect(await atMac()).toBe(0); expect(files()).toHaveLength(1);
    c.p.secret = right; phone.setItem('esource.zen.sync.v1', JSON.stringify(c)); await atPhone(); expect(await atMac()).toBe(1);
  });
  it('gelöschtes Gist: der Rechner legt ein neues an', async () => { await atMac(); gists.clear(); await atMac(); sync(); expect(profile().post!.gist).toBe([...gists.keys()][0]); });
  it('nie ins Konto einer anderen Person; früher von Hand Gesendetes kommt nicht noch einmal', () => {
    const two = [{ id: 'a' }, { id: 'b' }]; expect([P.ownerOf('a', two), P.ownerOf(undefined, two), P.ownerOf('weg', [{ id: 'a' }]), P.ownerOf(undefined, [{ id: 'a' }])]).toEqual(['a', null, null, 'a']);
    expect(P.waits(report('x', { pid: undefined, sent: 'ja' }))).toBe(false); expect(P.waits(report('x', { sent: 'ja' }))).toBe(true); expect(P.waits(report('x', { pid: undefined }))).toBe(true);
    on(phone); setFeedback(() => [report('mld1')]); retag('p', 'q'); expect(feedbackNow()[0]!.pid).toBe('q');
  });
  it('der Weg steht in keiner Datei', () => { on(phone); const p = { ...profile(), post: { gist: 'abc', on: true, by: 'Mac', changed: 1 } }; const s = { ...D.EMPTY, profiles: [p] }; expect(JSON.stringify(D.fileOf(s, p))).not.toContain('abc'); for (const all of [true, false]) expect(outFile(s, p, all).text).not.toContain('"abc"'); expect(D.cleanProfile(p)!.post!.gist).toBe('abc'); });
});
