import { describe, expect, it } from 'vitest';
import { CONTENT_WIDTH_DEFAULT, contentMax, contentVars, parseContentWidth } from './contentWidth';

describe('Inhaltsbreite (V219)', () => {
  it('liest nur bekannte Werte, sonst Automatisch', () => {
    expect(parseContentWidth('read')).toBe('read');
    expect(parseContentWidth('full')).toBe('full');
    expect(parseContentWidth('breit')).toBe(CONTENT_WIDTH_DEFAULT);
    expect(parseContentWidth(null)).toBe('auto');
  });
  it('Automatisch: bis 27" (2560 px) wie bisher 1600 px, darüber mitwachsend', () => {
    expect(contentMax('auto', 1440)).toBe(1600);
    expect(contentMax('auto', 2560)).toBe(1600);
    expect(contentMax('auto', 3440)).toBe(2150);
    expect(contentMax('auto', 5120)).toBe(3200);
    expect(contentMax('auto', 1440, true)).toBe(1800);
    expect(contentMax('auto', 5120, true)).toBe(3200);
  });
  it('Lesebreite bleibt fest, Ganze Breite ohne Grenze', () => {
    expect(contentMax('read', 5120)).toBe(1600);
    expect(contentMax('read', 5120, true)).toBe(1800);
    expect(contentMax('full', 5120)).toBe(Infinity);
  });
  it('CSS-Variablen passen zu den Werten', () => {
    expect(contentVars('read')).toEqual({ content: '1600px', pad: '1800px', note: '56em', table: '1600px' });
    expect(contentVars('full')).toEqual({ content: 'none', pad: 'none', note: 'none', table: 'none' });
    expect(contentVars('auto').content).toBe('max(1600px, 62.5vw)');
  });
  it('Lesespalte für Text (V220): in em, damit sie mit der Schrift wächst', () => {
    expect(contentVars('auto').note).toBe('70em');
    expect(contentVars('read').note).toBe('56em');
    expect(contentVars('full').note).toBe('none');
    expect(contentVars('auto').table).toBe('1600px');
  });
});
