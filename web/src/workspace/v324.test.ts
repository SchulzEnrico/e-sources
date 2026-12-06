import { describe, expect, it } from 'vitest';
import * as Pr from './pruefliste';
import { APP_VERSION } from './feedback';
import { SPREAD_TEXT as T } from './terms';
import { EN } from './terms.en';

// V324: Rückgängig in der Planzeile führt den Fokus zum auslösenden Knopf zurück; Ansage beim Zurücklegen;
// Meldung am Desk (useMsg) hängt ihren Zeitgeber an die Meldung selbst.

const src = async (rel: string): Promise<string> => {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  return String(fs.readFileSync(String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src/' + rel, 'utf8'));
};

describe('V324 Planzeile: Rückgängig und Fokus', () => {
  it('jede Aktion mit Rückgängig nennt ihren Knopf, Rückgängig fokussiert ihn wieder', async () => {
    const s = await src('components/PlanBar.tsx');
    expect(s).toContain("'.planbar__pull');");
    expect(s).toContain("'.planbar__redo');");
    expect(s).toContain("'.planbar__drop');");
    expect(s).toContain('onClick={() => undoNow(msg)}');
    expect(s).toMatch(/querySelector<HTMLElement>\(m\.back \?\? '\.planbar__btn'\)/);
  });
  it('Zurücklegen hat eine eigene Ansage (de und en)', async () => {
    const s = await src('components/PlanBar.tsx');
    expect(s).toContain('say(T.pullUndone(title))');
    expect(T.pullUndone('A')).toBe('„A“ zurückgelegt – wieder an ihrem Plan-Tag.');
    expect((EN as any).SPREAD_TEXT.pullUndone('A')).toBe('“A” put back – on its plan day again.');
  });
});

describe('V324 Meldung am Desk', () => {
  it('Zeitgeber hängt an der Meldung (Effekt auf msg), nicht an einem Ref', async () => {
    const s = await src('components/DeskProject.tsx');
    const body = s.slice(s.indexOf('export function useMsg'), s.indexOf('export function MsgLine'));
    expect(body).toContain('}, [msg]);');
    expect(body).toContain('return () => window.clearTimeout(t);');
    expect(body).not.toContain('useRef');
  });
});

describe('V324 Prüfliste und Version', () => {
  it('neue Punkte 205 und 206 am Ende', () => {
    expect(Pr.PRUEFLISTE.slice(204, 206).map((p) => p.nr)).toEqual([205, 206]);
    expect(Pr.PRUEFLISTE.length).toBeGreaterThanOrEqual(206);
  });
  it('APP_VERSION ab V324', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(324));
});
