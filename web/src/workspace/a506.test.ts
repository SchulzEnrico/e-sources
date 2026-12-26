/** A506 (F-116): Fokus nach dem Schließen des Dialogs „Cases & Spaces“ */
import { describe, expect, it } from 'vitest';

const raw = (g: Record<string, unknown>) => Object.values(g)[0] as string;
const app = raw(import.meta.glob('../App.tsx', { query: '?raw', import: 'default', eager: true }));
const cases = raw(import.meta.glob('../components/Cases.tsx', { query: '?raw', import: 'default', eager: true }));
const cut = (s: string, from: string, to: string) => { const a = s.indexOf(from); expect(a, from).toBeGreaterThan(-1); return s.slice(a, s.indexOf(to, a)); };

/** Seit A540 legt eine Vorlage nichts mehr auf den gezeigten Desk, damit entfällt der Wechsel zum Source Desk */
describe('A506: Dialog', () => {
  it('ein angesagter Wechsel meldet sich nicht selbst', () => {
    const m = cut(app, 'const setDeskMode = ', 'const toSources'); expect(m.indexOf('if (quiet) return;')).toBeGreaterThan(-1); expect(m.indexOf('if (quiet) return;')).toBeLessThan(m.indexOf('notify('));
  });
  it('nach dem Schließen steht der Fokus nie im Leeren', () => {
    expect(cut(cases, 'export function CasesDialog', 'const addSpace')).toContain("focusShown(alive ? back : document.querySelector<HTMLElement>('header .tb-mode')");
  });
});
