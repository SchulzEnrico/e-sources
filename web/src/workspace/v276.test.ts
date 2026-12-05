import { describe, expect, it } from 'vitest';
import { BACK_MS, COMMIT_MS, ROLL_IDLE_MS, outsideMay } from './modeWheel';
import { TASKS_TEXT, newDe } from './terms';

/** V276 (F-267): Eine begonnene Drehung hat Vorrang vor Werten von außen – Rad „Arbeitsweise“ blieb beim schnellen Drehen stehen. */
describe('V276 Rad: Drehung vor Wert von außen', () => {
  const still = { own: false, settle: 0, commit: 0, aim: null };
  it('ruhendes Rad folgt dem Wert der Anwendung', () => {
    expect(outsideMay(still)).toBe(true);
  });
  it('Taste gedrückt, noch keine Bewegung (aim gesetzt): kein Zurückstellen', () => {
    expect(outsideMay({ ...still, aim: 3 })).toBe(false);
    expect(outsideMay({ ...still, aim: 0 })).toBe(false);
  });
  it('während Drehen, Einrasten und Übernehmen ebenso nicht', () => {
    expect(outsideMay({ ...still, own: true })).toBe(false);
    expect(outsideMay({ ...still, settle: 7 })).toBe(false);
    expect(outsideMay({ ...still, commit: 9 })).toBe(false);
  });
  it('Rückfall ohne Bewegung kommt nach dem Übernehmen der vorigen Wahl, aber vor ihrer Rückprüfung', () => {
    expect(ROLL_IDLE_MS > 0).toBe(true);
    expect(ROLL_IDLE_MS < COMMIT_MS + BACK_MS).toBe(true);
  });
});

async function css(): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/App.css', 'utf8'));
}

/** V276 (F-267): Schreibfläche nie kleiner als ihr Inhalt – schmales Pad mit offenen Details zeigte sie mit 0 px Höhe. */
describe('V276 Schreibfläche behält ihre Höhe', () => {
  it('.nedit-wrap schrumpft nicht unter Werkzeuge + Text', async () => {
    const s = await css();
    const block = s.match(/\n\.nedit-wrap \{[^}]*\}/)![0];
    expect(block.includes('min-height: min-content')).toBe(true);
    expect(/min-height:\s*0[;\s]/.test(block)).toBe(false);
  });
});

/** V276 (F-267, Lesbarkeit): Notizliste – Knete über der Neumorph-Fläche, Maus darüber ändert nur den Ton. */
describe('V276 Notizliste lesbar', () => {
  it('Einträge und „Neue Notiz“ liegen auf dem Chip-Grund, mit der Schrift des Designs', async () => {
    const s = await css();
    const block = s.match(/\n\.pad \.nblock__item,\n\.pad \.nblock__new \{[^}]*\}/)![0];
    expect(block.includes('var(--chip-ground-a, var(--neu-top))')).toBe(true);
    expect(block.includes('color: var(--chip-ink)')).toBe(true);
    expect(block.includes('var(--clay)')).toBe(true);
  });
  it('Maus darüber setzt keinen eigenen Grund (Retro-Designs behalten ihre Knopffläche)', async () => {
    const s = await css();
    const hov = s.match(/\n\.pad \.nblock__item:hover,\n\.pad \.nblock__new:hover \{[^}]*\}/)![0];
    expect(/\bbackground\s*:/.test(hov)).toBe(false);
    expect(hov.includes('--clay:')).toBe(true);
    const neu = s.match(/\n\.pad \.nblock__new:hover \{[^}]*\}/)![0];
    expect(/\bbackground\s*:/.test(neu)).toBe(false);
  });
});

/** V276 (F-267): „Neue/Neues/Neuer“ nach dem letzten Wortteil – vorher „Neue Kanban-Board“. */
describe('V276 Artikel vor Namen', () => {
  it('richtet sich nach dem letzten Wortteil', () => {
    expect(newDe('Kanban-Board')).toBe('Neues');
    expect(newDe('To-do-Liste')).toBe('Neue');
    expect(newDe('Eisenhower-Matrix')).toBe('Neue');
    expect(newDe('Slot')).toBe('Neuer');
    expect(newDe('Text-Dokument')).toBe('Neues');
  });
  it('Task Desk: „Neues Kanban-Board als Pad …“', () => {
    expect(TASKS_TEXT.newOne('Kanban-Board')).toBe('Neues Kanban-Board als Pad im Task Desk');
    expect(TASKS_TEXT.newOne('To-do-Liste')).toBe('Neue To-do-Liste als Pad im Task Desk');
  });
});
