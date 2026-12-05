import { describe, expect, it } from 'vitest';

/**
 * V280 (F-267, allgemeine Regel „Zurück landet beim Auslöser“): In jedem Menü mit Seiten (`MenuPages`) bekommt beim
 * Zurückgehen (Zurück, ← oder Esc) der Eintrag den Fokus, der die Seite geöffnet hat – z. B. „Platz wählen …“ nach dem
 * Lageplan statt „‹ Zurück“. Vorwärts bleibt es beim ersten Eintrag der neuen Seite (NF-03).
 */
const read = async (rel: string): Promise<string> => {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  return String(fs.readFileSync(String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src/' + rel, 'utf8'));
};

describe('V280 Menü-Seiten: Zurück landet beim Auslöser', () => {
  it('MenuPages merkt sich den Auslöser jeder Seite und gibt den Seiten nur das eigene go', async () => {
    const s = await read('components/PanelFrame.tsx');
    const body = s.slice(s.indexOf('export function MenuPages'), s.indexOf('/** F-28: Ziele einer Verschiebung'));
    expect(body.includes('opener.current.set(next, { from: page, idx })')).toBe(true);
    expect(body.includes('if (back && back.from === next)')).toBe(true);
    expect(body.includes('(list[want.current] ?? list[0])?.focus()')).toBe(true);
    expect(body.includes('props.children(page, go)')).toBe(true);
    expect(body.includes('props.children(page, setPage)')).toBe(false);
  });
});
