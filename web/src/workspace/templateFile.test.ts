/** F-253 Schritt 4 B (V228, Doc V225 R6): Vorlage als Datei sichern und einlesen. */
import { describe, expect, it } from 'vitest';
import * as Fk from './formKit';
import * as Ol from './outline';
import { OUTLINE_TEXT } from './terms';
import type { Workspace } from './types';

const base = (): Workspace => ({ panels: [], projects: [{ id: 'p1', name: 'Test' }] } as unknown as Workspace);

describe('Vorlage als Datei (V228)', () => {
  it('sichert mit Kennung, Version und allen Blättern – auch mitgelieferte Vorlagen', () => {
    const txt = Ol.templateFile(Fk.ICB4, 0);
    const d = JSON.parse(txt);
    expect(d.format).toBe(Ol.TEMPLATE_FORMAT);
    expect(d.version).toBe(1);
    expect(d.template.forms.length).toBe(Fk.ICB4.forms.length);
    expect(Ol.templateFileName(Fk.ICB4)).toMatch(/^Vorlage – ICB 4\.0.*\.json$/);
    expect(Ol.templateFileName({ ...Fk.ICB4, name: 'a/b:c' })).toBe('Vorlage – a-b-c.json');
  });
  it('liest die eigene Datei mit neuer Kennung und freiem Namen; Projekt nutzt sie gleich, Rückgängig nimmt sie wieder weg', () => {
    let ws = base();
    const r = Ol.readTemplateFile(ws, Ol.templateFile(Fk.REPORT_2020), 'neu1');
    if (!('template' in r)) throw new Error('nicht gelesen');
    expect(r.template.id).toBe('neu1');
    expect(r.template.name).toBe(`${Fk.REPORT_2020.name.slice(0, 54)} (2)`);
    expect(r.template.forms.map((f) => f.id)).toEqual(Fk.REPORT_2020.forms.map((f) => f.id));
    ws = Ol.applyOutline(ws, { op: 'importTemplate', pid: 'p1', template: r.template, at: 1 });
    expect(ws.formTemplates?.map((t) => t.id)).toEqual(['neu1']);
    expect(ws.projects?.[0].forms?.template).toBe('neu1');
    ws = Ol.applyOutline(ws, { op: 'outlineUndo', template: r.template, pid: 'p1', prevTemplate: Fk.GPM_D_ID, at: 2 });
    expect(ws.formTemplates).toBeUndefined();
    expect(ws.projects?.[0].forms?.template).toBeUndefined();
  });
  it('nimmt auch eine nackte Vorlage und eine Sicherung des Arbeitsbereichs', () => {
    const ws = base();
    const own = { ...JSON.parse(JSON.stringify(Fk.GPM_D)), id: 'x', name: 'Firma A' };
    const a = Ol.readTemplateFile(ws, JSON.stringify(own), 'n1');
    const b = Ol.readTemplateFile(ws, JSON.stringify({ formTemplates: [own] }), 'n2');
    expect('template' in a && a.template.name).toBe('Firma A');
    expect('template' in b && b.template.id).toBe('n2');
  });
  it('meldet kaputte Dateien, fremde Inhalte und volle Liste verständlich', () => {
    const ws = base();
    expect(Ol.readTemplateFile(ws, '{kaputt', 'n')).toEqual({ error: 'json' });
    expect(Ol.readTemplateFile(ws, JSON.stringify({ hallo: 1 }), 'n')).toEqual({ error: 'format' });
    expect(Ol.readTemplateFile(ws, JSON.stringify({ name: 'X', forms: [{ id: 'a', source: 'gibtsnicht', columns: [] }] }), 'n')).toEqual({ error: 'format' });
    const full = { ...ws, formTemplates: Array.from({ length: Fk.TEMPLATES_MAX }, (_, i) => ({ id: `t${i}`, name: `T${i}`, forms: Fk.GPM_D.forms })) } as Workspace;
    expect(Ol.readTemplateFile(full, Ol.templateFile(Fk.GPM_D), 'n')).toEqual({ error: 'full' });
    for (const k of ['json', 'format', 'full'] as const) expect(OUTLINE_TEXT.importError[k].length).toBeGreaterThan(20);
  });
});
