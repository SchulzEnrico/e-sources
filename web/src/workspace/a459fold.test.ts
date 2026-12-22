/** A459 (F-232, Doc A459 Weg C): Stakeholder und Risiken mit zusammengefassten Zellen, damit sie nicht seitlich rollen */
import { describe, expect, it } from 'vitest';
import * as Fk from './formKit';
import type { FormDef, Project } from './types';

const form = (id: string, t = Fk.GPM_D): FormDef => t.forms.find((f) => f.id === id)!;
const show = (p: Project | undefined, f: FormDef) => Fk.columnsOf(p, f, false, true).map((c) => [c.key, ...(c.join ?? []).map((j) => j.key)].join('+'));
const withHidden = (id: string, keys: string[]) => ({ id: 'p', name: 'P', forms: { hidden: { [id]: keys } } }) as unknown as Project;
const MEASURES = form('risks').hide!;

describe('A459 zusammengefasste Zellen', () => {
  it('Stakeholder 7 statt 12, Risiken 9 statt 16 Spalten', () => {
    expect(show(undefined, form('stakeholders'))).toEqual(['code+name+person', 'side+area', 'interests+fears', 'attitude', 'conflict', 'power', 'strategy+measures']);
    expect(show(undefined, form('risks'))).toEqual(['code+title+chance', 'cause+event', 'effect', 'ew', 'impact', 'value+valueAfter', 'p+i', 'strategy+measure', 'owner+state']);
  });
  it('keine Angabe fehlt und keine steht doppelt', () => {
    for (const id of ['stakeholders', 'risks']) {
      const f = form(id);
      const seen = Fk.columnsOf(undefined, f).flatMap((c) => [c.key, ...(c.join ?? []).map((j) => j.key)]);
      expect([...seen].sort()).toEqual(f.columns.map((c) => c.key).filter((k) => !(f.hide ?? []).includes(k)).sort());
    }
  });
  it('K3: eigene Spaltenwahl bleibt – Ausgeblendetes taucht nicht in einer Zelle auf', () => {
    expect(show(withHidden('stakeholders', ['person', 'area']), form('stakeholders')).slice(0, 2)).toEqual(['code+name', 'side']);
    expect(show(withHidden('risks', [...MEASURES, 'event', 'i']), form('risks'))).toContain('cause');
  });
  it('ist das Hauptfeld ausgeblendet, bekommt das andere seine Spalte zurück, mit eigener Beschriftung', () => {
    const p = withHidden('risks', [...MEASURES, 'owner']);
    expect(show(p, form('risks'))).toContain('state');
    expect(Fk.columnsOf(p, form('risks'), false, true).find((c) => c.key === 'state')!.label).toBe('Zustand');
    const q = Fk.columnsOf(withHidden('risks', [...MEASURES, 'i']), form('risks'), false, true).find((c) => c.key === 'p')!;
    expect([q.label, q.lead, q.join]).toEqual(['W (1–5)', undefined, undefined]);
  });
  it('unter „Felder“ steht jedes Feld einzeln mit seinem eigenen Namen', () => {
    const all = Fk.columnsOf(undefined, form('risks'), true, true);
    expect(all.length).toBe(form('risks').columns.length);
    expect(all.every((c) => !c.join)).toBe(true);
    expect(all.find((c) => c.key === 'code')!.label).toBe('Code');
  });
  it('Report 2020 bleibt, wie er ist', () => {
    expect(form('stakeholders', Fk.REPORT_2020).fold).toBeUndefined();
    expect(form('risks', Fk.REPORT_2020).fold).toBeUndefined();
    expect(form('risks', Fk.REPORT_2020).columns.find((c) => c.key === 'strategy')).toEqual({ key: 'strategy' });
    expect(show(undefined, form('stakeholders', Fk.REPORT_2020))).toEqual(['code+name', 'interests+fears', 'strategy+measures', 'attitude', 'conflict', 'power']);
  });
  it('eigene Kopie der Vorlage behält die Zusammenfassung nach dem Laden', () => {
    const copy = Fk.parseFormTemplates(JSON.parse(JSON.stringify([{ ...Fk.GPM_D, id: 'eigen', name: 'Eigen' }])))[0]!;
    expect(show(undefined, form('risks', copy))).toEqual(show(undefined, form('risks')));
    expect(Fk.columnsOf(undefined, form('risks', copy), false, true)[0]!.label).toBe('Code/Bezeichnung');
  });
  it('Pflichtfelder in einer Zelle zählen weiter mit', () => {
    const p = { id: 'p', name: 'P', stakeholders: [{ id: 's', code: 'SH-1' }] } as unknown as Project;
    const miss = Fk.missingOf({ projects: [p], notes: [], persons: [] } as never, 'p', form('stakeholders'));
    expect(miss[0]!.keys).toEqual(expect.arrayContaining(['name', 'measures']));
  });
});
