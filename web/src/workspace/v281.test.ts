import { describe, expect, it } from 'vitest';

/**
 * V281 (F-267, allgemeine Regel „Nach dem Verwerfen ist Rückgängig erreichbar“, erweitert V274/V278): Verwirft man
 * etwas, steht der Fokus danach auf „Rückgängig“ der Meldung am Ort – auch wenn die Notiz dabei zugeht (neue Notiz
 * verworfen, „Verwerfen“ aus der Nachfrage beim Schließen) und im Dokument (Änderungen verworfen).
 */
const read = async (rel: string): Promise<string> => {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  return String(fs.readFileSync(String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src/' + rel, 'utf8'));
};

describe('V281 Verwerfen: Fokus auf Rückgängig', () => {
  it('focusUndo sucht vom nächsten noch vorhandenen Vorfahren aus, nie über das eigene Fenster hinaus', async () => {
    const s = await read('components/keepFocus.ts');
    const body = s.slice(s.indexOf('export function focusUndo'), s.indexOf('/** V275: Grenze der Suche'));
    expect(body.includes("sel = '.note__undo'")).toBe(true);
    expect(body.includes('chain.find((r) => r.isConnected)')).toBe(true);
    expect(body.includes('start.closest(BOUNDARY)')).toBe(true);
    expect(body.includes('if (r === stop) break;')).toBe(true);
    expect(body.includes('!home?.isConnected')).toBe(true);
  });
  it('Notiz: neue Notiz verworfen bzw. nach „Verwerfen“ geschlossen → Fokus auf Rückgängig', async () => {
    const s = await read('components/NoteTab.tsx');
    const body = s.slice(s.indexOf('const discard = (then'), s.indexOf('const close = () =>'));
    expect(body.includes('if (wasNew || then) focusUndo(rootEl.current);')).toBe(true);
    expect(body.indexOf('focusUndo(rootEl.current)')).toBeLessThan(body.indexOf('draft.onClose()'));
  });
  it('Dokument: „Verwerfen“ gibt den Fokus an Rückgängig', async () => {
    const s = await read('components/DocView.tsx');
    const body = s.slice(s.indexOf('const discard = ('), s.indexOf('const toOriginal'));
    expect(body.includes('focusUndo(e?.currentTarget)')).toBe(true);
    expect(s.includes('onClick={(e) => discard(e)}')).toBe(true);
  });
  it('Meldung mit dem Fokus bleibt stehen (noticeLater → whenFree, auch „bis zum nächsten Klick“)', async () => {
    const s = await read('workspace/flash.ts');
    const body = s.slice(s.indexOf('export function noticeLater'), s.indexOf('/** V281: Teile einer Meldung'));
    expect(body.includes('window.setTimeout(() => whenFree(close, wait), wait)')).toBe(true);
    // V309: „bis zum nächsten Klick“ gibt es nicht mehr – höchstens POPUP_MAX (2 s), Fokus/Zeiger halten weiter an
    expect(body.includes('popupMs(')).toBe(true);
    expect(body.includes('window.setTimeout(close,')).toBe(false);
    const F = await import('./flash');
    const fake = (inMsg: boolean): any => ({ tagName: 'BUTTON', closest: (sel: string) => (inMsg && sel === F.NOTICE_PARTS ? {} : null) });
    expect(F.heldBy(fake(true))).toBe(true);
    expect(F.heldBy(fake(false))).toBe(false);
    expect(F.heldBy(null)).toBe(false);
    expect(F.heldBy({ tagName: 'BODY', closest: () => ({}) } as any)).toBe(false);
  });
});
