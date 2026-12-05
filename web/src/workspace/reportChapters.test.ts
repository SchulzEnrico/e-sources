/** F-253 Schritt 5 (V267, Doc V225 R7): fehlende Report-Kapitel und Erläuterungs-Absätze am Blatt. */
import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as Fk from './formKit';
import * as Pj from './projects';
import * as G from './gpm';
import { reportNote } from './gpmReport';

const order = () => Fk.REPORT_2020.forms.map((f) => `${f.chapter} ${f.id}`);

describe('F-253 Schritt 5: Report 2020 – fehlende Kapitel (R7)', () => {
  it('1.1 nach dem Deckblatt, 9.1 Vorgangsliste vor 9.2, 16 Eigenständigkeitserklärung vor 17 Anlagen', () => {
    const o = order();
    expect(o.indexOf('1.1 r20-1-1')).toBe(o.indexOf('0 cover') + 1);
    expect(o.indexOf('9.1 taskList')).toBe(o.indexOf('9.2 ganttChart') - 1);
    expect(o.indexOf('16 r20-16')).toBe(o.indexOf('17 annexes') - 1);
    const ids = Fk.REPORT_2020.forms.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('Vorgangsliste zeigt dieselben Arbeitspakete wie Kapitel 8, mit Dauer und Terminen', () => {
    const t = Fk.REPORT_2020.forms.find((f) => f.id === 'taskList')!;
    expect(t.source).toBe('tasks');
    expect(t.columns.map((c) => c.key)).toEqual(['code', 'title', 'duration', 'notBefore', 'due', 'assignee']);
  });

  it('Erläuterungen an 6.1, 8 (PSP), 10 und 11.1 – über bzw. unter dem Blatt', () => {
    const n = (id: string) => Fk.REPORT_2020.forms.find((f) => f.id === id)!.note!;
    // V268: „Vorgehen der Kostenermittlung“ steht an 11.1 Verrechnungssatz (wie im Report), nicht mehr an der Kostenganglinie
    expect([n('org').pos, n('pspChart').pos, n('persons').pos, n('rates').pos]).toEqual(['above', 'below', 'above', 'above']);
    expect(Fk.REPORT_2020.forms.find((f) => f.id === 'costs')!.note).toBeUndefined();
    expect(n('pspChart').label).toBe('Begründung der Gliederungsart des PSP');
    expect(Fk.GPM_D.forms.some((f) => f.note)).toBe(false);
  });

  it('Erläuterung speichern, im Bericht als Absatz, leer gelöscht; Vorlage behält sie beim Laden', () => {
    const made = Pj.addProject(W.defaultWorkspace(), 'R7-Test', {}, 1)!;
    let ws = Fk.applyForm(made.ws, { op: 'note', pid: made.id, form: 'pspChart', text: 'Objektorientiert.\n\nWeil …', at: 2 });
    const p = ws.projects!.find((x) => x.id === made.id)!;
    expect(p.texts).toEqual({ 'pspChart--note': 'Objektorientiert.\n\nWeil …' });
    expect(G.parseProjectGpm(JSON.parse(JSON.stringify(p))).texts).toEqual(p.texts);
    expect(reportNote(p.texts!['pspChart--note'], 'Begründung')).toBe('<div class="note"><h3>Begründung</h3><p>Objektorientiert.</p><p>Weil …</p></div>');
    expect(reportNote('  ', 'x')).toBe('');
    ws = Fk.applyForm(ws, { op: 'note', pid: made.id, form: 'pspChart', text: '', at: 3 });
    expect(ws.projects!.find((x) => x.id === made.id)!.texts).toBeUndefined();
    const back = Fk.parseFormTemplates([{ ...Fk.REPORT_2020, id: 'kopie', name: 'Kopie' }]);
    expect(back?.[0].forms.find((f) => f.id === 'org')!.note).toEqual(Fk.REPORT_2020.forms.find((f) => f.id === 'org')!.note);
    expect(Fk.parseNote({ label: '  ' })).toBeUndefined();
    expect(Fk.parseNote({ label: 'X', pos: 'quer' })).toEqual({ pos: 'above', label: 'X' });
  });
});
