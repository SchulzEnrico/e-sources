/** A410 (Enrico 20.12. 08:15): eigene Apps zeigen ihr eigenes Symbol, nicht das der Domain */
import { describe, expect, it } from 'vitest';
import { faviconUrl } from './display';

describe('A410 Symbole der eigenen Apps', () => {
  it('ES-zen und E-Sources bekommen ihr eigenes Favicon', () => {
    expect(faviconUrl('https://schulzenrico.github.io/e-sources/es-zen/')).toBe('https://schulzenrico.github.io/e-sources/es-zen/favicon.svg?v=z2');
    expect(faviconUrl('https://schulzenrico.github.io/e-sources/')).toBe('https://schulzenrico.github.io/e-sources/favicon.svg');
    expect(faviconUrl('https://schulzenrico.github.io/')).toBe('https://schulzenrico.github.io/favicon.ico');
    expect(faviconUrl('https://example.org/x')).toBe('https://example.org/favicon.ico');
  });
});
