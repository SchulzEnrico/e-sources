// V350 (Lehre 99): Präsentation – ältere, unsichtbar weiterlaufende Präsentations-Dokumente schreiben nicht mehr mit.
// Online gefunden (Lauf 409): unter esource.praes.crm.v1 schrieben zwei fremde Dokumente im Wechsel (Rückmeldungen 9 und 10 im Wechsel),
// der Paarvergleich sprang dadurch zurück. Abhilfe: eigener Speicherplatz v2 + Bau-Kennung je Stand.
import { describe, expect, it } from 'vitest';
import { fromThisBuild } from '../../praesentation/src/workspace/storage';

// wie v338.test.ts: node:fs nur dynamisch laden – sonst scheitert tsc beim Bauen (keine Node-Typen in der App)
async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const root = String((globalThis as any).process.cwd()).replace(/\/src\/?.*$/, '');
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

describe('V350 Präsentation: eine andere Fassung schreibt nicht mit', () => {
  it('Stand derselben Fassung wird übernommen, fremde und ungestempelte nicht', () => {
    expect(fromThisBuild(JSON.stringify({ _b: 'B1', notes: [] }), 'B1', true)).toBe(true);
    expect(fromThisBuild(JSON.stringify({ _b: 'B0', notes: [] }), 'B1', true)).toBe(false);
    expect(fromThisBuild(JSON.stringify({ notes: [] }), 'B1', true)).toBe(false);
    expect(fromThisBuild('kaputt', 'B1', true)).toBe(false);
    expect(fromThisBuild(null, 'B1', true)).toBe(true);
  });
  it('außerhalb der Präsentation bleibt alles wie bisher', () => {
    expect(fromThisBuild(JSON.stringify({ notes: [] }), 'B1', false)).toBe(true);
  });
  it('eigener Speicherplatz v2; Ereignis, Aufwachen und Zusammenführen prüfen die Fassung', async () => {
    expect(await src('praesentation/src/workspace/demoMode.ts')).toContain("'esource.praes.crm.v2'");
    const st = await src('praesentation/src/workspace/storage.ts');
    expect(st).toContain('let next = stampBuild(ws);');
    expect(st).toContain('prev !== HOLD.known && fromThisBuild(prev)');
    expect(st).toContain('if (cur !== null && !fromThisBuild(cur)) return (warnForeign(), null);');
    expect(st).toContain('HOLD.known = stampBuild(ws);');
    expect(await src('praesentation/src/workspace/useWorkspace.ts')).toContain('if (!fromThisBuild(e.newValue)) return warnForeign();');
  });
});

// V350 (Enrico 11:00–11:08): Ausgangsstand mit früheren Nachbefragungen, Ampeln, Gruppenwechsel
import { crmDemoWorkspace } from '../../praesentation/src/workspace/crmDemo';
import { groupTurn, loopTone, npsBoard, npsTone, openLoops } from '../../praesentation/src/workspace/crm';
import { scoreRows, tenths } from '../../praesentation/src/workspace/scoring';

describe('V350 Ausgangsstand und Ampeln', () => {
  const WS = crmDemoWorkspace(new Date('2026-12-17T09:00:00Z'));
  it('NPS +11, Scoring unverändert, 8 offene Schleifen', () => {
    expect(npsBoard(WS).total.nps).toBe(11);
    expect(scoreRows(WS).map((r) => `${r.name.slice(0, 2)} ${tenths(r.score10)}`).join(' · ')).toBe('T2 3,3 · T4 3,1 · T3 3,0 · T1 2,8 · T6 2,7 · T5 1,8');
    expect(openLoops(WS).length).toBe(8);
  });
  it('Gruppenwechsel: Herr I. Opponent → Promotor, Frau C. Neutral → Opponent, Herr H. Promotor → Neutral', () => {
    const fb = WS.feedback ?? [];
    expect(groupTurn(fb, 'dp-i')).toMatchObject({ from: 4, to: 9, g0: 'k', g1: 'p' });
    expect(groupTurn(fb, 'dp-c')).toMatchObject({ from: 7, to: 5, g0: 'n', g1: 'k' });
    expect(groupTurn(fb, 'dp-h')).toMatchObject({ from: 9, to: 7, g0: 'p', g1: 'n' });
    expect(groupTurn(fb, 'dp-a')).toBeNull();
  });
  it('Ampeln: NPS bis 0 rot, bis +19 gelb, ab +20 grün; Schleifen bis 3 grün, 4–8 gelb, ab 9 rot', () => {
    expect([npsTone(0), npsTone(11), npsTone(20)]).toEqual(['bad', 'mid', 'good']);
    expect([loopTone(0), loopTone(3), loopTone(8), loopTone(9)]).toEqual(['good', 'good', 'mid', 'bad']);
  });
});
