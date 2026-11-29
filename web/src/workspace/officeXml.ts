/**
 * V189 (F-148 D1): kleiner XML-Leser für Office-Pakete (getrennt von `xmlLite.ts` für MS Project) für die Teile eines DOCX/XLSX – ohne `DOMParser`, damit dieselben Funktionen in
 * den Tests (Node) laufen. Kennt Elemente mit Namensraum-Präfix („w:p“), Attribute, Text, CDATA, Kommentare und die
 * üblichen Entitäten. Keine DTD, keine externen Verweise (nichts wird nachgeladen, W9).
 */

export interface XNode {
  /** Name mit Präfix, z. B. „w:p“ */
  n: string;
  a: Record<string, string>;
  c: (XNode | string)[];
  /** V190 (D2): Lage im Quelltext – `s` = Index von „<“, `e` = Index hinter dem Ende (Endmarke bzw. „/>“) */
  s?: number;
  e?: number;
}

const ENT: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };

export function unescapeXml(s: string): string {
  if (!s.includes('&')) return s;
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const cp = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
    }
    return ENT[e] ?? m;
  });
}

export const escapeXml = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const ATTR = /([^\s=/>]+)\s*=\s*("([^"]*)"|'([^']*)')/g;

/** Liest XML zu einem Baum; gibt den Wurzelknoten zurück (Fehler im XML: so weit wie lesbar). */
export function parseXml(src: string): XNode {
  const root: XNode = { n: '#root', a: {}, c: [] };
  const stack: XNode[] = [root];
  let i = 0;
  const L = src.length;
  while (i < L) {
    const lt = src.indexOf('<', i);
    const top = stack[stack.length - 1];
    if (lt < 0) {
      const t = src.slice(i);
      if (t.trim()) top.c.push(unescapeXml(t));
      break;
    }
    if (lt > i) {
      const t = src.slice(i, lt);
      // reine Leerräume zwischen Elementen fallen weg – in <w:t xml:space="preserve"> bleiben sie
      if (t.trim() || top.a['xml:space'] === 'preserve') top.c.push(unescapeXml(t));
    }
    if (src.startsWith('<!--', lt)) {
      const e = src.indexOf('-->', lt + 4);
      i = e < 0 ? L : e + 3;
    } else if (src.startsWith('<![CDATA[', lt)) {
      const e = src.indexOf(']]>', lt + 9);
      top.c.push(src.slice(lt + 9, e < 0 ? L : e));
      i = e < 0 ? L : e + 3;
    } else if (src[lt + 1] === '?' || src[lt + 1] === '!') {
      const e = src.indexOf('>', lt);
      i = e < 0 ? L : e + 1;
    } else if (src[lt + 1] === '/') {
      const e = src.indexOf('>', lt);
      const name = src.slice(lt + 2, e < 0 ? L : e).trim();
      // bis zum passenden Element zurück (verzeiht fehlende Endmarken)
      for (let k = stack.length - 1; k > 0; k--)
        if (stack[k].n === name) {
          const end = e < 0 ? L : e + 1;
          for (let j = k; j < stack.length; j++) stack[j].e = j === k ? end : lt;
          stack.length = k;
          break;
        }
      i = e < 0 ? L : e + 1;
    } else {
      // Ende des Tags suchen, Anführungszeichen beachten
      let e = lt + 1;
      let q = '';
      for (; e < L; e++) {
        const ch = src[e];
        if (q) {
          if (ch === q) q = '';
        } else if (ch === '"' || ch === "'") q = ch;
        else if (ch === '>') break;
      }
      const body = src.slice(lt + 1, e);
      const self = body.endsWith('/');
      const inner = self ? body.slice(0, -1) : body;
      const sp = inner.search(/\s/);
      const name = sp < 0 ? inner : inner.slice(0, sp);
      const node: XNode = { n: name, a: {}, c: [], s: lt };
      if (sp >= 0) {
        ATTR.lastIndex = 0;
        let m: RegExpExecArray | null;
        const rest = inner.slice(sp);
        while ((m = ATTR.exec(rest))) node.a[m[1]] = unescapeXml(m[3] ?? m[4] ?? '');
      }
      top.c.push(node);
      if (self) node.e = e + 1;
      else stack.push(node);
      i = e + 1;
    }
  }
  for (let k = 1; k < stack.length; k++) stack[k].e ??= L;
  return root;
}

/** Lokaler Name ohne Präfix („w:p“ → „p“). */
export const local = (n: string): string => n.slice(n.indexOf(':') + 1);

export const elems = (x: XNode): XNode[] => x.c.filter((k): k is XNode => typeof k !== 'string');

/** Kinder mit diesem Namen (mit Präfix, z. B. „w:r“). */
export const kids = (x: XNode | undefined, name: string): XNode[] => (x ? elems(x).filter((k) => k.n === name) : []);
export const kid = (x: XNode | undefined, name: string): XNode | undefined => (x ? elems(x).find((k) => k.n === name) : undefined);

/** Erster Nachfahre mit diesem Namen (Tiefensuche). */
export function find(x: XNode | undefined, name: string): XNode | undefined {
  if (!x) return undefined;
  for (const k of elems(x)) {
    if (k.n === name) return k;
    const d = find(k, name);
    if (d) return d;
  }
  return undefined;
}

/** Alle Nachfahren mit diesem Namen, in Dokumentreihenfolge. */
export function findAll(x: XNode | undefined, name: string, out: XNode[] = []): XNode[] {
  if (!x) return out;
  for (const k of elems(x)) {
    if (k.n === name) out.push(k);
    findAll(k, name, out);
  }
  return out;
}

/** Ganzer Text eines Knotens. */
export function textOf(x: XNode | string | undefined): string {
  if (x === undefined) return '';
  if (typeof x === 'string') return x;
  return x.c.map(textOf).join('');
}
