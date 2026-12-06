import { describe, expect, it } from 'vitest';
import * as DL from './docLook';
import { docKindOf } from './docs';
import { THEMES } from './look';
import { ICONS } from './icons';
import { DOC_LOOK_TEXT } from './terms';
import { EN } from './terms.en';
import { PART_OF } from './transferParts';
import { defaultWorkspace } from './workspace';
import { reducer } from './useWorkspace';
import type { DocFile } from './docs';
import type { Workspace } from './types';

async function css(): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/App.css', 'utf8'));
}

/** Variablen einer Darstellung aus App.css: erst `:root { … }`, darüber `:root[data-theme='x'] { … }`. */
function themeVars(src: string, theme: string): Record<string, string> {
  const out: Record<string, string> = {};
  const take = (head: string) => {
    const at = src.indexOf(head);
    if (at < 0) return;
    const body = src.slice(at + head.length, src.indexOf('\n}', at));
    for (const m of body.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  };
  take(':root {\n');
  if (theme !== 'dark') take(`:root[data-theme='${theme}'] {\n`);
  // einfache Verweise auflösen (Terminal: --text: var(--term))
  for (const [k, val] of Object.entries(out)) {
    const m = /^var\((--[a-z0-9-]+)\)$/.exec(val);
    if (m && out[m[1]]) out[k] = out[m[1]];
  }
  return out;
}

const ws0 = (): Workspace => defaultWorkspace();
const doc = (id: string, name: string): DocFile => ({ id, name, kind: docKindOf(name), size: 1, at: '2026-12-06T10:00:00Z' }) as DocFile;

/** V313 (F-275, Doc V312): Farbe und Symbol je Dokumentart. */
describe('V313 Dokumentfarben', () => {
  it('Standardfarben wie entschieden, je Art ein eigenes Symbol', () => {
    expect(DL.DOC_COLORS).toEqual({ word: '#2b579a', excel: '#217346', pdf: '#d93025', image: '#8e44ad', text: '#6b7280', iwork: '#0e7490', old: '#d9822b', other: '#475569' });
    const icons = DL.DOC_KINDS.map((k) => DL.DOC_ICON[k]);
    expect(new Set(icons).size).toBe(DL.DOC_KINDS.length);
    for (const i of icons) expect(ICONS[i]).toBeTruthy();
    expect(docKindOf('Folien.ppt')).toBe('old');
  });

  it('in allen 15 Darstellungen: Rand und Symbol ≥ 3 : 1, Name auf der Fläche ≥ 4,5 : 1', async () => {
    const src = await css();
    const shown = THEMES.map((t) => t.id).filter((t) => t !== 'system');
    expect(shown.length).toBe(15); // „wie das System“ zeigt hell oder dunkel
    for (const t of shown) {
      const v = themeVars(src, t);
      const gs = ['--panel', '--panel-2'].map((k) => DL.cssHex(v[k])).filter((x): x is string => !!x);
      expect(gs.length, t).toBeGreaterThan(0);
      // Terminal: Schrift folgt der Akzentfarbe (color-mix) – dort prüfen die Akzent-Tests die Schrift
      const strong = DL.cssHex(v['--strong']) ?? DL.cssHex(v['--text']);
      for (const k of DL.DOC_KINDS) {
        const tone = DL.docTone(DL.DOC_COLORS[k], gs);
        for (const g of gs) expect(DL.ratio(tone, g), `${t} ${k} ${g}`).toBeGreaterThanOrEqual(3);
        const fill = DL.docFill(tone, gs[0]);
        if (strong) expect(DL.ratio(strong, fill), `${t} ${k} Schrift`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('Anpassung hält die Farbe, wo sie schon reicht, und hellt auf dunklem Grund auf', () => {
    expect(DL.docTone('#d93025', ['#f6f7f9'])).toBe('#d93025');
    const t = DL.docTone('#2b579a', ['#131317']);
    expect(DL.ratio(t, '#131317')).toBeGreaterThanOrEqual(3);
    expect(DL.lum(t)).toBeGreaterThan(DL.lum('#2b579a'));
    expect(DL.docTone('#2b579a', [])).toBe('#2b579a');
    expect(DL.cssHex(' #ABC ')).toBe('#aabbcc');
    expect(DL.cssHex('rgb(19, 19, 23)')).toBe('#131317');
    expect(DL.cssHex('color-mix(in srgb, red, blue)')).toBeUndefined();
  });

  it('eigene Farbe setzen, Standard = keine eigene, alles zurücksetzen', () => {
    let ws = reducer(ws0(), { type: 'docColor', kind: 'pdf', color: '#C2185B' });
    expect(DL.docColorOf(ws, 'pdf')).toBe('#c2185b');
    expect(DL.docColorOf(ws, 'word')).toBe('#2b579a');
    ws = reducer(ws, { type: 'docColor', kind: 'word', color: '#0b7285' });
    ws = reducer(ws, { type: 'docColor', kind: 'pdf', color: '#d93025' });
    expect(ws.docColors).toEqual({ word: '#0b7285' });
    ws = reducer(ws, { type: 'docColor' });
    expect(ws.docColors).toBeUndefined();
    expect(reducer(ws0(), { type: 'docColor', kind: 'pdf', color: 'rot' }).docColors).toBeUndefined();
  });

  it('Laden nimmt nur bekannte Arten mit gültiger Farbe; gehört zu den Einstellungen', () => {
    expect(DL.parseDocColors({ word: '#112233', pdf: 'blau', foo: '#000000', excel: '#217346' })).toEqual({ word: '#112233' });
    expect(DL.parseDocColors(null)).toBeUndefined();
    expect(PART_OF.docColors).toBe('settings');
  });

  it('Zeichen an Zeile und Karte: Zahl, Art des ersten, alle Arten', () => {
    const ws = { ...ws0(), docs: [doc('d1', 'Angebot.pdf'), doc('d2', 'Brief.docx'), doc('d3', 'Rechnung.pdf')] } as Workspace;
    const n = { id: 'n1', attach: [{ kind: 'doc' as const, ref: 'd1', name: 'Angebot.pdf' }, { kind: 'doc' as const, ref: 'd2', name: 'Brief.docx' }, { kind: 'doc' as const, ref: 'd3', name: 'Rechnung.pdf' }] };
    expect(DL.docSignOf(ws, n)).toEqual({ count: 3, kind: 'pdf', kinds: ['pdf', 'word'] });
    expect(DL.docSignOf(ws, { id: 'n2', attach: [] })).toBeNull();
  });

  it('Texte deutsch und englisch, Ansage nennt Art und Name', () => {
    expect(DOC_LOOK_TEXT.chip('Word', 'Brief.docx')).toBe('Dokument, Word: Brief.docx');
    expect(DOC_LOOK_TEXT.sign(2, 'PDF, Word')).toBe('2 Dokumente (PDF, Word)');
    expect(EN.DOC_LOOK_TEXT?.head).toBe('Document colours');
    for (const k of Object.keys(DOC_LOOK_TEXT)) expect(k in (EN.DOC_LOOK_TEXT ?? {}), k).toBe(true);
  });
});

import * as Pl from './pruefliste';
describe('V313 Prüfliste', () => {
  it('neue Punkte 171–175 am Ende, Punkt 10 neu beschrieben (Stand 9)', () => {
    const neu = Pl.PRUEFLISTE.slice(170, 175);
    expect(neu.map((p) => p.nr)).toEqual([171, 172, 173, 174, 175]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(175);
    expect(Pl.PRUEF_REV).toBe(9);
    expect(Pl.PRUEF_ALT[10]?.length).toBe(1);
    expect(Pl.PRUEFLISTE.find((p) => p.nr === 10)?.schritte.join(' ')).toContain('Bearbeiten');
  });
});
