/**
 * A466 (Enrico 22.12. 13:07 „Können wir da auch ein Syntax Highlighting haben?“): Einfärbung für den Untersuchen-Slot –
 * HTML, dazu CSS in `style` und JavaScript in `script`. Liefert nur Text mit einer Sorte je Stück, nie HTML; der Slot
 * zeigt ihn als Text (Lehre 373). Der Text bleibt Zeichen für Zeichen gleich.
 */
export type TokKind = 'tag' | 'attr' | 'str' | 'com' | 'key' | 'num' | 'prop' | 'sel' | 'fn' | 'col' | 'punc';
export type Tok = { k?: TokKind; t: string };

/** Längere Zeilen (verkleinerte Skripte) werden ab hier nicht mehr eingefärbt, sonst wird der Slot träge. */
export const HL_LINE_MAX = 2000;

const STR = `"(?:\\\\[\\s\\S]|[^"\\\\])*"?|'(?:\\\\[\\s\\S]|[^'\\\\])*'?`;
const CSS_VALUE = new RegExp(`(\\/\\*[\\s\\S]*?(?:\\*\\/|$))|(${STR})|(#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\\w-]))|(!\\s*important)|([+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:%|[a-z]+)?)|([a-z-][\\w-]*(?=\\())|([\\w-]+)|([\\s\\S])`, 'giy');
const CSS_PART = new RegExp(`(?:${STR}|\\((?:"[^"]*"|'[^']*'|[^()"'])*\\)|\\/\\*[\\s\\S]*?\\*\\/|[^;{}"'])+`, 'y');
const JS = new RegExp(
  `(\\/\\*[\\s\\S]*?(?:\\*\\/|$)|\\/\\/[^\\n]*)|("(?:\\\\[\\s\\S]|[^"\\\\\\n])*"?|'(?:\\\\[\\s\\S]|[^'\\\\\\n])*'?|\`(?:\\\\[\\s\\S]|[^\`\\\\])*\`?)(\\s*:)?|\\b(\\d[\\w.]*)|([A-Za-z_$][\\w$]*)|([\\s\\S])`,
  'gy',
);
const JS_KEY = new Set(
  'async await break case catch class const continue debugger default delete do else export extends false finally for from function get if import in instanceof let new null of return set static super switch this throw true try typeof undefined var void while with yield'.split(' '),
);

type Push = (k: TokKind | undefined, t: string) => void;

/** Ein CSS-Wert: Zahlen, Farben, Funktionen, Zeichenketten. */
function cssValue(s: string, push: Push): void {
  CSS_VALUE.lastIndex = 0;
  for (let m = CSS_VALUE.exec(s); m; m = CSS_VALUE.exec(s)) push(m[1] ? 'com' : m[2] ? 'str' : m[3] ? 'col' : m[4] ? 'key' : m[5] ? 'num' : m[6] ? 'fn' : undefined, m[0]);
}

function css(s: string, push: Push): void {
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      const w = /\s+/y;
      w.lastIndex = i;
      const t = w.exec(s)![0];
      push(undefined, t);
      i += t.length;
    } else if (s.startsWith('/*', i)) {
      const e = s.indexOf('*/', i + 2);
      const end = e < 0 ? s.length : e + 2;
      push('com', s.slice(i, end));
      i = end;
    } else if (c === '{' || c === '}' || c === ';') {
      push('punc', c);
      i++;
    } else {
      CSS_PART.lastIndex = i;
      const t = CSS_PART.exec(s)?.[0] ?? c;
      i += t.length;
      const at = /^@[\w-]+/.exec(t);
      const decl = /^([\w-]+)(\s*:)/.exec(t);
      if (at) {
        push('key', at[0]);
        cssValue(t.slice(at[0].length), push);
      } else if (s[i] !== '{' && decl) {
        push('prop', decl[1]);
        push('punc', decl[2]);
        cssValue(t.slice(decl[0].length), push);
      } else push('sel', t);
    }
  }
}

function js(s: string, push: Push): void {
  JS.lastIndex = 0;
  for (let m = JS.exec(s); m; m = JS.exec(s)) {
    if (m[1]) push('com', m[1]);
    else if (m[2]) {
      push(m[3] ? 'prop' : 'str', m[2]);
      if (m[3]) push('punc', m[3]);
    } else if (m[4]) push('num', m[4]);
    else if (m[5]) push(JS_KEY.has(m[5]) ? 'key' : s[JS.lastIndex] === '(' ? 'fn' : undefined, m[5]);
    else push(undefined, m[0]);
  }
}

function html(s: string, push: Push): void {
  const TAG = /<(\/?)([a-zA-Z][^\s/>]*)/y;
  const ATTR = /(\s+)|(\/?>)|([^\s=/>][^\s=/>]*)(?:(\s*=\s*)("[^"]*"?|'[^']*'?|[^\s>]+))?|([\s\S])/y;
  let i = 0;
  while (i < s.length) {
    const lt = s.indexOf('<', i);
    if (lt < 0) return push(undefined, s.slice(i));
    if (lt > i) push(undefined, s.slice(i, lt));
    i = lt;
    if (s.startsWith('<!--', i)) {
      const e = s.indexOf('-->', i + 4);
      const end = e < 0 ? s.length : e + 3;
      push('com', s.slice(i, end));
      i = end;
      continue;
    }
    if (/^<!doctype/i.test(s.slice(i, i + 9))) {
      const e = s.indexOf('>', i);
      const end = e < 0 ? s.length : e + 1;
      push('com', s.slice(i, end));
      i = end;
      continue;
    }
    TAG.lastIndex = i;
    const m = TAG.exec(s);
    if (!m) {
      push(undefined, '<');
      i++;
      continue;
    }
    push('tag', m[0]);
    i += m[0].length;
    for (;;) {
      ATTR.lastIndex = i;
      const a = ATTR.exec(s);
      if (!a) return;
      i += a[0].length;
      if (a[2]) {
        push('tag', a[2]);
        break;
      }
      if (a[3]) {
        push('attr', a[3]);
        if (a[4]) {
          push('punc', a[4]);
          push('str', a[5]);
        }
      } else push(undefined, a[0]);
    }
    const name = m[2].toLowerCase();
    if (m[1] || (name !== 'style' && name !== 'script')) continue;
    const e = s.toLowerCase().indexOf(`</${name}`, i);
    const end = e < 0 ? s.length : e;
    (name === 'style' ? css : js)(s.slice(i, end), push);
    i = end;
  }
}

/** Text in Zeilen mit eingefärbten Stücken. Geht etwas schief, kommt der Text ohne Farben. */
export function highlight(text: string, lang: 'html' | 'css-value' = 'html'): Tok[][] {
  let lines: Tok[][] = [[]];
  let len = 0;
  const push: Push = (k, t) => {
    const parts = t.split('\n');
    parts.forEach((p, n) => {
      if (n) {
        lines.push([]);
        len = 0;
      }
      if (!p) return;
      const line = lines[lines.length - 1];
      const kind = len > HL_LINE_MAX ? undefined : k;
      len += p.length;
      const last = line[line.length - 1];
      if (last && last.k === kind && kind !== 'col') last.t += p;
      else line.push(kind ? { k: kind, t: p } : { t: p });
    });
  };
  const s = text.replace(/\r\n/g, '\n');
  try {
    (lang === 'html' ? html : cssValue)(s, push);
  } catch {
    lines = s.split('\n').map((t) => (t ? [{ t }] : []));
  }
  return lines;
}

/** `div#kopf.a.b` in Tag, Kennung und Klassen. */
export function labelToks(label: string): Tok[] {
  const m = /^([^#.]*)(#[^.]*)?([\s\S]*)$/.exec(label);
  if (!m) return [{ t: label }];
  return [{ k: 'tag', t: m[1] } as Tok, { k: 'attr', t: m[2] ?? '' } as Tok, { k: 'num', t: m[3] } as Tok].filter((x) => x.t);
}
