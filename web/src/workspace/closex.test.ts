import { describe, expect, it } from 'vitest';

/**
 * V244 (Enrico 01.12.2026 18:47): „Alle Fenster so aufbauen, dass das X zum Schließen oben links ist wie in den Slots.“
 * Das X steht im Code als erstes Element des Kopfs – so stimmen Ansicht und Tab-Reihenfolge (Tastatur, VoiceOver).
 */
const WINDOWS: [file: string, head: string, x: string][] = [
  ['Cases', 'help__head', 'help__x'],
  ['Closed', 'help__head', 'help__x'],
  ['ColorPicker', 'help__head', 'help__x'],
  ['Colors', 'help__head', 'help__x'],
  ['Design', 'help__head', 'help__x'],
  ['DeskLayouts', 'help__head', 'help__x'],
  ['FocusRule', 'help__head', 'help__x'],
  ['Help', 'help__head', 'help__x'],
  ['ImportBookmarks', 'help__head', 'help__x'],
  ['Profile', 'help__head', 'help__x'],
  ['SlotMachine', 'help__head', 'help__x'],
  ['SortHelp', 'help__head', 'help__x'],
  ['Sync', 'help__head', 'help__x'],
  ['TransferPick', 'help__head', 'help__x'],
  ['SheetViews', 'cardwin__head', 'cardwin__x'],
  ['FeedbackCard', 'cardwin__head', 'cardwin__x'],
  ['Bookmarks', 'drawer__head', 'drawer__x'],
  ['NotesCockpit', 'overview__pick-head', 'overview__x'],
  ['Overview', 'overview__pick-head', 'overview__x'],
  ['Inspector', 'insp__head', 'insp__close'],
  ['DeskClock', 'clk-sheet__head', 'clk-sheet__x'],
  ['FeedbackQuick', 'fbq__head', 'help__x'],
];

describe('V244: Schließen-X oben links in allen Fenstern', () => {
  it('das X ist das erste Element im Kopf', async () => {
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName);
    const proc: any = (globalThis as any).process;
    const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src/components';
    const bad: string[] = [];
    for (const [file, head, x] of WINDOWS) {
      const src: string = fs.readFileSync(`${root}/${file}.tsx`, 'utf8');
      const h = src.indexOf(`className="${head}"`);
      const open = src.indexOf('>', h);
      const next = src.slice(open + 1).match(/<([A-Za-z]+)[^>]*?>|\{[^}]*\(/);
      if (h < 0 || !next || !next[0].includes(`className="${x}"`)) bad.push(file);
    }
    expect(bad).toEqual([]);
  });
  it('Pad: das X steht vor dem Symbol; das Dock behält rechts „Einklappen“', async () => {
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName);
    const proc: any = (globalThis as any).process;
    const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src/components';
    const src: string = fs.readFileSync(`${root}/Pad.tsx`, 'utf8');
    expect(src.indexOf('onClick={closePad} title=')).toBeLessThan(src.indexOf('className="pad__iconwrap"'));
    expect(src.indexOf('onClick={dock.onFold}')).toBeGreaterThan(src.indexOf('{headOvf.knob}'));
  });
});
