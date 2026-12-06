import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as Sp from './sampleProject';
import { parsePanel } from './storage';
import { reducer } from './useWorkspace';
import type { Workspace } from './types';
import { PORTAL_SHOW_TEXT } from './terms';
import { EN } from './terms.en';
import * as Pl from './pruefliste';
import { APP_VERSION } from './feedback';

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

/** V317 (Übergabe V316 „Offen a“): Liste aller Dokumente als Ansicht im Tab eines Portals. */
const setup = () => {
  const ws: Workspace = Sp.addSampleProject(W.defaultWorkspace(), 5);
  const p = ws.panels[0];
  return { ws, pid: p.id, tid: p.tabs[0].id };
};

describe('V317 Dokumente-Liste im Tab', () => {
  it('leerer Tab zeigt die Liste – auch ohne Dokumente, nichts wird angelegt', () => {
    const { ws: w0, pid, tid } = setup();
    const ws = reducer(w0, { type: 'tabShow', id: pid, tab: tid, doc: W.DOCS_ALL });
    expect(ws.panels[0].tabs[0]).toEqual({ id: tid, doc: W.DOCS_ALL });
    expect(ws.docs ?? []).toEqual(w0.docs ?? []);
    expect(W.tabLabel(ws.panels[0].tabs[0], ws)).toBe('Dokumente');
  });
  it('ein unbekanntes Dokument wird weiter abgelehnt', () => {
    const { ws: w0, pid, tid } = setup();
    expect(reducer(w0, { type: 'tabShow', id: pid, tab: tid, doc: 'gibts-nicht' })).toBe(w0);
  });
  it('Liste übersteht Laden, „Andere Auswahl“ leert den Tab', () => {
    const { ws: w0, pid, tid } = setup();
    const ws = reducer(w0, { type: 'tabShow', id: pid, tab: tid, doc: W.DOCS_ALL });
    const back = parsePanel(JSON.parse(JSON.stringify(ws.panels[0])));
    expect(back?.tabs[0].doc).toBe(W.DOCS_ALL);
    const left = No.leaveTab(ws, pid, tid);
    expect(left.panels[0].tabs[0].doc).toBeUndefined();
  });
  it('Rad „Dokument“: erste Raste ist die Liste, dieselbe DocsList wie im Cockpit', async () => {
    const s = await src('components/PortalShow.tsx');
    expect(s).toContain('options={[{ id: DOCS_ALL, name: T.docsAll, hint: T.docsAllHint(docs.length) }, ...docs.map(');
    expect(s).toContain('<DocsList ws={p.ws} query={q} dispatch={p.dispatch} say={p.say} />');
    expect(s).toContain("onKeyDown={(e) => e.key === 'Escape' && q && (e.stopPropagation(), setQ(''))}");
  });
  it('Texte de/en', () => {
    for (const T of [PORTAL_SHOW_TEXT, EN.PORTAL_SHOW_TEXT as typeof PORTAL_SHOW_TEXT]) {
      expect(T.docsAll).toBeTruthy();
      expect(T.docsAllHint(3)).toContain('3');
      expect(T.docsAllName).toBeTruthy();
      expect(T.docsFind).toBeTruthy();
      expect(T.docsFindHint).toBeTruthy();
    }
  });
});

describe('V317 alte Systeme lesbar', () => {
  it('Lineal, „≡“-Knopf, Terminal-Platzhalter, nie unter 12 px', async () => {
    const css = await src('App.css');
    expect(css).toContain(".ruler__size.has-fx {\n  color: var(--text);\n  background: var(--panel);");
    expect(css).toContain(":root[data-theme='amiga'] .toolbar.toolbar.toolbar.toolbar > .tb-center > button.ovf__knob { color: #fff; --btn-ink: #fff; }");
    expect(css).toContain(":root[data-theme='terminal'] .win--active .win__bar ::placeholder { color: rgba(0, 0, 0, 0.85); }");
    expect(css).toContain('.toolbar.toolbar.toolbar.toolbar > .tb-center > button.ovf__knob { color: var(--text); --btn-ink: var(--text); background: var(--panel);');
    expect(css).toContain('.win__address input { font-size: max(12px, 0.82em); }');
    expect(css).toContain('.ruler__num { font-size: 12px; }');
    expect(css).toContain('font-size: max(12px, 0.75em); /* V317');
  });
});

describe('V317 Prüfliste und Version', () => {
  it('neue Punkte 186–187 am Ende', () => {
    expect(Pl.PRUEFLISTE.slice(185, 187).map((p) => p.nr)).toEqual([186, 187]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(187);
  });
  it('APP_VERSION ab V317', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(317));
});
