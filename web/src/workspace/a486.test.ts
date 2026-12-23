import { describe, expect, it } from 'vitest';
import { createView } from './notes';
import { createPad, dropFillers, keepFiller, padsOn } from './pads';
import type { Workspace } from './types';
import { defaultWorkspace } from './workspace';

const app = Object.values(import.meta.glob('../App.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;
const cut = (from: string, to: string) => {
  const a = app.indexOf(from);
  expect(a, from).toBeGreaterThan(-1);
  return app.slice(a, app.indexOf(to, a));
};

describe('A486: „New“ legt nichts mehr unsichtbar hinter der gezeigten Ansicht an', () => {
  it('Slots führen immer zuerst nach „Sources“', () => {
    const body = cut('const newSlot = (side', '\n  };');
    expect(body.indexOf('toSources();')).toBeGreaterThan(-1);
    expect(body.indexOf('toSources();')).toBeLessThan(body.indexOf("type: 'addArea'"));
    const at = cut('const newSlotAt = (', '\n  };');
    expect(at.indexOf('toSources();')).toBeLessThan(at.indexOf("type: 'add'"));
  });
  it('ein neues Portal ebenso', () => {
    expect(app).toContain('(toSources(), addPanel(slot.id))');
  });
  it('das Rad „New“ steht in Notes & Docs und Tasks auf „Pad“', () => {
    expect(app).toContain("const newFits: NewPage = notesMode || tasksMode ? 'pad' : 'slot';");
    expect(app).toContain('useEffect(() => setNewPickUi(newFits), [newFits]);');
  });
  it('„Auf 4 Slots zurück“ zeigt nur „Sources“', () => {
    expect(app).toContain("{deskModeNow === 'desk' && view.slots.length > rec && (");
  });
});

describe('A486: der Lückenfüller in „Notes & Docs“ macht Platz', () => {
  const start = (): Workspace => {
    let ws: Workspace = { ...defaultWorkspace(), pads: [], noteViews: [] };
    ws = createView(ws, 'block', 'Notizblock 8', { id: 'f' }).ws;
    ws = createPad(ws, '', ['f'], { id: 'F' }).ws;
    ws = { ...ws, pads: ws.pads!.map((p) => ({ ...p, filler: true as const })) };
    ws = createView(ws, 'block', 'Notizblock 6', { id: 's' }).ws;
    return ws;
  };
  const come = (ws: Workspace, desk = '') => createPad(ws, desk, ['s'], { id: 'P' }).ws;
  const ids = (ws: Workspace) => padsOn(ws, '').map((p) => p.id);
  it('kommt ein Pad an, verschwindet er mit seinem leeren Notizblock', () => {
    const ws = dropFillers(come(start()), ['']);
    expect(ids(ws)).toEqual(['P']);
    expect(ws.noteViews?.map((v) => v.id)).toEqual(['s']);
  });
  it('allein bleibt er stehen, auch wenn anderswo ein Pad liegt', () => {
    expect(ids(dropFillers(come(start(), 'zwei'), ['', 'zwei']))).toEqual(['F']);
  });
  it('umbenannt oder befüllt bleibt er', () => {
    expect(ids(dropFillers(keepFiller(come(start()), 'f'), ['']))).toEqual(['F', 'P']);
    const full = come(start());
    expect(ids(dropFillers({ ...full, noteViews: full.noteViews!.map((v) => (v.id === 'f' ? { ...v, ids: ['n1'] } : v)) }, ['']))).toEqual(['F', 'P']);
  });
  it('ein selbst angelegtes Pad räumt niemand weg', () => {
    const ws = come(start());
    expect(ids(dropFillers({ ...ws, pads: ws.pads!.map(({ filler: _f, ...p }) => p) }, ['']))).toEqual(['F', 'P']);
  });
});

describe('A486: Der Zieldesk nennt den Grund, wenn seine Ansicht das Gezogene nicht aufnimmt', () => {
  it('Slots, Portale, Pads und Tabs fragen ihn', () => {
    expect(app.match(/deskDrag\.why\(\) \?\? DESK_DRAG_TEXT/g)).toHaveLength(5);
    expect(app).toContain('(outside && deskDrag.why()) || DESK_DRAG_TEXT.noneTab');
  });
});
