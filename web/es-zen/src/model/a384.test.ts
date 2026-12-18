/** A384: D1 abgerundet (Briefkasten löschen, Freundes-Code in Safari) und C1 (kurzer Code zwischen Freunden, Doc A382) */
import { describe, expect, it } from 'vitest';
import * as F from './friends';
import type * as D from './data';
import { PLACES, TOPICS } from './guide';
import box from './mailbox.ts?raw';
import sync from './sync.ts?raw';
import syncSheet from '../ui/SyncSheet.tsx?raw';
import profileSheets from '../ui/ProfileSheets.tsx?raw';
import friendsUi from '../ui/Friends.tsx?raw';
import getShare from '../ui/GetShare.tsx?raw';
import main from '../main.tsx?raw';
import privacy from '../ui/Privacy.tsx?raw';

const G1 = 'a'.repeat(32), G2 = 'b'.repeat(32);
const share = { app: 'es-zen-kachel' as const, v: 1 as const, tiles: [{ name: 'Hafermilch', cat: 'trinken' as const, units: ['ml'], ref: 'hafer' }], foods: [{ id: 'hafer', name: 'Hafermilch', cat: 'trinken', base: 'ml', per100: { kcal: { v: 46 } }, created: 1 }] as D.Food[] };
const friend = (o: Partial<F.Friend> = {}): F.Friend => ({ id: 'abcdef12', name: 'Maike', key: 'k', tag: '0123456789abcdef', gist: G2, made: 1, changed: 1, ...o });

describe('A384 C1 kurzer Code', () => {
  it('Code hat sechs Zeichen ohne 0/O/1/I/L und lässt sich wieder lesen', () => {
    for (let i = 0; i < 50; i++) { const c = F.newShort(); expect(c).toMatch(/^[2-9A-HJKMNP-Z]{3}-[2-9A-HJKMNP-Z]{3}$/); expect(F.shortOf(c)).toBe(c); }
    expect(F.CODE_ABC).not.toMatch(/[01OIL]/);
  });
  it('Eintippen: klein, ohne Strich, mit Leerzeichen geht; Falsches nicht', () => {
    expect(F.shortOf(' k7p 4qx ')).toBe('K7P-4QX');
    expect(F.shortOf('k7p4qx')).toBe('K7P-4QX');
    expect(F.shortOf('K7P–4QX')).toBe('K7P-4QX');
    expect(F.shortOf('K0P-4QX')).toBeNull();
    expect(F.shortOf('K7P-4Q')).toBeNull();
    expect(F.shortOf('K7P-4QXY')).toBeNull();
  });
  it('verschlüsselt mit dem Code: richtiger Code öffnet, falscher nicht; im Text steht nichts Lesbares', async () => {
    const t = await F.sealShort('K7P-4QX', { share, at: 5 });
    expect(t).not.toMatch(/Hafermilch/);
    expect((await F.openShort('K7P-4QX', t))?.share.tiles[0]!.name).toBe('Hafermilch');
    expect(await F.openShort('K7P-4QY', t)).toBeNull();
    expect((await F.openShort('K7P-4QX', t))?.share).not.toHaveProperty('from');
  });
  it('Dateiname: nur eine Prüfsumme des Codes, kein Code und kein Name', async () => {
    const h = await F.shortHash('K7P-4QX');
    expect(h).toMatch(/^[0-9a-f]{16}$/);
    const n = F.shortName(h, F.newMid(Date.UTC(2026, 11, 18)));
    expect(n).not.toMatch(/K7P|4QX/);
    expect(F.nameOf(n)).toMatchObject({ kind: 'c', hash: h });
  });
  it('gefunden wird nur, was nicht abgelaufen ist – die neueste zuerst', async () => {
    const at = Date.UTC(2026, 11, 18, 20); const h = await F.shortHash('K7P-4QX');
    const fresh = F.shortName(h, F.newMid(at - 3_600_000)); const newer = F.shortName(h, F.newMid(at - 60_000)); const old = F.shortName(h, F.newMid(at - F.CODE_MS - 1000));
    const other = F.shortName(await F.shortHash('AAA-AAA'), F.newMid(at));
    const hits = F.shortFind({ f1: [fresh, old, other], f2: [newer] }, h, at);
    expect(hits.map((x) => x.name)).toEqual([newer, fresh]);
    expect(hits[0]!.friend).toBe('f2');
  });
  it('im eigenen Briefkasten räumt planOf den Code nach einem Tag weg; bei Freunden ist er keine Kachel an mich', async () => {
    const at = Date.UTC(2026, 11, 18, 20); const h = await F.shortHash('K7P-4QX'); const f = friend();
    const keep = F.shortName(h, F.newMid(at - 1000)); const drop = F.shortName(h, F.newMid(at - F.CODE_MS - 1000));
    const plan = F.planOf({ list: [f], box: G1 }, [keep, drop], { [f.id]: [keep] }, at);
    expect(plan.drop).toEqual([drop]);
    expect(plan.read).toEqual([]);
  });
});

describe('A384 D1 Briefkasten', () => {
  it('fehlt der Briefkasten der anderen Seite: nur die Nummer weg, Freundschaft und Schlüssel bleiben', () => {
    const a: F.FriendArea = { list: [friend()] };
    const b = F.loseBox(a, ['abcdef12'], 9)!;
    expect(b.list[0]!.gist).toBeUndefined(); expect(b.list[0]!.key).toBe('k');
    expect(F.stateOf(b.list[0]!)).toBe('nobox');
    expect(F.loseBox(a, [], 9)).toBe(a);
  });
  it('neuer Briefkasten mit Freunden: Hinweis, bis „Verstanden“; wandert im Abgleich und in cleanFriends mit', () => {
    const a: F.FriendArea = { list: [friend()], box: G1, boxAt: 5, boxNew: 5 };
    expect(F.needsAnswer(a)).toBe(true);
    expect(F.needsAnswer({ ...a, boxNew: undefined })).toBe(false);
    expect(F.needsAnswer({ ...a, list: [] })).toBe(false);
    expect(F.cleanFriends(JSON.parse(JSON.stringify(a)))?.boxNew).toBe(5);
    expect(F.mergeFriends(a, { list: [], box: 'c'.repeat(32), boxAt: 2 })?.boxNew).toBe(5);
    expect(F.mergeFriends({ ...a, boxNew: undefined, boxAt: 9 }, a)?.boxNew).toBeUndefined();
  });
  it('gelöscht wird nur auf Wunsch und beim Profil-Löschen – nie beim bloßen Beenden', () => {
    expect(sync).toMatch(/export function disconnect\(pid: string\): void \{ setConn\(pid, null\); show\(pid, OFF\); \}/);
    expect(syncSheet).toMatch(/Beenden und Briefkasten löschen/);
    expect(syncSheet).toMatch(/dropBox\(p\.id, t\)/);
    expect(syncSheet.match(/dropBox\(/g)?.length).toBe(1);
    expect(profileSheets).toMatch(/M\.dropBox\(p\.id, t\)[^]*disconnect\(p\.id\)/);
    expect(box).toMatch(/lost\.push\(f\.id\)/);
    expect(box).toMatch(/boxNew: Date\.now\(\)/);
  });
  it('Freundes-Code als Link: eigenes Fenster, nie von selbst verbinden, kein Service Worker', () => {
    expect(main).toMatch(/!location\.hash\.startsWith\('#freund='\)/);
    const sheet = friendsUi.slice(friendsUi.indexOf('export function FriendLinkSheet'));
    expect(sheet).not.toMatch(/takeInvite|M\.lookNow|fetch\(/);
    expect(sheet).toMatch(/start=\{props\.invite\}/);
    expect(friendsUi).toMatch(/Link einfügen/);
  });
  it('kurzer Code: übernommen wird nur über die Vorschau, keine Quittung', () => {
    expect(getShare).toMatch(/findShort\(props\.pid!, c\)[^]*offerShare\(\{ \.\.\.hit\.letter\.share, from: hit\.from \}\)/);
    expect(getShare).not.toMatch(/takeShare/);
    expect(box).toMatch(/if \(w\.mid\.startsWith\(SHORT\)\) return;/);
    expect(box).toMatch(/const list = linked\(area\(pid\)\)\.filter\(\(f\) => f\.gist\)/);
  });
  it('Leitfaden und Datenschutz', () => {
    expect(PLACES['Code zum Freund werden']).toBeTruthy();
    const ids = TOPICS.map((t) => t.id);
    for (const id of ['fr-paste', 'fr-new', 'sh-short', 'sh-shortcode', 'gk-short', 'sy-box', 'fl-here', 'fl-app', 'fr-which']) expect(ids).toContain(id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(privacy).toMatch(/kurzen Code/); expect(privacy).toMatch(/Beenden und Briefkasten löschen/);
  });
});
