/** A506 (F-116): Eine Case-Vorlage zeigt den Source Desk, wenn sie auf diesem Desk etwas hingelegt hat */
import { describe, expect, it } from 'vitest';
import { portalStore } from './a503.help';
import * as CT from './caseTemplates';
import { CASE_TPL_TEXT as TT } from './terms';
import { type Action, reducer } from './useWorkspace';
import type { Workspace } from './types';

const { setup, base, bm } = portalStore;
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
let n = 0; const nid = () => `n${++n}`; const call = { setup, max: 9 };
const raw = (g: Record<string, unknown>) => Object.values(g)[0] as string;
const app = raw(import.meta.glob('../App.tsx', { query: '?raw', import: 'default', eager: true }));
const cases = raw(import.meta.glob('../components/Cases.tsx', { query: '?raw', import: 'default', eager: true }));
const cut = (s: string, from: string, to: string) => { const a = s.indexOf(from); expect(a, from).toBeGreaterThan(-1); return s.slice(a, s.indexOf(to, a)); };

describe('A506: wann der Source Desk gezeigt wird', () => {
  const mit = () => run(bm(base(), 1), { type: 'spaceAdd', id: 'sp', name: 'Privat' }, { type: 'caseAdd', id: 'c', space: 'sp', name: 'Bewerbung' },
    { type: 'portalSet', edit: { k: 'new', id: 'a', name: 'Jobsuche' } }, { type: 'portalSet', edit: { k: 'sources', id: 'a', ids: ['b0'] } }, { type: 'caseSet', caseId: 'c', set: 'a', on: true });
  it('mitgelieferte Vorlage: Layouts zählen', () => {
    const r = CT.applyTemplate(base(), CT.BUILTIN_TEMPLATES[1]!, '', nid, undefined, call)!;
    expect(r.layouts).toBe(CT.BUILTIN_TEMPLATES[1]!.layouts.length); expect(CT.landsHere(r)).toBe(true);
  });
  it('nur benannte Portale: ja, solange nicht alle auf einem anderen Desk liegen', () => {
    const t = CT.templateFromCase(mit(), 'c', 'Bewerbung', nid)!;
    const r = CT.applyTemplate(base(), t, '', nid, undefined, call)!;
    expect(r).toMatchObject({ layouts: 0, sets: 1, away: 0 }); expect(CT.landsHere(r)).toBe(true);
    expect(CT.landsHere({ layouts: 0, sets: 1, away: 1 })).toBe(false); expect(CT.landsHere({ layouts: 0, sets: 2, away: 1 })).toBe(true);
  });
});

describe('A506: Wechsel und Rückweg', () => {
  it('der Wechsel meldet sich nicht selbst und liefert den Rückweg', () => {
    const f = cut(app, 'const showSources = ', 'const layoutOps');
    expect(f).toContain("setDeskMode('desk', true)"); expect(f).toContain('setDeskModeRef.current(was, true)');
    const m = cut(app, 'const setDeskMode = ', 'const toSources'); expect(m.indexOf('if (quiet) return;')).toBeLessThan(m.indexOf('notify('));
  });
  it('beide Dialoge bekommen ihn, „Rückgängig“ führt zurück und lässt die Meldung am Ort', () => {
    expect(app).toContain('call={caseCall} showSources={showSources}');
    expect(cases).toContain('note.back?.(); tell(TT.undone);'); expect(TT.nowSources).toContain('Source Desk');
  });
  it('nach dem Schließen steht der Fokus nie im Leeren', () => {
    expect(cut(cases, 'export function CasesDialog', 'const addSpace')).toContain("focusShown(alive ? back : document.querySelector<HTMLElement>('header .tb-mode')");
  });
});
