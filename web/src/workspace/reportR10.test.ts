/** F-253 Schritt 5 (V270, Doc V225 R10): Hauptkapitel und Unterkapitel wie im Report, „Tabelle n“ / „Abbildung n“
 *  fortlaufend, daraus Abbildungs-, Tabellen- und Anlagenverzeichnis nach dem Glossar. */
import { describe, expect, it } from 'vitest';
import type { Project, Workspace } from './types';
import * as W from './workspace';
import * as Fk from './formKit';
import * as Pj from './projects';
import * as Rp from './gpmReport';

const setup = (tpl = Fk.REPORT_2020_ID) => {
  const made = Pj.addProject(W.defaultWorkspace(), 'R10', {}, 1)!;
  const patch: Partial<Project> = {
    goals: [{ id: 'g1', code: 'L1', text: 'Halle steht', kind: 'perf' }],
    stakeholders: [{ id: 's1', code: 'SH-IN 01', name: 'Anna Alt' }],
  };
  let ws: Workspace = { ...made.ws, projects: made.ws.projects!.map((p) => (p.id === made.id ? { ...p, ...patch } : p)) };
  ws = Fk.setTemplate(ws, made.id, tpl);
  return { ws, pid: made.id };
};
const strip = (h: string) => h.replace(/<a class="abk"[^>]*>([^<]*)<\/a>/g, '$1');

describe('V270: R10 Überschriften, Beschriftungen, Verzeichnisse', () => {
  it('zählt Abbildungen und Tabellen in Reihenfolge; Fortsetzung behält die Nummer; Tabelle nennt ihre Abbildung', () => {
    const html = '<figure><figcaption class="meta" data-cap="abb">Phasenplan</figcaption></figure><p class="meta tcap" data-cap="tab">Phasentabelle</p>'
      + '<figure><figcaption class="meta" data-cap="abb">Balkenplan (Teil 1 von 2)</figcaption></figure><figure><figcaption class="meta" data-cap="abb+">Balkenplan (Teil 2 von 2)</figcaption></figure>'
      + '<p class="meta tcap" data-cap="tab">Werte zur Abbildung §ABB§</p>';
    const n = Rp.numberCaptions(html);
    expect(n.figs.map((x) => x.text)).toEqual(['Abbildung 1: Phasenplan', 'Abbildung 2: Balkenplan (Teil 1 von 2)']);
    expect(n.tabs.map((x) => x.text)).toEqual(['Tabelle 1: Phasentabelle', 'Tabelle 2: Werte zur Abbildung 2']);
    expect(n.html.includes('<figcaption class="meta">Abbildung 2: Balkenplan (Teil 2 von 2)</figcaption>')).toBe(true);
    expect(n.html.includes('id="tab-1">Tabelle 1: Phasentabelle</p>')).toBe(true);
    expect(n.html.includes('data-cap')).toBe(false);
  });
  it('Verzeichnisse folgen dem Glossar: 18.1 → 18.2–18.4, 17.1 → 17.2–17.4, ohne Glossar ohne Nummer', () => {
    expect(Rp.listNumbers('18.1')).toEqual(['18.2', '18.3', '18.4']);
    expect(Rp.listNumbers('6.1')).toEqual(['6.2', '6.3', '6.4']);
    expect(Rp.listNumbers('')).toEqual(['', '', '']);
    const l = Rp.captionLists('18.1', [{ id: 'abb-1', text: 'Abbildung 1: X' }], [], [{ id: 'an-fb', name: 'Anlage A Problemstellungen (1)' }]);
    expect(l.toc.map((e) => `${e.no} ${e.name}`)).toEqual(['18.2. Abbildungsverzeichnis', '18.3. Tabellenverzeichnis', '18.4. Anlagenverzeichnis']);
    expect(l.html.includes('<span class="toc__pg" href="#abb-1">')).toBe(true);
    expect(l.html.includes('Keine Tabellen im Bericht.')).toBe(true);
    expect(l.html.includes('href="#an-fb"')).toBe(true);
  });
  it('Report 2020: Hauptkapitel mit ICB-Bezug, Unterkapitel im Wortlaut des Leitfadens, gleiche Unterkapitel nur einmal', () => {
    const t = Fk.REPORT_2020;
    const heads = Rp.reportHeads(t, t.forms);
    expect(heads.get('r20-1-1')).toEqual({ chap: '1. Projektdesign [4.5.1]', head: true });
    expect(heads.get('goals')).toEqual({ head: true });
    expect(heads.get('nongoals')).toEqual({ head: false });
    expect(heads.get('goalTree')).toEqual({ head: false });
    expect(heads.get('r20-16')).toEqual({ chap: '16. Eigenständigkeitserklärung', head: false });
    expect(heads.get('teamRoles')?.chap).toBe('13. Selbstreflexion und Selbstmanagement [4.4.1]');
    // Kapitel 4 in Report-Reihenfolge mit eigenen Nummern
    expect(t.forms.filter((f) => f.chapter.startsWith('4')).map((f) => `${f.chapter} ${f.id}`)).toEqual(['4.1 envPortfolio', '4.2 stakeholders', '4.3 shPortfolio']);
    const toc = Rp.tocEntries(t, t.forms, []);
    expect(toc.filter((e) => e.no === '2.2.').map((e) => e.name)).toEqual(['Darstellung von operationalisierten Zielen mit Sozialziel und Nichtziel']);
    expect(toc.find((e) => e.no === '13.')?.name).toBe('Selbstreflexion und Selbstmanagement [4.4.1]');
    // der Name bleibt im Kapitel-Rad (Formular) und steht in der Beschriftung
    expect(t.forms.find((f) => f.id === 'goals')).toMatchObject({ name: 'Projektziele', caption: 'Zielbeschreibung mit Operationalisierung' });
  });
  it('Inhaltsverzeichnis: Verzeichnisse direkt nach dem Glossar, Anlagen bleiben davor', () => {
    const t = Fk.REPORT_2020;
    const l = Rp.captionLists('18.1', [], [], []);
    const toc = Rp.tocEntries(t, t.forms, [{ id: 'an-fb', name: 'Anlage A' }], l.toc);
    const i = toc.findIndex((e) => e.no === '18.1.');
    expect(toc.slice(i + 1).map((e) => e.no)).toEqual(['18.2.', '18.3.', '18.4.']);
    expect(toc.findIndex((e) => e.href === '#an-fb')).toBeLessThan(i);
  });
  it('Bericht Report 2020: Beschriftungen nummeriert, Verzeichnisse mit Verweisen, Seitenzahlen nur mit Paged.js', () => {
    const { ws, pid } = setup();
    const html = strip(Rp.reportHtml(ws, pid, { day: '2026-12-05' }));
    expect(html.includes('<h2 class="chap">2. Anforderung und Ziele [4.5.2]</h2>')).toBe(true);
    expect(html.includes('<h2>2.2 Darstellung von operationalisierten Zielen mit Sozialziel und Nichtziel')).toBe(true);
    expect(/<p class="meta tcap" id="tab-1">Tabelle 1: Zielbeschreibung mit Operationalisierung<\/p>/.test(html)).toBe(true);
    expect(/id="abb-1">Abbildung 1: Formular: Projektsteckbrief/.test(html)).toBe(true);
    expect(html.includes('Abbildung:')).toBe(false);
    expect(html.includes('<h2 class="chap">18. Anhang</h2>')).toBe(true);
    // Reihenfolge: Glossar, dann 18.2–18.4
    const g = html.indexOf('id="f-abbrevs"');
    expect(g).toBeGreaterThan(0);
    expect(html.indexOf('id="vz-abb"')).toBeGreaterThan(g);
    expect(html.indexOf('id="vz-tab"')).toBeGreaterThan(html.indexOf('id="vz-abb"'));
    expect(html.includes('<h2>18.2 Abbildungsverzeichnis</h2>')).toBe(true);
    expect(html.includes('<a href="#tab-1"><span class="toc__t">Tabelle 1: Zielbeschreibung mit Operationalisierung</span>')).toBe(true);
    expect(html.includes('<span class="toc__no">18.3.</span><span class="toc__t">Tabellenverzeichnis</span>')).toBe(true);
    // jede Nummer genau einmal vergeben
    const ids = [...html.matchAll(/id="(abb|tab)-(\d+)"/g)].map((m) => m[0]);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('GPM Level D: gleiche Regel ohne eigene Kapiteltitel; Name als Überschrift, Verzeichnisse als 17.2–17.4', () => {
    const { ws, pid } = setup(Fk.GPM_D_ID);
    const html = strip(Rp.reportHtml(ws, pid, { day: '2026-12-05' }));
    expect(html.includes('<h2 class="chap">2. Anforderung und Ziele [4.5.2]</h2>')).toBe(true);
    expect(/Tabelle \d+: Projektziele/.test(html)).toBe(true);
    expect(html.includes('<h2>17.2 Abbildungsverzeichnis</h2>')).toBe(true);
  });
  it('Kopien behalten Hauptkapitel und Beschriftungen', () => {
    const copy = Fk.parseFormTemplates([{ ...JSON.parse(JSON.stringify(Fk.REPORT_2020)), id: 'mine', name: 'Meine' }]);
    expect(copy[0].chapters?.['13']).toBe('Selbstreflexion und Selbstmanagement [4.4.1]');
    expect(copy[0].forms.find((f) => f.id === 'risks')?.caption).toBe('Risikotabelle 1 (qualifizierte Analyse)');
  });
  it('Erläuterung mit gleicher Überschrift wie das Unterkapitel steht ohne doppelte Zwischenüberschrift', () => {
    expect(Rp.reportNote('Text', '')).toBe('<div class="note"><p>Text</p></div>');
  });
});

describe('V270: R10 Anlagen', () => {
  it('Inhalte einer Anlage tragen keine Nummer, die Anlage steht im Anlagenverzeichnis', async () => {
    const W2 = await import('./workspace');
    const S = await import('./sampleProject');
    let ws = S.addSampleProject(W2.defaultWorkspace(), Date.parse('2026-12-05'));
    ws = Fk.setTemplate(ws, S.SAMPLE_PROJECT, Fk.REPORT_2020_ID);
    const html = strip(Rp.reportHtml(ws, S.SAMPLE_PROJECT, { day: '2026-12-05' }));
    const an = html.indexOf('id="a-cg-an1"');
    expect(an).toBeGreaterThan(0);
    const annexPart = html.slice(an, html.indexOf('id="f-abbrevs"'));
    expect(/(Abbildung|Tabelle) \d+:/.test(annexPart)).toBe(false);
    expect(html.includes('<a href="#a-cg-an1"><span class="toc__t">Anlage 1: Zentraltabelle')).toBe(true);
    expect(html.includes('30.06.2021 30.06.2021')).toBe(false);
  });
});
