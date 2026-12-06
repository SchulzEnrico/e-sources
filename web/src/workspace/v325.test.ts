import { describe, expect, it } from 'vitest';
import * as Pr from './pruefliste';
import { APP_VERSION } from './feedback';

// V325: Meldungen am Ort bekommen ihren Zeitgeber über useNoticeTimer – er überlebt den Probeabbau von React
// (StrictMode) und läuft bei jeder Meldung höchstens die normale Meldezeit (Regel „keine Meldung länger als 2 s“).

const fsMod = async (): Promise<any> => {
  const fsName = 'node:fs';
  return import(/* @vite-ignore */ fsName);
};
const root = (): string => String((globalThis as any).process.cwd()).replace(/\/src\/?.*$/, '') + '/src/';
const src = async (rel: string): Promise<string> => String((await fsMod()).readFileSync(root() + rel, 'utf8'));

describe('V325 useNoticeTimer', () => {
  it('merkt sich den Zeitgeber und startet ihn beim Einhängen neu', async () => {
    const s = await src('components/useNoticeTimer.ts');
    expect(s).toContain('if (armed.current) run(armed.current);');
    expect(s).toContain('return () => window.clearTimeout(id.current);');
    expect(s).toContain('noticeLater(');
  });
  it('allgemeine Regel: keine Komponente startet einen Meldungs-Zeitgeber mehr per Ref', async () => {
    const fs = await fsMod();
    const dir = root() + 'components/';
    const bad: string[] = [];
    for (const f of fs.readdirSync(dir) as string[]) {
      if (!/\.tsx?$/.test(f) || f === 'useNoticeTimer.ts') continue; // der Hook selbst ist die erlaubte Stelle
      const s = String(fs.readFileSync(dir + f, 'utf8'));
      if (/\w+\.current = noticeLater\(/.test(s)) bad.push(f + ': noticeLater per Ref');
      if (/setMsg\(null\), \d{4,}\)/.test(s)) bad.push(f + ': feste Meldezeit');
    }
    expect(bad).toEqual([]);
  });
  it('Sortier-Hinweis am Rad (beim Einhängen gesetzt) und Gedankenparkplatz nutzen den Hook', async () => {
    for (const f of ['ArrangedWheel.tsx', 'ParkingLot.tsx', 'PlanBar.tsx', 'Pad.tsx', 'SheetViews.tsx']) {
      expect(await src('components/' + f)).toContain('const timer = useNoticeTimer();');
    }
    expect(await src('components/ParkingLot.tsx')).not.toContain('2600');
  });
});

describe('V325 Prüfliste und Version', () => {
  it('neuer Punkt 207 am Ende', () => {
    expect(Pr.PRUEFLISTE.slice(206, 207).map((p) => p.nr)).toEqual([207]);
    expect(Pr.PRUEFLISTE.length).toBeGreaterThanOrEqual(207);
  });
  it('APP_VERSION ab V325', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(325));
});
