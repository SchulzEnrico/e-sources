/** A463: beim Online-Prüfen von A462 gefunden – Esc auf dem Deckkraft-Regler schloss das Pad, schnelles zweites Enter die Leiste */
import { describe, expect, it } from 'vitest';
import { ESC_FIELD } from './escLayer';
import { ZEN_SHEET, docSheet } from './docs';
import { createNote, createView } from './notes';
import * as Pd from './pads';
import { parseWorkspace } from './storage';
import type { Workspace } from './types';
import { defaultWorkspace } from './workspace';
const src = import.meta.glob('../components/Overflow.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const ovf = src['../components/Overflow.tsx'];

describe('A463 Aufgeklappte Leiste mit der Tastatur', () => {
  it('überlässt Esc nur Feldern, in die man schreibt', () => {
    expect(ESC_FIELD).toContain('textarea');
    for (const t of ['range', 'checkbox', 'radio', 'color', 'button']) expect(ESC_FIELD).toContain(`[type="${t}"]`);
    for (const t of ['text', 'search', 'url']) expect(ESC_FIELD).not.toContain(`[type="${t}"]`);
    expect(ovf).toContain('t.closest(ESC_FIELD)');
    expect(ovf).not.toContain("t.closest('input, textarea')");
  });
  it('setzt den Fokus im selben Schritt, nicht später', () => {
    const at = ovf.indexOf('const openNow = ');
    const body = ovf.slice(at, ovf.indexOf('const knob = (', at));
    expect(body.indexOf('flushSync(() => setOpen(true));')).toBeGreaterThan(body.indexOf('holdOff();'));
    expect(body).not.toContain('setTimeout');
  });
});

describe('A463 ES-zen im Pad (F-283)', () => {
  const base = (): Workspace => {
    const v = createView(defaultWorkspace(), 'block', 'Notizblock', { id: 'v1' });
    const w = createView(v.ws, 'todo', 'Liste', { id: 'v2' });
    return Pd.createPad(w.ws, '', ['v1', 'v2'], { id: 'p1' }).ws;
  };
  it('kommt als Reiter in ein vorhandenes Pad oder in ein neues – es gibt ihn nur einmal', () => {
    const a = Pd.openZenPad(base(), '', { pad: 'p1', id: 'p1' });
    expect(Pd.padById(a, 'p1')).toMatchObject({ sheets: ['v1', 'v2', ZEN_SHEET], active: ZEN_SHEET });
    expect(Pd.padTitle(a, Pd.padById(a, 'p1')!)).toBe('ES-zen');
    const b = Pd.openZenPad(a, '', { id: 'p2' });
    expect(Pd.padById(b, 'p1')!.sheets).toEqual(['v1', 'v2']);
    expect(Pd.padById(b, 'p2')!.sheets).toEqual([ZEN_SHEET]);
    expect(b.noteViews).toEqual(base().noteViews);
  });
  it('bleibt nach Neuladen und Abgleich im Pad', () => {
    const a = Pd.openZenPad(base(), '', { id: 'p2' });
    expect(parseWorkspace(JSON.parse(JSON.stringify(a)))!.pads?.find((p) => p.id === 'p2')?.sheets).toEqual([ZEN_SHEET]);
  });
  it('„Pad schließen“ und „Reiter schließen“ lassen sich zurücknehmen, auch ohne Notizblatt daneben', () => {
    const a = Pd.openZenPad(base(), '', { id: 'p2' });
    const back = Pd.restorePad(Pd.closePad(a, 'p2'), Pd.padUndoOf(a, 'p2')!);
    expect(Pd.padById(back, 'p2')?.sheets).toEqual([ZEN_SHEET]);
  });
  it('eine Notiz öffnen stolpert nicht über den Reiter', () => {
    const a = Pd.openZenPad(base(), '', { id: 'p2' });
    const n = createNote(a, { title: 'x' }, { id: 'n1' }).ws;
    expect(Pd.openNoteInPad(n, '', 'n1').result).toBe('opened');
    expect(Pd.padShowing(a, { note: 'n9' })).toBeNull();
  });
  it('ein herausgezogenes Dokument nimmt seinen Reiter mit (vorher leeres Pad)', () => {
    const ws = { ...base(), docs: [{ id: 'd1', name: 'Plan', kind: 'text' } as never] };
    const a = (Pd.addSheet(ws, 'p1', docSheet('d1')) as { ws: Workspace }).ws;
    const b = Pd.tearOut(a, '', docSheet('d1'), { id: 'p3' });
    expect(Pd.padById(b, 'p3')?.sheets).toEqual([docSheet('d1')]);
    expect(Pd.padById(Pd.restorePad(Pd.closePad(b, 'p3'), Pd.padUndoOf(b, 'p3')!), 'p3')?.sheets).toEqual([docSheet('d1')]);
  });
  it('das Fenster nennt den Umschalter beim Namen und schließt sich beim Umschalten', () => {
    const float = Object.values(import.meta.glob('../components/ZenFloat.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;
    const app = Object.values(import.meta.glob('../App.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;
    expect(float).toContain('{Z.switch}');
    expect(app.match(/zenMoved\(float\)[;,]/g)).toHaveLength(4);
  });
  it('das Z in der Kopfleiste lässt Rand im Knopf', () => {
    const float = Object.values(import.meta.glob('../components/ZenFloat.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;
    expect(float).toContain('p.onFloat ? <ZenLogo size={16} />');
  });
});
