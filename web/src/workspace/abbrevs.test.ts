import { describe, expect, it } from 'vitest';
import * as A from './abbrevs';
import * as W from './workspace';
import * as Pj from './projects';
import * as Fk from './formKit';
import * as Sp from './sampleProject';

describe('F-243 (V177): Abkürzungsverzeichnis/Glossar im Report', () => {
  it('A1/A9/A10: Grundliste, Erklärung im Text, eigener Eintrag gewinnt; zwei Bedeutungen mit „;“', () => {
    const m = A.abbrevMap({ abbrevs: [{ id: 'a', code: 'AG', meaning: 'Auftraggeber' }, { id: 'b', code: 'AG', meaning: 'Arbeitgeber-Anteil' }, { id: 'c', code: 'CG', meaning: 'ColorGentlemen' }] }, ['Das Projektbüro (PB) plant.']);
    expect(m.get('PL')).toBe('Projektleitung');
    expect(m.get('PB')).toBe('Projektbüro');
    expect(m.get('AG')).toBe('Auftraggeber; Arbeitgeber-Anteil');
    expect(m.get('CG')).toBe('ColorGentlemen');
    expect(A.ABBREV_BASE.ICB4).toContain('Competence');
  });
  it('A5: verlinkt im Text und in Tabellen, nicht in Überschriften, Inhalt, Grafiken, Links, Unterschriften', () => {
    const html = '<h2>AP und PL</h2><nav class="toc"><a href="#x">PL</a></nav><p>Der PL plant jedes AP; QMB prüft.</p><table><tr><td>PSP-Code</td></tr></table><svg><text>PL</text></svg><div class="signs"><span>PL</span></div><p>APV</p>';
    const out = A.linkAbbrevs(html, ['PL', 'AP', 'QMB', 'PSP', 'APV', 'QM']);
    expect(out).toContain('<h2>AP und PL</h2>');
    expect(out).toContain('<a href="#x">PL</a>');
    expect(out).toContain('Der <a class="abk" href="#abk-PL">PL</a> plant jedes <a class="abk" href="#abk-AP">AP</a>; <a class="abk" href="#abk-QMB">QMB</a> prüft.');
    expect(out).toContain('<td><a class="abk" href="#abk-PSP">PSP</a>-Code</td>');
    expect(out).toContain('<svg><text>PL</text></svg>');
    expect(out).toContain('<div class="signs"><span>PL</span></div>');
    expect(out).toContain('<p><a class="abk" href="#abk-APV">APV</a></p>');
  });
  it('A3: Kapitel mit vorkommenden und allen eigenen (auch unbenutzten), alphabetisch, Anker auch bei „n.N“', () => {
    const html = '<html><body><p>Der PL und die QMB.</p></body></html>';
    const out = A.withGlossary(html, { abbrevs: [{ id: 'a', code: 'n.N', meaning: 'no Name' }, { id: 'b', code: 'UBB', meaning: 'Unbedenklichkeitsbescheinigung' }] }, '17.1');
    expect(out).toContain('<h2>17.1 Abkürzungsverzeichnis/Glossar (alphabetische Reihenfolge)</h2>');
    const keys = [...out.matchAll(/<span class="abklist__k">([^<]*)<\/span>/g)].map((m) => m[1]);
    expect(keys).toEqual(['n.N', 'PL', 'QMB', 'UBB']);
    expect(out).not.toContain('Arbeitspaket');
    expect(out).toContain(`id="${A.abbrevAnchor('n.N')}"`);
    expect(A.abbrevAnchor('n.N')).toMatch(/^abk-[A-Za-z0-9_]+$/);
    expect(out.indexOf('id="f-abbrevs"')).toBeLessThan(out.indexOf('</body>'));
    // im Kapitel selbst keine Links
    expect(out.slice(out.indexOf('id="f-abbrevs"'))).not.toContain('class="abk"');
  });
  it('A7: Abkürzungen und noch unbekannte Kürzel im Text finden', () => {
    const known = A.abbrevMap(undefined);
    const f = A.findAbbrevs('PL und XYZ prüfen das AP, OK? Version II', known);
    expect(f.map((x) => x.code)).toEqual(['PL', 'XYZ', 'AP']);
    expect(f[1].meaning).toBeUndefined();
    expect(A.isCandidate('A1')).toBe(false);
    expect(A.isCandidate('KW')).toBe(true);
  });
  it('Report des Beispielprojekts: Kapitel 17.1 nach den Anlagen, Inhalt mit „17. Anhang“, Abkürzungen verlinkt', async () => {
    const R = await import('./gpmReport');
    const pid = Sp.SAMPLE_PROJECT;
    const ws = Sp.addSampleProject(W.defaultWorkspace(), 5);
    const html = R.reportHtml(ws, pid, { version: 'V177', day: '2027-03-15' });
    const at = html.indexOf('id="f-abbrevs"');
    expect(at).toBeGreaterThan(html.indexOf('id="f-annexes"'));
    expect(at).toBeGreaterThan(html.lastIndexOf('<section id="a'));
    expect(html).toContain('href="#f-abbrevs"');
    expect(html).toContain('Anhang');
    expect(html).toContain('class="abk" href="#abk-');
    expect(html).toContain('<span class="abklist__k">CG</span> – <span class="abklist__v">ColorGentlemen</span>');
    // V177 (Enrico 22:00): „Zurück zur Stelle“ im Bericht am Bildschirm, beim Drucken weg
    expect(html).toContain(A.BACK_LABEL);
    expect(html).toContain('beforeprint');
  });
  it('A4: Formular 17.1 in der Vorlage, neue Zeile mit vorgegebenem Kürzel; Organigramm nimmt eigene Bedeutung', async () => {
    const f = Fk.GPM_D.forms.find((x) => x.id === 'abbrevs')!;
    expect(f.chapter).toBe('17.1');
    expect(Fk.GPM_D.forms.at(-1)!.id).toBe('abbrevs');
    const pid = Sp.SAMPLE_PROJECT;
    const ws = Sp.addSampleProject(W.defaultWorkspace(), 5);
    const r = Fk.addRow(ws, pid, f, { id: 'abk-x', init: { code: 'XYZ' } })!;
    expect(Pj.projectById(r.ws, pid)!.abbrevs!.some((a) => a.id === 'abk-x' && a.code === 'XYZ')).toBe(true);
    const Fg = await import('./gpmFigures');
    expect(Fg.orgAbbrevs(['TL Aufbau'], new Map([['TL', 'Teamleiter Lack']]))).toEqual([['TL', 'Teamleiter Lack']]);
  });

  it('V179: Formular 17.1 zeigt die Zeilen, die der Bericht von selbst aufnimmt; „Anpassen“ legt mit Bedeutung an', async () => {
    const Rp = await import('./gpmReport');
    const pid = Sp.SAMPLE_PROJECT;
    const ws = Sp.addSampleProject(W.defaultWorkspace(), 5);
    const rows = Rp.reportGlossRows(ws, pid, '2026-11-29');
    const derived = rows.filter((r) => !r.own).map((r) => r.code);
    // vor dem Verlinken gezählt – sonst fänden sich nur die eigenen Zeilen
    expect(derived).toContain('AP');
    expect(derived).toContain('PSP');
    expect(rows.find((r) => r.code === 'AP')!.meaning).toBe('Arbeitspaket');
    // dieselben Zeilen wie im Kapitel 17.1 des Berichts
    const html = Rp.reportHtml(ws, pid, { day: '2026-11-29' });
    for (const r of rows) expect(html).toContain(`id="${A.abbrevAnchor(r.code)}"`);
    const f = Fk.GPM_D.forms.find((x) => x.id === 'abbrevs')!;
    const r = Fk.addRow(ws, pid, f, { id: 'abk-ap', init: { code: 'AP', meaning: 'Arbeitspaket (eigen)' } })!;
    expect(A.abbrevMap(Pj.projectById(r.ws, pid)).get('AP')).toBe('Arbeitspaket (eigen)');
    expect(Rp.reportGlossRows(r.ws, pid, '2026-11-29').find((x) => x.code === 'AP')!.own).toBe(true);
  });
});
