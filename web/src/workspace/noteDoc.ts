/**
 * F-206 Eingabe (Entscheidung Enrico, V62): Anwender schreiben direkt in der formatierten Notiz,
 * gespeichert wird weiter Markdown. Dieses Modul ist die reine Umwandlung dazwischen:
 * je Markdown-Zeile ein Block (Codeblock = mehrere Zeilen), Inline-Teile als Bausteine.
 * Keine DOM-Zugriffe – der Editor (NoteEditor.tsx) baut daraus seine Elemente selbst, nie per innerHTML.
 */

export type BlockKind = 'p' | 'h' | 'li' | 'ol' | 'task' | 'quote' | 'code' | 'img';

export interface Block {
  k: BlockKind;
  /** Inline-Markdown (bei `code` reiner Text, mehrzeilig). */
  text: string;
  /** Aufgabe erledigt. */
  done?: boolean;
  /** Überschrift 1–6 (V74, Wunsch Enrico; vorher 1–3). */
  level?: HLevel;
  /** V79 (F-215 B1): Bild im Text – Schlüssel im Gerätespeicher (imageStore); `text` = Beschreibung (alt). */
  ref?: string;
  /** V332 (Wunsch Enrico „Unterlisten 1.1 usw.“): Ebene eines Listenpunkts/einer Aufgabe (0 = oben, höchstens IND_MAX).
   *  Gespeichert als 4 Leerzeichen je Ebene vor dem Zeichen. */
  ind?: number;
}
export type HLevel = 1 | 2 | 3 | 4 | 5 | 6;

const LIST = /^\s*[-*+]\s+/;
const NUM = /^\s*\d+[.)]\s+/;
const TASK = /^\s*[-*+]\s+\[([ xX])\]\s?/;

/**
 * V79 (F-215, Entscheidung B1 „Bild im Text“): ein Bild steht als eigene Zeile im Markdown,
 * `![Beschreibung](es-img:<Schlüssel>)`. Das Bild selbst liegt nur auf dem Gerät (imageStore), wie der Ton.
 */
export const IMG_SCHEME = 'es-img:';
const IMG = /^!\[((?:[^\]\\]|\\.)*)\]\(es-img:([A-Za-z0-9_-]+)\)\s*$/;
/** Markdown einer Bild-Zeile */
export const imgLine = (ref: string, alt = '') => `![${alt.replace(/[\\\]]/g, (c) => `\\${c}`).replace(/\n/g, ' ')}](${IMG_SCHEME}${ref})`;
/** Alle Bild-Schlüssel eines Markdown-Texts (Reihenfolge wie im Text) */
export function imgRefs(md: string): string[] {
  const out: string[] = [];
  for (const l of md.split('\n')) {
    const m = IMG.exec(l);
    if (m) out.push(m[2]);
  }
  return out;
}

/** V332: tiefste Ebene einer Liste (0–5 = sechs Ebenen, wie Überschriften H1–H6). */
export const IND_MAX = 5;
/** V332: Listen-Arten, die Ebenen haben. */
export const isListy = (k: BlockKind) => k === 'li' || k === 'ol' || k === 'task';
/** V332: Ebene aus der Einrückung vorn (Tab = 4 Leerzeichen; 2 oder 4 Leerzeichen je Ebene werden verstanden). */
function indOf(line: string): number | undefined {
  const w = (/^[ \t]*/.exec(line)?.[0] ?? '').replace(/\t/g, '    ').length;
  const n = Math.min(IND_MAX, Math.ceil(w / 4));
  return n || undefined;
}
const withInd = (b: Block, line: string): Block => {
  const n = indOf(line);
  return n ? { ...b, ind: n } : b;
};

/** Eine Markdown-Zeile → Block (ohne Codeblock). */
export function parseLine(line: string): Block {
  let m: RegExpExecArray | null;
  if ((m = IMG.exec(line))) return { k: 'img', text: m[1].replace(/\\(.)/g, '$1'), ref: m[2] };
  if ((m = TASK.exec(line))) return withInd({ k: 'task', text: line.slice(m[0].length), done: m[1] !== ' ' }, line);
  if ((m = /^(#{1,6})\s+/.exec(line))) return { k: 'h', text: line.slice(m[0].length), level: Math.min(6, m[1].length) as HLevel };
  if ((m = LIST.exec(line))) return withInd({ k: 'li', text: line.slice(m[0].length) }, line);
  if ((m = NUM.exec(line))) return withInd({ k: 'ol', text: line.slice(m[0].length) }, line);
  if ((m = /^>\s?/.exec(line))) return { k: 'quote', text: line.slice(m[0].length) };
  // „\“ vorn schützt Text, der sonst wie ein Zeichen oben aussähe
  return { k: 'p', text: /^\\[-*+#>\d!]/.test(line) ? line.slice(1) : line };
}

/** Markdown → Blöcke. Leere Zeilen werden leere Absätze (nichts geht verloren). */
export function parseDoc(md: string): Block[] {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const out: Block[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (/^```/.test(lines[i])) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) body.push(lines[i++]);
      out.push({ k: 'code', text: body.join('\n') });
      continue;
    }
    out.push(parseLine(lines[i]));
  }
  return out.length ? out : [{ k: 'p', text: '' }];
}

/** Absatz-Text, der als Zeichen gelesen würde, bekommt ein „\“ davor. */
const guard = (t: string) => (/^(\s*([-*+]\s|\d+[.)]\s|#{1,6}\s|>)|```)/.test(t) || IMG.test(t) ? `\\${t}` : t);

/**
 * V332: Nummern der Listenpunkte. `n` = Zahl in ihrer Ebene (fürs Markdown), `label` = Gliederung wie „1.2.3“
 * (steht eine nummerierte Ebene unter einer nummerierten, setzt sie deren Nummer fort; unter einem Punkt • zählt sie neu).
 * Jede andere Zeile beendet alle Zählungen.
 */
export function listNums(blocks: Block[]): ({ n: number; label: string } | undefined)[] {
  const cnt: number[] = [];
  const lab: (string | undefined)[] = [];
  return blocks.map((b) => {
    if (!isListy(b.k)) {
      cnt.length = 0;
      lab.length = 0;
      return undefined;
    }
    const L = Math.min(IND_MAX, b.ind ?? 0);
    if (cnt.length > L + 1) cnt.length = L + 1;
    if (lab.length > L + 1) lab.length = L + 1;
    if (b.k !== 'ol') {
      cnt[L] = 0;
      lab[L] = undefined;
      return undefined;
    }
    const n = (cnt[L] ?? 0) + 1;
    cnt[L] = n;
    const up = L > 0 ? lab[L - 1] : undefined;
    const label = up ? `${up}.${n}` : String(n);
    lab[L] = label;
    return { n, label };
  });
}

/** Blöcke → Markdown. Nummerierte Listen werden je Lauf und Ebene neu gezählt. */
export function serializeDoc(blocks: Block[]): string {
  const nums = listNums(blocks);
  const lines = blocks.map((b, i) => {
    const pad = isListy(b.k) && b.ind ? '    '.repeat(Math.min(IND_MAX, b.ind)) : '';
    switch (b.k) {
      case 'h':
        return `${'#'.repeat(b.level ?? 1)} ${b.text}`;
      case 'li':
        return `${pad}- ${b.text}`;
      case 'ol':
        return `${pad}${nums[i]?.n ?? 1}. ${b.text}`;
      case 'task':
        return `${pad}- [${b.done ? 'x' : ' '}] ${b.text}`;
      case 'quote':
        return `> ${b.text}`;
      case 'code':
        return `\`\`\`\n${b.text}\n\`\`\``;
      case 'img':
        return b.ref ? imgLine(b.ref, b.text) : '';
      default:
        return guard(b.text);
    }
  });
  // nur leere Absätze am Ende nicht mitschreiben
  while (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
  return lines.length === 1 && lines[0] === '' ? '' : lines.join('\n');
}

/**
 * Tipp-Kürzel am Anfang eines Absatzes: „- “, „* “, „1. “, „[] “, „[ ] “, „- [ ] “, „# “, „> “.
 * Gibt den neuen Block zurück (Text ohne Kürzel) oder null.
 */
export function shortcut(text: string): Block | null {
  let m: RegExpExecArray | null;
  if ((m = /^(?:[-*+]\s)?\[(\s?|x)\]\s/.exec(text))) return { k: 'task', text: text.slice(m[0].length), done: m[1] === 'x' };
  if ((m = /^(#{1,6})\s/.exec(text))) return { k: 'h', text: text.slice(m[0].length), level: m[1].length as HLevel };
  if ((m = /^[-*+]\s/.exec(text))) return { k: 'li', text: text.slice(m[0].length) };
  if ((m = /^1[.)]\s/.exec(text))) return { k: 'ol', text: text.slice(m[0].length) };
  if ((m = /^>\s/.exec(text))) return { k: 'quote', text: text.slice(m[0].length) };
  return null;
}

// ---------- Inline ----------

export type Span =
  | { t: 'text'; text: string }
  | { t: 'b' | 'i'; kids: Span[] }
  | { t: 'code'; text: string }
  | { t: 'link'; text: string; href: string }
  /** V283 (F-268): Verweis auf eine Notiz bzw. ein Dokument (`d:<id>`) – gespeichert als `[[Titel|Kennung]]`. */
  | { t: 'ref'; text: string; id: string };

/** V283 (F-268, Doc V282 Option B): Verweis im Text `[[Titel|Kennung]]` – Titel zum Lesen, Kennung bleibt beim Umbenennen. */
export const REF_RE = /\[\[([^[\]|\n]+)\|([^[\]|\n\s]+)\]\]/g;
/** Titel für den Verweis: ohne Zeichen, die den Verweis brechen würden. */
export const refTitle = (t: string): string => t.replace(/[[\]|\n\\]+/g, ' ').replace(/\s+/g, ' ').trim() || '…';
export const refMd = (title: string, id: string): string => `[[${refTitle(title)}|${id}]]`;
/** Verweise → nur ihr Titel (Rohtext lesbar, z. B. für Titel aus der ersten Zeile, Ausschnitte, Export). */
export const refsPlain = (md: string, title?: (id: string) => string | undefined): string => md.replace(REF_RE, (_m, t: string, id: string) => title?.(id) ?? t);
/** Kennungen aller Verweise im Text (in Reihenfolge, ohne doppelte). */
export function refIds(md: string): string[] {
  const out: string[] = [];
  for (const m of md.matchAll(REF_RE)) if (!out.includes(m[2])) out.push(m[2]);
  return out;
}

/** Nur sichere Adressen werden zu Links. */
export const safeHref = (u: string): string | undefined => (/^(https?:|mailto:)/i.test(u) ? u : undefined);

const unesc = (s: string) => s.replace(/\\([\\*_`[\]])/g, '$1');

/** Inline-Markdown → Bausteine (fett, kursiv, Code, Links, „\“-Schutz). */
export function parseInline(text: string): Span[] {
  const out: Span[] = [];
  const re = /(\\[\\*_`[\]])|(`[^`]+`)|(\*\*(?:\\.|[^\\])+?\*\*)|(\*(?:\\.|[^*\s\\])(?:\\.|[^*\\])*\*)|(\[[^\]]+\]\([^)\s]+\))|(https?:\/\/[^\s<]+[^\s<.,;:!?)])|(\[\[[^[\]|\n]+\|[^[\]|\n\s]+\]\])/g;
  let last = 0;
  let buf = '';
  let m: RegExpExecArray | null;
  const flush = () => {
    if (buf) out.push({ t: 'text', text: buf });
    buf = '';
  };
  while ((m = re.exec(text))) {
    buf += text.slice(last, m.index);
    const s = m[0];
    last = m.index + s.length;
    if (m[1]) {
      buf += s[1];
      continue;
    }
    flush();
    if (m[2]) out.push({ t: 'code', text: s.slice(1, -1) });
    else if (m[3]) out.push({ t: 'b', kids: parseInline(s.slice(2, -2)) });
    else if (m[4]) out.push({ t: 'i', kids: parseInline(s.slice(1, -1)) });
    else if (m[5]) {
      const [, label, href] = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(s)!;
      const h = safeHref(href);
      out.push(h ? { t: 'link', text: unesc(label), href: h } : { t: 'text', text: s });
    } else if (m[7]) {
      const [, text, id] = /^\[\[(.+)\|(.+)\]\]$/.exec(s)!;
      out.push({ t: 'ref', text, id });
    } else out.push({ t: 'link', text: s, href: s });
  }
  buf += text.slice(last);
  flush();
  return out;
}

/** Sichtbarer Text der Bausteine (für Titel und Schreibmarke). */
export function plainOf(spans: Span[]): string {
  return spans.map((s) => ('kids' in s ? plainOf(s.kids) : s.text)).join('');
}

/** Getippter Text → Inline-Markdown (Zeichen geschützt, damit nichts ungewollt fett wird). */
export const escInline = (t: string): string => t.replace(/[\\*`[\]]/g, (c) => `\\${c}`);

/** Bausteine → Inline-Markdown (Gegenstück zu parseInline). */
export function inlineMd(spans: Span[]): string {
  return spans
    .map((s) => {
      switch (s.t) {
        case 'text':
          return escInline(s.text);
        case 'code':
          return s.text ? `\`${s.text.replace(/`/g, '')}\`` : '';
        case 'link':
          return s.text === s.href ? s.href : `[${escInline(s.text)}](${s.href})`;
        case 'ref':
          return refMd(s.text, s.id);
        default: {
          const inner = inlineMd(s.kids);
          if (!inner.trim()) return inner;
          const mark = s.t === 'b' ? '**' : '*';
          // Leerzeichen außen lassen, sonst gilt das Zeichen nicht
          const lead = inner.match(/^\s*/)![0];
          const tail = inner.match(/\s*$/)![0];
          return `${lead}${mark}${inner.trim()}${mark}${tail}`;
        }
      }
    })
    .join('');
}

/** Aufeinanderfolgende gleiche Bausteine zusammenlegen (nach dem Lesen aus dem Editor). */
export function mergeSpans(spans: Span[]): Span[] {
  const out: Span[] = [];
  for (const s of spans) {
    const prev = out[out.length - 1];
    if (prev && prev.t === 'text' && s.t === 'text') out[out.length - 1] = { t: 'text', text: prev.text + s.text };
    else if (prev && (prev.t === 'b' || prev.t === 'i') && prev.t === s.t) out[out.length - 1] = { t: prev.t, kids: mergeSpans([...prev.kids, ...(s as { kids: Span[] }).kids]) };
    else if ('text' in s && (s.t === 'text' || s.t === 'code') && !s.text) continue;
    else out.push(s);
  }
  return out;
}

/** Alle Aufgaben-Zeilen: erledigt/gesamt (für Karten und Fortschritt). */
export function taskCount(md: string): { done: number; all: number } {
  const t = parseDoc(md).filter((b) => b.k === 'task');
  return { done: t.filter((b) => b.done).length, all: t.length };
}

/**
 * V332 (Wunsch Enrico „Unterlisten“): Listenpunkte `from`–`to` eine Ebene tiefer (`dir` 1) oder höher (-1) – ihre
 * Unterpunkte wandern mit. Tiefer geht nur bis eine Ebene unter den Punkt davor (der erste Punkt einer Liste bleibt oben).
 * Gibt neue Blöcke zurück oder null, wenn sich nichts ändert.
 */
export function shiftList(blocks: Block[], from: number, to: number, dir: 1 | -1): Block[] | null {
  if (!blocks.slice(from, to + 1).some((b) => isListy(b.k))) return null;
  const out = blocks.map((b) => ({ ...b }));
  // Unterpunkte des letzten gewählten Punkts gehören dazu
  let end = to;
  const lastInd = out[to] && isListy(out[to].k) ? out[to].ind ?? 0 : -1;
  if (lastInd >= 0) while (end + 1 < out.length && isListy(out[end + 1].k) && (out[end + 1].ind ?? 0) > lastInd) end++;
  const first = out.findIndex((b, i) => i >= from && i <= to && isListy(b.k));
  const prev = out[first - 1];
  const base = out[first].ind ?? 0;
  if (dir === 1) {
    const cap = prev && isListy(prev.k) ? (prev.ind ?? 0) + 1 : 0;
    if (base + 1 > cap || base >= IND_MAX) return null;
  } else if (base === 0) return null;
  for (let i = first; i <= end; i++) {
    const b = out[i];
    if (!isListy(b.k)) continue;
    const n = Math.max(0, Math.min(IND_MAX, (b.ind ?? 0) + dir));
    if (n) b.ind = n;
    else delete b.ind;
  }
  return out;
}
