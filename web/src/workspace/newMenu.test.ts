/** V227 (Enrico 01.12.): Rad „New“ statt NewSlot · NewDoc · NewTask, Fokus-Zeile in der Uhr, Design nur im Zahnrad. */
import { describe, expect, it } from 'vitest';
import { CLOCK_TEXT, NEW_TEXT } from './terms';
import { HELP } from './help';
import { HELP_ICON } from './icons';
import { TOURS } from './tour';

describe('Rad „New“ (V227)', () => {
  const pages = Object.entries(NEW_TEXT.pages);
  it('neun Seiten: erst Bedienelemente, dann Inhalte (Enrico 09:03), je mit Hinweis', () => {
    expect(pages.map(([, p]) => p.name)).toEqual(['Desk', 'Slot', 'Pad', 'Portal', 'Note', 'Doc', 'Task', 'Project', 'Source']);
    for (const [, p] of pages) expect(p.hint.length).toBeGreaterThan(10);
  });
  it('Namen sind eindeutig und keiner ist Anfang eines anderen (Fokus nach „Zurück“ sucht per Anfang)', () => {
    for (const [, a] of pages) for (const [, b] of pages) if (a !== b) expect(b.name.startsWith(a.name)).toBe(false);
  });
  it('Note und Task nennen ihr Tastenkürzel', () => {
    expect(NEW_TEXT.pages.note.key).toBe('Alt/⌥+N');
    expect(NEW_TEXT.pages.task.key).toBe('Alt/⌥+B');
  });
  it('Zurück nennt die Seite, neue Zeichen tragen U+FE0E', () => {
    expect(NEW_TEXT.back('Doc')).toContain('Doc');
    expect(NEW_TEXT.back('Doc')).toContain('‹︎');
    expect(NEW_TEXT.more).toBe('›︎');
  });
  it('Hilfe „Rad New“ nennt alle Seiten, beide Gruppen und beide Kürzel, mit Symbol', () => {
    const h = HELP.find((e) => e.id === 'newMenu')!;
    for (const [, p] of pages) expect(h.text).toContain(p.name);
    expect(h.keys).toContain('Alt/⌥+N');
    expect(h.keys).toContain('Alt/⌥+B');
    expect(HELP_ICON.newMenu).toBeTruthy();
    expect(h.text).toContain('Bedienelemente');
    expect(h.text).toContain('Inhalte');
  });
  it('Touren zeigen nicht mehr auf die alten Knöpfe, auf die Fokus-Zeile oder den Design-Knopf', () => {
    const all = JSON.stringify(TOURS);
    for (const old of ['.tb-nt', '.tb-tk', '.tb-newslot', '.tb-newdesk', '.tb-add', '.focusline', '.tb-design']) expect(all).not.toContain(old);
    expect(all).toContain('.tb-newmenu');
  });
  it('Blatt der Uhr hat die Woche mit „Fokus im Cockpit …“', () => {
    expect(CLOCK_TEXT.weekHead).toBe('Diese Woche');
    expect(CLOCK_TEXT.weekOpen).toContain('Cockpit');
  });
  it('Hilfe „Design“ sagt, wo der Knopf jetzt steht', () => {
    expect(HELP.find((e) => e.id === 'design')!.text).toContain('Zahnrad › Darstellung');
  });
});
