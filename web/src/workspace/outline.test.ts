import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as Fk from './formKit';
import * as Ol from './outline';
import * as Sp from './sampleProject';
import * as Pj from './projects';

const withCopy = () => {
  const ws = Ol.copyTemplate(W.defaultWorkspace(), Fk.GPM_D_ID, 'Meine Gliederung', 'tpl-1')!;
  return ws;
};
const tpl = (ws: ReturnType<typeof withCopy>) => ws.formTemplates!.find((t) => t.id === 'tpl-1')!;

describe('F-253 (V225): Gliederung anpassen', () => {
  it('mitgelieferte Vorlage bleibt unverändert, Kopie ist eigenständig', () => {
    const ws = withCopy();
    expect(tpl(ws).forms.length).toBe(Fk.GPM_D.forms.length);
    expect(Ol.editOutline(ws, Fk.GPM_D_ID, { kind: 'rename', name: 'x' })).toBeNull();
    const ws2 = Ol.editOutline(ws, 'tpl-1', { kind: 'text', form: 'goals', name: 'Ziele', sub: 'Darstellung von Zielen' })!;
    expect(tpl(ws2).forms.find((f) => f.id === 'goals')).toMatchObject({ name: 'Ziele', sub: 'Darstellung von Zielen' });
    expect(Fk.GPM_D.forms.find((f) => f.id === 'goals')!.name).toBe('Projektziele');
    expect(Ol.copyTemplate(ws, Fk.GPM_D_ID, 'meine gliederung', 'tpl-2')).toBeNull();
    expect(Ol.copyName(ws, 'Meine Gliederung')).toBe('Meine Gliederung (Kopie)');
  });

  it('verschieben: Deckblatt bleibt vorn, Grenzen werden eingehalten', () => {
    const ws = withCopy();
    expect(Ol.editOutline(ws, 'tpl-1', { kind: 'move', form: 'cover', by: 1 })).toBeNull();
    const up = Ol.editOutline(ws, 'tpl-1', { kind: 'move', form: 'charter', by: -5 });
    expect(up).toBeNull();
    const ws2 = Ol.editOutline(ws, 'tpl-1', { kind: 'move', form: 'goals', by: -1 })!;
    expect(tpl(ws2).forms.slice(0, 3).map((f) => f.id)).toEqual(['cover', 'goals', 'charter']);
  });

  it('automatische Nummern nach Reihenfolge und Einrückung, ausgeblendete zählen nicht', () => {
    let ws = withCopy();
    ws = Ol.editOutline(ws, 'tpl-1', { kind: 'auto', on: true })!;
    ws = Ol.editOutline(ws, 'tpl-1', { kind: 'indent', form: 'goals', by: 1 })!;
    ws = Ol.editOutline(ws, 'tpl-1', { kind: 'indent', form: 'nongoals', by: 1 })!;
    // höchstens eine Ebene tiefer als das Blatt davor
    expect(Ol.editOutline(ws, 'tpl-1', { kind: 'indent', form: 'charter', by: 1 })).toBeNull();
    ws = Ol.editOutline(ws, 'tpl-1', { kind: 'off', form: 'goalTree', off: true })!;
    const nums = Fk.outlineNumbers(tpl(ws));
    expect(nums.get('cover')).toBe('0');
    expect(nums.get('charter')).toBe('1');
    expect(nums.get('goals')).toBe('1.1');
    expect(nums.get('nongoals')).toBe('1.2');
    expect(nums.has('goalTree')).toBe(false);
    expect(nums.get('conflicts')).toBe('2');
    // ausschalten: Nummern bleiben als eigene stehen
    const frozen = Ol.editOutline(ws, 'tpl-1', { kind: 'auto', on: false })!;
    expect(tpl(frozen).auto).toBeUndefined();
    expect(tpl(frozen).forms.find((f) => f.id === 'conflicts')!.chapter).toBe('2');
  });

  it('Projekt sieht die Gliederung: ohne ausgeblendete Blätter, mit neuen Nummern; Daten bleiben', () => {
    let ws = Sp.addSampleProject(W.defaultWorkspace(), 5);
    const p = () => Pj.projectById(ws, Sp.SAMPLE_PROJECT)!;
    ws = Ol.copyTemplate(ws, Fk.GPM_D_ID, 'Report', 'tpl-r')!;
    ws = Fk.setTemplate(ws, Sp.SAMPLE_PROJECT, 'tpl-r', 6);
    const before = Fk.rowsOf(ws, Sp.SAMPLE_PROJECT, Fk.templateOf(ws, p()).forms.find((f) => f.id === 'risks')!).length;
    ws = Ol.editOutline(ws, 'tpl-r', { kind: 'off', form: 'changes', off: true })!;
    ws = Ol.editOutline(ws, 'tpl-r', { kind: 'text', form: 'risks', chapter: '5.1' })!;
    const t = Fk.templateOf(ws, p());
    expect(t.forms.some((f) => f.id === 'changes')).toBe(false);
    const risks = t.forms.find((f) => f.id === 'risks')!;
    expect(risks.chapter).toBe('5.1');
    expect(Fk.rowsOf(ws, Sp.SAMPLE_PROJECT, risks).length).toBe(before);
  });

  it('Einlesen behält Untertitel, Einrückung, Ausblenden und automatische Nummern', () => {
    let ws = withCopy();
    ws = Ol.editOutline(ws, 'tpl-1', { kind: 'auto', on: true })!;
    ws = Ol.editOutline(ws, 'tpl-1', { kind: 'indent', form: 'goals', by: 1 })!;
    ws = Ol.editOutline(ws, 'tpl-1', { kind: 'off', form: 'rules', off: true })!;
    ws = Ol.editOutline(ws, 'tpl-1', { kind: 'text', form: 'goals', sub: 'Unterzeile' })!;
    const back = Fk.parseFormTemplates(JSON.parse(JSON.stringify(ws.formTemplates)));
    const t = back.find((x) => x.id === 'tpl-1')!;
    expect(t.auto).toBe(true);
    expect(t.forms.find((f) => f.id === 'goals')).toMatchObject({ depth: 1, sub: 'Unterzeile' });
    expect(t.forms.find((f) => f.id === 'rules')!.off).toBe(true);
  });
});
