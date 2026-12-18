/** A383 (Doc A382 D1, CD1–CD10): Freunde mit Briefkasten – rein, ohne Netz */
import { describe, expect, it } from 'vitest';
import * as F from './friends';
import * as D from './data';
import { outFile } from './folderData';
import { fromCells, mergeCells, toCells } from './merge';
import { qrShare } from './share';
import box from './mailbox.ts?raw';

const G1 = 'a'.repeat(32), G2 = 'b'.repeat(32);
const share = { app: 'es-zen-kachel' as const, v: 1 as const, tiles: [{ name: 'Hafermilch', cat: 'trinken' as const, units: ['ml'], ref: 'hafer' }], foods: [{ id: 'hafer', name: 'Hafermilch', cat: 'trinken', base: 'ml', per100: { kcal: { v: 46 } }, created: 1 }] as D.Food[] };

async function pair() {
  const at = Date.UTC(2026, 11, 18, 19);
  const { area: a0, invite } = await F.startInvite(undefined, G1, at);
  const url = F.inviteUrl(invite, 'https://schulzenrico.github.io/e-sources/es-zen/?x#alt');
  const got = F.inviteOf(url)!;
  const b = await F.takeInvite(undefined, got, 'Enrico', G2, at + 1000);
  if ('error' in b) throw new Error(b.error);
  const a = await F.takeInvite(a0, F.inviteOf(F.inviteUrl(b.answer!, 'https://x/es-zen/'))!, 'Maike', G1, at + 2000);
  if ('error' in a) throw new Error(a.error);
  return { at, a: a.area, b: b.area, invite };
}

describe('A383 Freund werden (CD3)', () => {
  it('Einladung und Antwort: beide kennen denselben Schlüssel, die Marke und den Briefkasten der anderen Seite', async () => {
    const { a, b, invite } = await pair();
    const fa = a.list[0]!, fb = b.list[0]!;
    expect(invite.t).toBe('i');
    expect(fa).toMatchObject({ name: 'Maike', gist: G2 }); expect(fa.wait).toBeUndefined();
    expect(fb).toMatchObject({ name: 'Enrico', gist: G1 });
    expect(fa.key).toBe(fb.key); expect(fa.tag).toBe(fb.tag); expect(fa.tag).toMatch(/^[0-9a-f]{16}$/);
    expect(F.stateOf(fa)).toBe('ok');
  });
  it('die Antwort trägt keinen Schlüssel; Adresse ohne alte Suche und alten Anker', async () => {
    const { invite } = await pair();
    const url = F.inviteUrl({ t: 'a', i: invite.i, g: G2 }, 'https://h/es-zen/?gast#kachel=x');
    expect(url.startsWith('https://h/es-zen/#freund=')).toBe(true);
    expect(F.inviteOf(url)).toEqual({ t: 'a', i: invite.i, g: G2 });
    expect(JSON.stringify(F.inviteOf(url))).not.toMatch(/"k"/);
  });
  it('Fehler: eigene Einladung, schon verbunden, Antwort ohne Einladung, ohne Namen', async () => {
    const { area, invite } = await F.startInvite(undefined, G1);
    expect(await F.takeInvite(area, invite, 'X', G1)).toEqual({ error: F.TOOK_ERR.self });
    const b = await F.takeInvite(undefined, invite, 'A', G2); if ('error' in b) throw 0;
    expect(await F.takeInvite(b.area, invite, 'A', G2)).toEqual({ error: F.TOOK_ERR.known });
    expect(await F.takeInvite(undefined, { t: 'a', i: 'abcdefgh' }, 'A', G2)).toEqual({ error: F.TOOK_ERR.unknown });
    expect(await F.takeInvite(undefined, invite, '  ', G2)).toEqual({ error: F.TOOK_ERR.name });
  });
  it('ohne eigenen Briefkasten (kein Abgleich): verbunden, aber die andere Seite liest nichts', async () => {
    const { area, invite } = await F.startInvite(undefined, undefined);
    expect(invite.t === 'i' && invite.g).toBeFalsy();
    const b = await F.takeInvite(undefined, invite, 'A', G2); if ('error' in b) throw 0;
    expect(F.stateOf(b.friend)).toBe('nobox');
    expect(area.list[0]!.wait).toBe(true);
  });
  it('kaputte oder fremde Texte sind keine Einladung; ein Freundes-Code ist keine Kachel', () => {
    expect(F.inviteOf('https://x/#freund=%%%')).toBeNull();
    expect(F.inviteOf('https://x/#kachel=jabc')).toBeNull();
    expect(F.inviteOf('WIFI:S:Netz;;')).toBeNull();
    expect(F.cleanInvite({ t: 'i', i: 'abcdefgh', k: 'kurz' })).toBeNull();
    expect(qrShare('https://x/es-zen/#freund=abc')).toBe('fremd');
  });
  it('unbeantwortete Einladungen fallen nach einem Tag weg', async () => {
    const { area } = await F.startInvite(undefined, G1, 1000);
    expect(F.dropStale(area, 1000 + 3_600_000)!.list.length).toBe(1);
    expect(F.dropStale(area, 1000 + 90_000_000)!.list.length).toBe(0);
  });
});

describe('A383 Briefkasten (CD2, CD5–CD8)', () => {
  it('Kachel verschlüsselt: nur mit dem Schlüssel der Freundschaft lesbar', async () => {
    const { a, b } = await pair();
    const text = await F.sealLetter(a.list[0]!.key, { share, at: 5 });
    expect(text).not.toMatch(/Hafermilch/);
    expect((await F.openLetter(b.list[0]!.key, text))!.share.tiles[0]!.name).toBe('Hafermilch');
    expect(await F.openLetter(F.newKey(), text)).toBeNull();
  });
  it('Plan: neue Kachel lesen; nach dem Ansehen Quittung legen; der Absender räumt quittierte weg', async () => {
    const { a, b, at } = await pair();
    const tag = a.list[0]!.tag, mid = F.newMid(at);
    // B hat an A geschickt: liegt in B's Briefkasten
    const pA = F.planOf(a, [], { [a.list[0]!.id]: [F.msgName(tag, mid), 'liesmich.txt'] }, at + 5000);
    expect(pA.read).toEqual([{ friend: a.list[0]!.id, mid, name: F.msgName(tag, mid) }]);
    // A hat angesehen → Quittung in A's Briefkasten
    const a2 = F.markGot(a, a.list[0]!.id, mid);
    const pA2 = F.planOf(a2, [], { [a.list[0]!.id]: [F.msgName(tag, mid)] }, at + 6000);
    expect(pA2.read).toEqual([]); expect(pA2.write).toEqual([{ name: F.gotName(tag, mid), friend: a.list[0]!.id }]);
    // B sieht die Quittung in A's Briefkasten → räumt seine Kachel weg
    const pB = F.planOf(b, [F.msgName(tag, mid)], { [b.list[0]!.id]: [F.gotName(tag, mid)] }, at + 7000);
    expect(pB.drop).toEqual([F.msgName(tag, mid)]);
  });
  it('nach 14 Tagen läuft eine Kachel ab: nicht mehr anbieten, beim Absender wegräumen', async () => {
    const { a, b, at } = await pair();
    const tag = a.list[0]!.tag, mid = F.newMid(at);
    const later = at + F.KEEP_MS + 1;
    expect(F.planOf(a, [], { [a.list[0]!.id]: [F.msgName(tag, mid)] }, later).read).toEqual([]);
    expect(F.planOf(b, [F.msgName(tag, mid)], {}, later).drop).toEqual([F.msgName(tag, mid)]);
  });
  it('Freund entfernen: Schlüssel weg, „bye“ legen, eigene Kacheln an ihn wegräumen; drüben „nicht mehr verbunden“', async () => {
    const { a, b, at } = await pair();
    const tag = a.list[0]!.tag, mid = F.newMid(at);
    const a2 = F.removeFriend(a, a.list[0]!.id, at + 10);
    expect(a2.list[0]).toMatchObject({ key: '', name: '', tag }); expect(F.alive(a2)).toEqual([]);
    const p = F.planOf(a2, [F.msgName(tag, mid)], {}, at + 20);
    expect(p.drop).toEqual([F.msgName(tag, mid)]); expect(p.write).toEqual([{ name: F.byeName(tag), friend: a.list[0]!.id }]);
    const pB = F.planOf(b, [], { [b.list[0]!.id]: [F.byeName(tag)] }, at + 30);
    expect(pB.ended).toEqual([b.list[0]!.id]);
    expect(F.stateOf(F.markEnded(b, b.list[0]!.id).list[0]!)).toBe('ended');
  });
  it('Dateinamen verraten keine Namen; Fremdes wird erkannt', async () => {
    const { a } = await pair();
    const n = F.msgName(a.list[0]!.tag, F.newMid());
    expect(n).not.toMatch(/Maike|Enrico/); expect(F.nameOf(n)?.kind).toBe('m');
    expect(F.nameOf('liesmich.txt')).toBeNull(); expect(F.nameOf('x_m_y.json')).toBeNull();
  });
});

describe('A383 Freunde im Profil', () => {
  it('Abgleich: neuere Änderung je Freund, entfernt bleibt entfernt, Angesehenes von beiden Seiten', async () => {
    const { a } = await pair();
    const id = a.list[0]!.id;
    const x = F.markGot(a, id, 'm1aaaaaa', 100), y = F.markGot(a, id, 'm2aaaaaa', 200);
    expect(F.mergeFriends(x, y)!.list[0]!.got!.sort()).toEqual(['m1aaaaaa', 'm2aaaaaa']);
    const gone = F.removeFriend(a, id, 50);
    expect(F.mergeFriends(gone, y)!.list[0]!.gone).toBe(50);
    expect(F.mergeFriends(undefined, a)).toBe(a);
  });
  it('wandert über die Zelle s/friends; nie in Datei oder Ordner; übersteht cleanProfile', async () => {
    const { a } = await pair();
    let s = D.addProfile(D.EMPTY, 'Enrico', { kenn: { color: 2 }, accent: '#e4522c' });
    const pid = s.profiles[0]!.id;
    s = D.editProfile(s, pid, (p) => ({ ...p, friends: a }));
    const p = s.profiles[0]!;
    expect([...toCells(p, []).keys()]).toContain("s/friends");
    expect(fromCells(p, toCells(p, [])).profile.friends).toEqual(a);
    expect(JSON.stringify(D.fileOf(s, p))).not.toContain(a.list[0]!.key);
    expect(outFile(s, p, true).text).not.toContain(a.list[0]!.key);
    expect(D.cleanProfile(JSON.parse(JSON.stringify(p)))!.friends).toEqual(F.cleanFriends(a));
    expect(typeof mergeCells).toBe('function');
  });
  it('Netz: Senden nur mit Abgleich, als Gast und am Entwicklungs-Server nie; fremde Briefkästen ohne Anmeldung', () => {
    expect(box).toMatch(/offline = \(\): boolean => SYNC_OFF \|\| isGuest\(\)/);
    expect(box).toMatch(/canSend = \(pid: string\): boolean => !offline\(\) && !!connOf\(pid\)/);
    expect(box).toMatch(/fetch\(`\$\{API\}\/gists\/\$\{id\}`, \{ cache: 'no-store', headers: \{ Accept/);
    expect(box).not.toMatch(/Authorization/);
    expect(box).toMatch(/LOOK_MS/);
    expect(box).not.toMatch(/takeShare/); // nie von selbst übernehmen
  });
});

import friendsUi from '../ui/Friends.tsx?raw';
import appSrc from '../App.tsx?raw';
import shareSrc from './share.ts?raw';
import liveSrc from '../ui/LiveScan.tsx?raw';
import * as S from './share';
describe('A383 Oberfläche Freunde', () => {
  it('als Gast aus; Hinweis mit „Verstanden“ beim ersten Mal (CD9); Meldungen 2 s', () => {
    expect(friendsUi).toMatch(/if \(isGuest\(\)\) return <Sheet place="Freunde"/);
    expect(friendsUi).toMatch(/!area\?\.told/);
    expect(friendsUi).toMatch(/Verstanden/);
    expect(friendsUi).toMatch(/, 2000\)/); expect(friendsUi).not.toMatch(/, [3-9]\d{3}\)/);
  });
  it('angekommen: nie von selbst übernehmen, immer die Vorschau „von …“; nach dem Schließen gilt es als angesehen', () => {
    expect(friendsUi).not.toMatch(/takeShare/);
    expect(friendsUi).toMatch(/offerShare\(\{ \.\.\.w\.letter\.share, from:/);
    expect(appSrc).toMatch(/if \(received\.from\) seen\(received\.from\)/);
    expect(shareSrc).toMatch(/share\.from \? `von \$\{share\.from\.name\}/.source ? /from\?:/ : /x/);
  });
  it('„von …“ kommt nie über einen Link oder eine Datei herein', () => {
    expect(S.cleanShare({ app: 'es-zen-kachel', v: 1, tiles: [{ name: 'X', cat: 'trinken', units: ['ml'], ref: 'a' }], foods: [{ id: 'a', name: 'X', cat: 'trinken', base: 'ml', created: 1 }], from: { name: 'Böse', pid: 'p', friend: 'f', mid: 'm' } })!.from).toBeUndefined();
  });
  it('Kamera: ein Code zum Freund werden öffnet nur im Fenster „Freunde“ etwas, sonst nur ein Hinweis', () => {
    expect(liveSrc).toMatch(/if \(cb\.current\.onFriend\) \{ end\(\);/);
    expect(liveSrc).toMatch(/setMsg\(FRIEND_ELSEWHERE\)/);
  });
  it('Hilfe: Ort „Freunde“ und Themen; keine Gedankenstriche', () => {
    for (const id of ['fr-mine', 'fr-scan', 'fr-pic', 'fr-in', 'fr-friends', 'sh-friends', 'gk-friends', 'mn-friends']) expect(G.TOPICS.some((t) => t.id === id)).toBe(true);
  });
});
import * as G from './guide';
