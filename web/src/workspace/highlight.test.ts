import { describe, expect, it } from 'vitest';
import { HL_LINE_MAX, highlight, labelToks } from './highlight';

const SRC = `<!DOCTYPE html>
<html lang="en" class='a b'><head><style>.e1 .x > * {position: relative !important; color:#F97316}
@media (min-width: 10px) { a:hover { background: url(data:x;y) } }
/* } */</style>
<!-- <b> --><script src=/a.js async></script><script>const a = "</b>"; // x
if (f(1.5)) { g('it\\'s') }</script></head><body>5 < 6 <br/>Text &amp; mehr</body></html>`;
const flat = (s: string) => highlight(s).flat();
const has = (s: string, k: string, t: string) => flat(s).some((x) => x.k === k && x.t.trim() === t);

describe('A466 Einfärbung im Quelltext', () => {
  it('ändert kein Zeichen und keine Zeile', () => {
    for (const s of [SRC, '', '<', '<a', '<a b="', '<style>{{', '<script>"', "<!-- offen", '<style>a{b:"', 'nur Text']) expect(highlight(s).map((l) => l.map((x) => x.t).join('')).join('\n')).toBe(s);
  });
  it('erkennt Tags, Attribute, CSS und JavaScript', () => {
    expect(has(SRC, 'attr', 'lang')).toBe(true);
    expect(has(SRC, 'str', '"en"')).toBe(true);
    expect(has(SRC, 'sel', '.e1 .x > *')).toBe(true);
    expect(has(SRC, 'sel', 'a:hover')).toBe(true);
    expect(has(SRC, 'prop', 'color')).toBe(true);
    expect(has(SRC, 'col', '#F97316')).toBe(true);
    expect(has(SRC, 'key', '@media')).toBe(true);
    expect(has(SRC, 'com', '<!-- <b> -->')).toBe(true);
    expect(has(SRC, 'key', 'const')).toBe(true);
    expect(has(SRC, 'fn', 'f')).toBe(true);
    expect(has(SRC, 'num', '1.5')).toBe(true);
  });
  it('bleibt bei sehr langen Zeilen und großen Seiten schnell', () => {
    const long = highlight(`<script>${'a(1);'.repeat(100000)}</script>`)[0];
    expect(long.length).toBeLessThan(HL_LINE_MAX * 2);
    const t = Date.now();
    highlight(`<div class="a"><p style="color:red">Text</p></div>\n`.repeat(20000));
    highlight(`<style>${'.a{color:#fff;margin:0 1px}\n'.repeat(20000)}</style>`);
    highlight('<script></script>\n'.repeat(5000));
    expect(Date.now() - t).toBeLessThan(5000);
  });
  it('Name eines Elements in Tag, Kennung und Klassen', () => {
    expect(labelToks('div#kopf.a.b')).toEqual([{ k: 'tag', t: 'div' }, { k: 'attr', t: '#kopf' }, { k: 'num', t: '.a.b' }]);
    expect(labelToks('meta')).toEqual([{ k: 'tag', t: 'meta' }]);
  });
});
