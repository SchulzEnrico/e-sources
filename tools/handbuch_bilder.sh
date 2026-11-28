#!/usr/bin/env bash
# V175 (F-157 B7): Schema-Bilder aus components/TermPic.tsx als SVG fürs Handbuch (docs/Handbuch/bilder/).
# Gleiche Zeichnung wie in der App; Farben fest im hellen Design (eine Datei hat keine Design-Variablen).
# Aufruf: bash tools/handbuch_bilder.sh   (aus dem Ordner e-sources)
set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd)
OUT=${TMPDIR:-/tmp}/esrc_pics
rm -rf "$OUT"; mkdir -p "$OUT"
cd "$ROOT/web"
npx tsc --outDir "$OUT" --module commonjs --target es2020 --jsx react-jsx --esModuleInterop --skipLibCheck --moduleResolution node \
  src/components/TermPic.tsx >/dev/null 2>&1 || true
test -f "$OUT/components/TermPic.js" || { echo "Übersetzen fehlgeschlagen"; exit 1; }
mkdir -p "$ROOT/docs/Handbuch/bilder"
cat > "$OUT/render.js" <<'EOJ'
const path = require('path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const out = process.argv[2], dest = process.argv[3];
const { TermPic } = require(path.join(out, 'components/TermPic.js'));
const P = require(path.join(out, 'workspace/termPics.js'));
const fs = require('fs');
// Farben direkt am Element (presentation attributes) – jede Anzeige (Markdown, PDF, Bildbetrachter) zeigt sie gleich.
const BASE = { fill: 'none', stroke: '#8a8f98', 'stroke-width': '1.25' };
const RULES = {
  tpic__slot: { 'stroke-dasharray': '4 3', stroke: '#a9adb4' },
  tpic__solid: { fill: '#eef0f3' },
  tpic__fill: { fill: '#f6f7f9', stroke: '#c9ccd1' },
  tpic__line: { stroke: '#b3b7bd', 'stroke-width': '2', 'stroke-linecap': 'round' },
  tpic__arrow: { stroke: '#7d828a', 'stroke-width': '1.5' },
  tpic__arrowhead: { fill: '#7d828a', stroke: 'none' },
  'is-hi': { stroke: '#2f6fde', 'stroke-width': '2.5', 'stroke-dasharray': 'none', fill: '#dce7fa' },
};
function paint(svg) {
  const stack = [];
  return svg.replace(/<(\/?)(g|rect|path|line|circle|text)\b([^>]*?)(\/?)>/g, (m, close, tag, attrs, self) => {
    if (tag === 'g') {
      if (close) { stack.pop(); return m; }
      const c = (attrs.match(/class="([^"]*)"/) || [])[1] || '';
      if (!self) stack.push(c);
      return m;
    }
    if (close) return m;
    const cls = ((attrs.match(/class="([^"]*)"/) || [])[1] || '').split(/\s+/).filter(Boolean);
    const g = stack.join(' ');
    let a = {};
    if (g.includes('tpic__num')) {
      const hi = g.includes('is-hi');
      a = tag === 'circle' ? { fill: hi ? '#2f6fde' : '#ffffff', stroke: hi ? '#2f6fde' : '#7d828a', 'stroke-width': '1.25' }
        : { fill: hi ? '#ffffff' : '#1d2128', 'font-size': '10', 'font-weight': '700', 'font-family': 'Helvetica, Arial, sans-serif' };
    } else {
      a = { ...BASE };
      for (const k of cls) Object.assign(a, RULES[k] || {});
    }
    const extra = Object.entries(a).map(([k, v]) => ` ${k}="${v}"`).join('');
    return `<${tag}${attrs}${extra}${self}>`;
  });
}
const style = '';
const files = [];
for (const kind of P.PIC_ORDER) {
  const hi = P.PIC_PARTS[kind][kind === 'chain' ? 2 : 0];
  const pic = { kind, hi };
  const html = renderToStaticMarkup(React.createElement(TermPic, { pic, term: P.partName(hi) }));
  let svg = html.match(/<svg[\s\S]*<\/svg>/)[0].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  svg = paint(svg);
  const n = P.picNumber(kind);
  const name = `abb-${n}-${kind}.svg`;
  fs.writeFileSync(path.join(dest, name), svg + '\n');
  files.push(`${name} | ${P.PIC_TEXT.fig(n, P.PIC_TEXT.titles[kind])} | ${P.picLegend(pic).map((l) => l.n + ' ' + l.name).join(' · ')}`);
}
console.log(files.join('\n'));
EOJ
NODE_PATH="$ROOT/web/node_modules" node "$OUT/render.js" "$OUT" "$ROOT/docs/Handbuch/bilder"
