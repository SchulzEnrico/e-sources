// @ts-expect-error Node-Modul nur im Test (vitest läuft in Node, die App selbst braucht keine Node-Typen)
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { keepProfile, mergeWorkspaces, parseSyncStamps, stampChanges } from './merge';
import { setProfile, type Profile } from './profile';
import { defaultWorkspace } from './workspace';
import type { Workspace } from './types';

const BILD = 'data:image/jpeg;base64,AAAA';
const leer = (): Workspace => defaultWorkspace();
/** Bedienung auf einem Gerät: ändern und stempeln wie der Reducer */
const tut = (ws: Workspace, change: Partial<Profile>, at: number) => stampChanges(ws, setProfile(ws, change), at);
const fuehre = (h: Workspace, t: Workspace, hereNewer: boolean) => mergeWorkspaces(h, t, { hereNewer, syncedAt: 0, now: 1e6 }).ws;

describe('A483: Profilbild im Abgleich', () => {
  const start = setProfile(leer(), { name: 'Enrico' });
  it('ein neuerer Stand ohne Bild löscht das Bild nicht (Fehler bis A482)', () => {
    const mit = tut(start, { photo: BILD }, 100);
    const neuer = tut(start, { greet: false }, 200);
    for (const ws of [fuehre(mit, neuer, false), fuehre(neuer, mit, true)]) {
      expect(ws.profile?.photo).toBe(BILD);
      expect(ws.profile?.greet).toBe(false);
      expect(ws.profile?.name).toBe('Enrico');
    }
  });
  it('auch ohne Zeiten bleibt ein gesetztes Bild', () => {
    const mit = setProfile(start, { photo: BILD });
    expect(fuehre(mit, start, false).profile?.photo).toBe(BILD);
    expect(fuehre(start, mit, true).profile?.photo).toBe(BILD);
  });
  it('ein entferntes Bild bleibt weg, auch nach dem Speichern und viel später', () => {
    const mit = tut(start, { photo: BILD }, 100);
    const ohne = tut(mit, { photo: undefined }, 200);
    const gelesen = { ...ohne, sync: parseSyncStamps(JSON.parse(JSON.stringify(ohne.sync))) };
    const ws = mergeWorkspaces(mit, gelesen, { hereNewer: true, syncedAt: 0, now: 200 + 90 * 864e5 }).ws;
    expect(ws.profile?.photo).toBeUndefined();
    expect(ws.sync?.t?.profile?.ich.photo).toBe(200);
  });
  it('das zuletzt gewählte Bild gilt', () => {
    const a = tut(start, { photo: BILD }, 100);
    const b = tut(a, { photo: `${BILD}BBBB` }, 300);
    expect(fuehre(a, b, true).profile?.photo).toBe(`${BILD}BBBB`);
  });
  it('Kennfarbe und eigene Farbe sind eine Wahl', () => {
    const eigene = setProfile(start, { hex: '#123456' });
    const feste = tut(start, { color: 3 }, 100);
    const p = fuehre(eigene, feste, true).profile;
    expect(p?.color).toBe(3);
    expect(p?.hex).toBeUndefined();
  });
  it('Holen ohne eigene Änderung: ein Gerät mit älterer Fassung nimmt das Bild nicht weg', () => {
    const mit = tut(start, { photo: BILD }, 100);
    expect(keepProfile(start, mit).profile?.photo).toBe(BILD);
    const ohne = tut(mit, { photo: undefined }, 200);
    expect(keepProfile(ohne, mit).profile?.photo).toBeUndefined();
    expect(keepProfile(leer(), leer()).profile).toBeUndefined();
  });
  it('ein Klick ohne Änderung am Profil setzt keine Zeit', () => {
    expect(stampChanges(start, { ...start, profile: { ...start.profile! } }, 5).sync).toBeUndefined();
  });
});

describe('A483: Fehler, die nur die gebaute Fassung zeigt', () => {
  it('hinter der englischen Wortliste steht kein Text mehr, sonst startet E-Sources auf Englisch nicht', () => {
    const s = readFileSync('src/workspace/terms.ts', 'utf8');
    const nach = s.slice(s.indexOf('if (isEnglish()) overlay('));
    expect(nach.length).toBeGreaterThan(20);
    expect(nach).not.toMatch(/^export /m);
  });
  it('Bilder aus „public“ tragen die Adresse der Fassung (online liegt E-Sources unter /e-sources/)', () => {
    const eigene = (readdirSync('public') as string[]).filter((f) => /\.(svg|png)$/.test(f));
    const dateien = ['src/main.tsx', 'src/App.tsx', ...(readdirSync('src/components') as string[]).filter((f) => /\.tsx$/.test(f)).map((f) => `src/components/${f}`)];
    for (const d of dateien) {
      const s = readFileSync(d, 'utf8');
      for (const f of eigene) expect(s.includes(`"/${f}"`) || s.includes(`'/${f}'`), `${d}: /${f}`).toBe(false);
    }
  });
});
