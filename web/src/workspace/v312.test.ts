import { describe, expect, it } from 'vitest';
import * as R from './research';
import * as NS from './noteSources';
import { RESEARCH_TEXT } from './terms';
import { EN } from './terms.en';
import { idsIn, noteById, parseNoteViews, viewsOf } from './notes';
import { addProject } from './projects';
import { defaultWorkspace } from './workspace';
import { reducer } from './useWorkspace';

const URL1 = 'https://de.wikipedia.org/wiki/Photosynthese';

/** V312 (F-274, Doc V311): Notiz zur Seite – Stelle, Bedeutung und Notizbuch. */
describe('V312 Markierung als Zitat und Stelle (Option B)', () => {
  it('kurze Markierung: ganze Stelle, lange: Anfang … Ende', () => {
    expect(R.spotFromQuote('Licht wird zu Zucker')).toEqual({ section: 'Licht wird zu Zucker', quote: true });
    const long = 'eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf';
    expect(R.spotFromQuote(long)).toEqual({ section: 'eins zwei drei vier fünf', to: 'acht neun zehn elf zwölf', quote: true });
  });
  it('Zitat steht unter einer leeren ersten Zeile', () => {
    expect(R.quoteNoteText('Zeile A\nZeile B')).toBe('\n> Zeile A\n> Zeile B');
  });
  it('Zwischenablage: Text ja, nackte Adresse, zu lang oder schon übernommen nein', () => {
    expect(R.clipUse('Licht wird zu Zucker').kind).toBe('quote');
    expect(R.clipUse('https://example.org/x').kind).toBe('none');
    expect(R.clipUse('x'.repeat(R.QUOTE_MAX + 1)).kind).toBe('none');
    expect(R.clipUse('Licht', 'Licht').kind).toBe('none');
    expect(R.clipUse('  ').kind).toBe('none');
  });
});

describe('V312 Link zu Markierung (Option C)', () => {
  it('Textfragment wird Textstelle (mit Vorher/Nachher und Ende)', () => {
    expect(NS.textFragment(':~:text=Licht%20und%20Wasser')).toEqual({ section: 'Licht und Wasser', quote: true });
    expect(NS.textFragment(':~:text=vor-,Anfang%20hier,Ende%20da,-nach')).toEqual({ section: 'Anfang hier', to: 'Ende da', quote: true });
    expect(NS.textFragment('Abschnitt')).toBeUndefined();
  });
  it('Adresse mit Textfragment ergibt Stelle; zurück springt sie per Textfragment', () => {
    const at = NS.spotFromUrl(`${URL1}#:~:text=Licht%20und%20Wasser`)!;
    expect(at).toEqual({ section: 'Licht und Wasser', quote: true });
    expect(NS.urlWithSpot(URL1, at)).toBe(`${URL1}#:~:text=Licht%20und%20Wasser`);
    expect(NS.urlWithSpot(URL1, { section: 'A-B, C', to: 'Ende', quote: true })).toBe(`${URL1}#:~:text=A%2DB%2C%20C,Ende`);
    expect(NS.spotText({ section: 'Anfang', to: 'Ende', quote: true })).toBe('„Anfang … Ende“');
  });
  it('Zwischenablage mit „Link zu Markierung“', () => {
    const u = R.clipUse(`${URL1}#:~:text=Anfang,Ende`);
    expect(u.kind).toBe('link');
    if (u.kind === 'link') expect(u.quote).toBe('Anfang … Ende');
  });
});

describe('V312 Notizblock „Recherche“ je Projekt (Option 3)', () => {
  it('ohne Filter „Recherche“, wiederverwendet, neueste oben, Zitat und Stelle', () => {
    let ws = reducer(defaultWorkspace(), { type: 'noteForPage', note: 'n1', url: URL1, title: 'Photosynthese', sid: 's1', view: 'v1', quote: 'Licht wird zu Zucker', at: R.spotFromQuote('Licht wird zu Zucker') });
    ws = reducer(ws, { type: 'noteForPage', note: 'n2', url: URL1, title: 'Photosynthese', sid: 's2', view: 'v2' });
    const rv = R.researchView(ws)!;
    expect(rv.name).toBe('Recherche');
    expect(viewsOf(ws).filter((v) => v.research).length).toBe(1);
    expect(idsIn(rv)).toEqual(['n2', 'n1']);
    const n1 = noteById(ws, 'n1')!;
    expect(n1.text).toBe('\n> Licht wird zu Zucker');
    expect(n1.unsaved).toBe(true);
    expect(n1.sources?.[0].at).toEqual({ section: 'Licht wird zu Zucker', quote: true });
  });
  it('mit Projekt-Filter „Recherche · Projekt“, Notiz bekommt das Projekt', () => {
    const p = addProject(defaultWorkspace(), 'E-Sources')!;
    const ws = reducer(p.ws, { type: 'noteForPage', note: 'n1', url: URL1, title: 'P', sid: 's1', view: 'v1', project: p.id });
    expect(R.researchView(ws, p.id)?.name).toBe('Recherche · E-Sources');
    expect(R.researchView(ws)).toBeUndefined();
    expect(noteById(ws, 'n1')?.project).toBe(p.id);
  });
  it('Recherche-Merkmal übersteht Laden', () => {
    const ws = reducer(defaultWorkspace(), { type: 'noteForPage', note: 'n1', url: URL1, title: 'P', sid: 's1', view: 'v1' });
    const back = parseNoteViews(JSON.parse(JSON.stringify(viewsOf(ws))), new Set(['n1']), new Set());
    expect(back.find((v) => v.id === 'v1')?.research).toEqual({});
  });
  it('eingefügter Link zu Markierung: Quelle + Stelle', () => {
    let ws = reducer(defaultWorkspace(), { type: 'noteForPage', note: 'n1', url: 'https://example.org/', title: 'B', sid: 's1' });
    ws = reducer(ws, { type: 'noteLinkSpot', note: 'n1', url: URL1, title: 'Photosynthese', at: { section: 'Licht', quote: true }, sid: 's2' });
    expect(noteById(ws, 'n1')?.sources?.some((l) => l.at?.quote && l.at.section === 'Licht')).toBe(true);
  });
  it('Texte de/en', () => {
    expect(RESEARCH_TEXT.base).toBe('Recherche');
    expect((EN as any).RESEARCH_TEXT.base).toBe('Research');
    expect((EN as any).RESEARCH_TEXT.open).toBeTruthy();
  });
});

import { layoutCode } from './keyLayout';
import { COMMENT_TEXT } from './terms';

describe('V312 Kürzel folgen der Tastaturbelegung', () => {
  const de = new Map([['KeyY', 'z'], ['KeyZ', 'y'], ['KeyN', 'n'], ['Digit1', '1']]);
  it('deutsche Tastatur: Taste mit dem Z meldet KeyZ', () => {
    expect(layoutCode('KeyY', de)).toBe('KeyZ');
    expect(layoutCode('KeyZ', de)).toBe('KeyY');
    expect(layoutCode('KeyN', de)).toBe('KeyN');
  });
  it('ohne Belegung oder bei Nicht-Buchstaben bleibt der Code', () => {
    expect(layoutCode('KeyY', undefined)).toBe('KeyY');
    expect(layoutCode('Digit1', de)).toBe('Digit1');
  });
});

describe('V312 Antworten auf Kommentare', () => {
  it('Texte de/en, Enter speichert', () => {
    expect(COMMENT_TEXT.replyRead).toBe('Antworten + gelesen');
    expect(COMMENT_TEXT.replyDone).toBe('Antworten + erledigt');
    expect(COMMENT_TEXT.hint).toContain('Umschalt+Enter');
    expect((EN as any).COMMENT_TEXT.replyDone).toBe('Reply + done');
  });
});

import * as Pl from './pruefliste';
import { APP_VERSION } from './feedback';
describe('V312 Prüfliste und Version', () => {
  it('neue Punkte 162–170 (V313: Liste wächst weiter)', () => {
    const neu = Pl.PRUEFLISTE.slice(161, 170);
    expect(neu.map((p) => p.nr)).toEqual([162, 163, 164, 165, 166, 167, 168, 169, 170]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(170);
  });
  it('Version ab V312', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(312));
});
