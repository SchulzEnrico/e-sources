import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as Pd from './pads';
import * as ES from './emptySheet';
import type { Workspace } from './types';

/** F-241 (V171): leeres Sheet im Pad – Art wechseln oder Vorhandenes holen (Option B, L1–L9). */
const setup = () => {
  let ws: Workspace = W.defaultWorkspace();
  const a = No.createView(ws, 'todo', 'To-do-Liste');
  const b = No.createView(a.ws, 'kanban', 'Vertrieb');
  ws = Pd.createPad(b.ws, '', [a.id], { id: 'p1' }).ws;
  ws = Pd.createPad(ws, '', [b.id], { id: 'p2' }).ws;
  return { ws, todo: a.id, board: b.id };
};

describe('F-241 leeres Sheet im Pad', () => {
  it('Art wechseln: To-do wird Kanban an derselben Stelle, Standardname passt sich an', () => {
    const { ws, todo } = setup();
    const r = ES.replaceEmpty(ws, 'p1', todo, { kind: 'kanban', id: 'k1' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(No.viewById(r.ws, todo)).toBeUndefined();
    expect(Pd.padById(r.ws, 'p1')?.sheets).toEqual(['k1']);
    expect(Pd.padById(r.ws, 'p1')?.active).toBe('k1');
    expect(No.viewById(r.ws, 'k1')?.name).toBe('Kanban-Board');
  });

  it('eigener Name bleibt beim Umwandeln', () => {
    const { ws: w0, todo } = setup();
    const ws = No.updateView(w0, todo, { name: 'Einkauf' });
    const r = ES.replaceEmpty(ws, 'p1', todo, { kind: 'block', id: 'n1' });
    expect(r.ok && No.viewById(r.ws, 'n1')?.name).toBe('Einkauf');
  });

  it('Vorhandenes holen: Sheet wandert aus dem anderen Pad her, leeres fällt weg, leeres Pad verschwindet', () => {
    const { ws, todo, board } = setup();
    const r = ES.replaceEmpty(ws, 'p1', todo, { take: board });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(Pd.padById(r.ws, 'p1')?.sheets).toEqual([board]);
    expect(Pd.padById(r.ws, 'p2')).toBeUndefined();
    expect(No.viewById(r.ws, todo)).toBeUndefined();
  });

  it('nie mit Inhalt, nie ohne Änderung', () => {
    const { ws: w0, todo, board } = setup();
    expect(ES.replaceEmpty(w0, 'p1', todo, { kind: 'todo', id: 'x' })).toEqual({ ok: false, reason: 'same' });
    const ws = { ...w0, noteViews: w0.noteViews!.map((v) => (v.id === todo ? { ...v, ids: ['n9'] } : v)) };
    expect(ES.replaceEmpty(ws, 'p1', todo, { take: board })).toEqual({ ok: false, reason: 'notEmpty' });
  });

  it('Rückgängig stellt Sheets und Pads zurück – nur solange das neue leer ist', () => {
    const { ws, todo, board } = setup();
    const r = ES.replaceEmpty(ws, 'p1', todo, { take: board });
    if (!r.ok) throw new Error('nicht ok');
    const back = ES.undoEmpty(r.ws, r.undo)!;
    expect(Pd.padById(back, 'p1')?.sheets).toEqual([todo]);
    expect(Pd.padById(back, 'p2')?.sheets).toEqual([board]);
    const k = ES.replaceEmpty(ws, 'p1', todo, { kind: 'kanban', id: 'k2' });
    if (!k.ok) throw new Error('nicht ok');
    const filled = { ...k.ws, noteViews: k.ws.noteViews!.map((v) => (v.id === 'k2' ? { ...v, cols: v.cols!.map((c, i) => (i ? c : { ...c, ids: ['n1'] })) } : v)) };
    expect(ES.undoEmpty(filled, k.undo)).toBeNull();
  });

  it('Rad „Vorhandenes“: alle Sheets außer dem leeren, nach Pad', () => {
    const { ws, todo, board } = setup();
    expect(ES.takeChoices(ws, todo).map((x) => x.view.id)).toContain(board);
    expect(ES.takeChoices(ws, todo).map((x) => x.view.id)).not.toContain(todo);
    expect(ES.hasDefaultName({ id: 'x', kind: 'todo', name: 'To-do-Liste 3', ids: [] })).toBe(true);
    expect(ES.hasDefaultName({ id: 'x', kind: 'todo', name: 'Einkauf', ids: [] })).toBe(false);
  });
});
