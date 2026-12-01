import { describe, expect, it } from 'vitest';
import * as DE from './terms';
import { EN } from './terms.en';
import { LOCALE, deviceLang, missingTexts, overlay, strayTexts, uiLang } from './lang';

type Bag = Record<string, unknown>;

describe('Sprache (NF-04, Doc V231)', () => {
  it('erste Wahl nach der Sprache des Geräts, sonst Deutsch (EN3)', () => {
    expect(deviceLang(['en-GB', 'de-DE'])).toBe('en');
    expect(deviceLang(['en'])).toBe('en');
    expect(deviceLang(['de-DE', 'en-US'])).toBe('de');
    expect(deviceLang(['fr-FR'])).toBe('de');
    expect(deviceLang([])).toBe('de');
    expect(deviceLang(undefined)).toBe('de');
  });
  it('Englisch heißt en-GB: 24 h, Tag vor Monat (EN6)', () => {
    expect(LOCALE.en).toBe('en-GB');
    expect(LOCALE.de).toBe('de-DE');
  });
  it('legt Felder über, lässt fehlende deutsch und ersetzt Listen als Ganzes (EN8)', () => {
    const base: Bag = { A: { x: 'eins', y: 'zwei', sub: { z: 'drei' }, list: ['a', 'b'], f: (n: number) => `${n} Stück` }, B: { q: 'bleibt' } };
    const n = overlay(base, { A: { x: 'one', sub: { z: 'three' }, list: ['c'], f: (k: number) => `${k} pcs` }, C: { gibt: 'es nicht' } });
    const a = base.A as Bag;
    expect(n).toBe(4);
    expect(a.x).toBe('one');
    expect(a.y).toBe('zwei');
    expect((a.sub as Bag).z).toBe('three');
    expect(a.list).toEqual(['c']);
    expect((a.f as (n: number) => string)(2)).toBe('2 pcs');
    expect((base.B as Bag).q).toBe('bleibt');
    expect('C' in base).toBe(false);
  });
  it('findet fehlende Übersetzungen als Pfade', () => {
    const base: Bag = { A: { x: 'eins', y: 'zwei', sub: { z: 'drei' }, n: 3 } };
    expect(missingTexts(base, { A: { x: 'one' } })).toEqual(['A.y', 'A.sub.z']);
    expect(missingTexts(base, { A: { x: 'one', y: 'two', sub: { z: 'three' } } })).toEqual([]);
  });
  it('jedes englische Feld hat ein deutsches Gegenstück (keine Tippfehler)', () => {
    expect(strayTexts(DE as unknown as Bag, EN as unknown as Bag)).toEqual([]);
  });
  it('englische Funktionen nehmen dieselben Werte wie die deutschen', () => {
    const de = DE as unknown as Record<string, Bag>;
    const en = EN as unknown as Record<string, Bag>;
    for (const [g, fields] of Object.entries(en)) {
      for (const [k, v] of Object.entries(fields ?? {})) {
        if (typeof v === 'function') expect([g, k, (v as Fn).length]).toEqual([g, k, (de[g][k] as Fn).length]);
      }
    }
  });
  it('fertig übersetzte Gruppen haben keine Lücken', () => {
    const done = ['LANG_TEXT', 'DESIGN_TEXT', 'DIALOG_TEXT', 'WIDTH_TEXT', 'TINT_TEXT', 'DESK_LOOK_TEXT', 'GROUP_TEXT', 'TOPBAR_TEXT', 'MENU_TEXT', 'SETTINGS_TEXT', 'WHEEL_TEXT', 'DISPLAY_TEXT', 'SCREEN_TEXT', 'LOOK_TEXT'];
    const de = DE as unknown as Bag;
    const en = EN as unknown as Bag;
    for (const g of done) expect([g, missingTexts(de[g] as Bag, en[g] as Bag)]).toEqual([g, []]);
  });
  it('ohne Browserfenster (Tests, Node meldet en-US) gilt Deutsch – die Wortliste bleibt deutsch', () => {
    expect(uiLang()).toBe('de');
    expect(DE.SETTINGS_TEXT.label).toBe('Einstellungen');
    expect(DE.WHEEL_TEXT.pos('Notizen', 2, 2)).toBe('Notizen, 2 von 2');
  });
  it('Kopfleiste und Zahnrad (Schritt 2): englische Texte mit gleichen Werten', () => {
    const en = EN as unknown as { TOPBAR_TEXT: typeof DE.TOPBAR_TEXT; MENU_TEXT: typeof DE.MENU_TEXT };
    expect(en.TOPBAR_TEXT.portals(1)).toBe('1 portal');
    expect(en.TOPBAR_TEXT.launcherLabel(3)).toBe('Launcher, 3 sources');
    expect(en.MENU_TEXT.lineWords.portrait).toEqual(['one column', 'two columns']);
  });
});
type Fn = (...a: unknown[]) => unknown;
