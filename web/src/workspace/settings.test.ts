/** F-254 (V226): Zahnrad mit Kategorien – Texte vollständig, Hilfe nennt jede Kategorie, Touren zeigen aufs Zahnrad. */
import { describe, expect, it } from 'vitest';
import { SETTINGS_TEXT } from './terms';
import { HELP } from './help';
import { TOURS } from './tour';

describe('Einstellungen nach Kategorien (F-254)', () => {
  const pages = Object.values(SETTINGS_TEXT.pages);
  it('acht Kategorien, jede mit Namen und Hinweis', () => {
    expect(pages.length).toBe(8);
    for (const p of pages) {
      expect(p.name.length).toBeGreaterThan(3);
      expect(p.hint.length).toBeGreaterThan(5);
    }
  });
  it('Namen sind eindeutig und keiner ist Anfang eines anderen (Fokus nach „Zurück“ sucht per Anfang)', () => {
    for (const a of pages) for (const b of pages) if (a !== b) expect(b.name.startsWith(a.name)).toBe(false);
  });
  it('die Hilfe „Einstellungen öffnen“ nennt jede Kategorie, Hilfe und Feedback', () => {
    const h = HELP.find((e) => e.id === 'settings')!;
    for (const p of pages) expect(h.text).toContain(p.name.split(' ')[0]);
    expect(h.text).toContain('Feedback');
    expect(h.text).toContain('Taste ?');
  });
  it('Start-Tour zeigt für Hilfe und Feedback aufs Zahnrad, nicht mehr auf die alten Knöpfe', () => {
    const all = JSON.stringify(TOURS);
    expect(all).not.toContain('.tb-help');
    expect(all).not.toContain('.tb-fb');
    expect(TOURS.start.find((s) => s.id === 'help')?.target).toBe('.toolbar .tb-gear');
    expect(TOURS.start.find((s) => s.id === 'feedback')?.target).toBe('.toolbar .tb-gear');
  });
  it('„Zurück“ nennt die Kategorie', () => {
    expect(SETTINGS_TEXT.back('Werkzeuge')).toContain('Werkzeuge');
    expect(SETTINGS_TEXT.helpOn('Werkzeuge')).toContain('Werkzeuge');
  });
});
