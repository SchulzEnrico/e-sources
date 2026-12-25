/** A511 (F-117, Stufe 2): Case schlägt sich vor Terminen aus seinen Projekten vor */
import { describe, expect, it } from 'vitest';
import { portalStore } from './a503.help';
import { type CaseSeen, answerOf, meetsNow, projectsOfCase, suggestCase, suggestFit } from './caseTime';
import type { Note, Project, Workspace } from './types';
import { type Action, reducer } from './useWorkspace';

const { base, bm, reread, merge } = portalStore;
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
const at = (h: number, m = 0, d = 25) => new Date(2026, 11, d, h, m).getTime();
const project = (id: string, x: Partial<Project> = {}): Project => ({ id, name: id, ...x }) as Project;
const task = (id: string, p: string, due: string, dueTime?: string, x: Partial<Note> = {}): Note => ({ id, title: id, text: '', state: 'open', trail: [], project: p, due, ...(dueTime ? { dueTime } : {}), ...x }) as Note;
/** Case „kunde“ mit Portal, „vor Terminen“ an, Projekt „pro“ gehört dazu */
const mit = (notes: Note[], projects: Project[] = [project('pro', { scope: 'kunde' })]): Workspace => ({
  ...run(bm(base(), 2), { type: 'spaceAdd', id: 'sp', name: 'Privat' }, { type: 'portalSet', edit: { k: 'new', id: 'a', name: 'Unterlagen' } },
    ...['kunde', 'andere'].flatMap((id): Action[] => [{ type: 'caseAdd', id, space: 'sp', name: id }, { type: 'caseSet', caseId: id, set: 'a', on: true }]), { type: 'caseMeets', caseId: 'kunde', on: true }),
  projects, notes,
});
const D = '2026-12-25';

describe('A511 Termine', () => {
  it('ab 15 Minuten vorher bis 30 Minuten danach', () => {
    const w = mit([task('Gespräch', 'pro', D, '10:00')]); const id = (t: number) => suggestFit(w, t, {})?.meet?.title;
    expect(id(at(9, 44))).toBeUndefined(); expect(id(at(9, 45))).toBe('Gespräch'); expect(id(at(10, 29))).toBe('Gespräch'); expect(id(at(10, 30))).toBeUndefined();
  });
  it('kurz nach Mitternacht schon am Abend davor', () => expect(suggestFit(mit([task('Start', 'pro', '2026-12-26', '00:05')]), at(23, 55), {})?.meet?.key).toBe('2026-12-26T00:05'));
  it('nur offene Aufgaben mit Uhrzeit aus Projekten des Cases', () => {
    const w = mit([task('ganztägig', 'pro', D), task('erledigt', 'pro', D, '10:00', { state: 'done' }), task('fremd', 'fremd', D, '10:00'), task('beendet', 'alt', D, '10:00'), { ...task('ohne', '', D, '10:00'), project: undefined }],
      [project('pro', { scope: 'kunde' }), project('fremd', { scope: 'andere' }), project('alt', { scope: 'kunde', state: 'done' })]);
    expect(meetsNow(w, at(10))).toEqual([]);
  });
  it('Unterprojekte zählen mit, ein eigener Case geht vor, ein Kreis hängt nicht', () => {
    const w = mit([], [project('pro', { scope: 'kunde' }), project('unter', { parent: 'pro' }), project('eigen', { parent: 'pro', scope: 'andere' }), project('x', { parent: 'y' }), project('y', { parent: 'x' })]);
    expect(projectsOfCase(w, 'kunde').map((p) => p.id)).toEqual(['pro', 'unter']);
  });
  it('ausgeschaltet kommt nichts', () => expect(suggestCase(run(mit([task('G', 'pro', D, '10:00')]), { type: 'caseMeets', caseId: 'kunde', on: false }), at(10), {})).toBeNull());
  it('ohne Portale und im Feierabend nicht', () => {
    const w = mit([task('G', 'pro', D, '10:00')]);
    expect(suggestCase(w, at(10), {}, { space: () => true })).toBeNull(); expect(suggestCase(run(w, { type: 'caseSet', caseId: 'kunde', set: 'a', on: false }), at(10), {})).toBeNull();
  });
});

describe('A511 Reihenfolge und Antwort', () => {
  it('der nächstliegende Termin zuerst, nach der Antwort nur noch spätere', () => {
    const w = mit([task('eins', 'pro', D, '10:00'), task('zwei', 'pro', D, '10:20')]); const c = w.scenarios.find((x) => x.id === 'kunde')!;
    expect(suggestFit(w, at(10, 6), {})?.meet?.title).toBe('eins'); expect(suggestFit(w, at(10, 12), {})?.meet?.title).toBe('zwei');
    const seen: CaseSeen = answerOf(w, c, at(9, 50)); expect(suggestFit(w, at(9, 55), seen)).toBeNull(); expect(suggestFit(w, at(10, 6), seen)?.meet?.title).toBe('zwei');
    expect(suggestFit(w, at(10, 8), answerOf(w, c, at(10, 7)))).toBeNull();
  });
  it('Termin geht vor Uhrzeit, danach steht der andere Case da', () => {
    const w = run(mit([task('G', 'pro', D, '10:00')]), { type: 'caseWhen', caseId: 'andere', when: { from: '09:50', to: '12:00', days: [5] } });
    expect(suggestCase(w, at(9, 55), {})?.id).toBe('kunde'); expect(suggestCase(w, at(9, 55), answerOf(w, w.scenarios[0]!, at(9, 55)))?.id).toBe('andere');
  });
  it('„heute nicht“ zur Uhrzeit lässt den späteren Termin stehen', () => {
    const w = run(mit([task('G', 'pro', D, '11:00')]), { type: 'caseWhen', caseId: 'kunde', when: { from: '09:00', to: '12:00', days: [5] } });
    const seen = answerOf(w, w.scenarios[0]!, at(9)); expect(suggestFit(w, at(10), seen)).toBeNull(); expect(suggestFit(w, at(10, 50), seen)?.meet?.title).toBe('G');
  });
});

it('A511 bleibt beim Neuladen, Umbenennen, mit Uhrzeit und im Abgleich', () => {
  const w = run(mit([]), { type: 'caseEdit', id: 'kunde', name: 'Neu' }, { type: 'caseWhen', caseId: 'kunde', when: { from: '09:00', to: '12:00', days: [1] } }, { type: 'caseWhen', caseId: 'kunde', when: null });
  expect(w.scenarios[0]).toMatchObject({ name: 'Neu', meets: true }); expect(reread(w).scenarios[0]!.meets).toBe(true);
  const both = merge(w, w, run(w, { type: 'caseAdd', id: 'd', space: 'sp', name: 'Dazu' })); expect(both.scenarios.find((c) => c.id === 'kunde')?.meets).toBe(true);
  expect(run(w, { type: 'caseMeets', caseId: 'kunde', on: true })).toBe(w); expect(run(w, { type: 'caseMeets', caseId: 'kunde', on: false }).scenarios[0]).not.toHaveProperty('meets');
});
