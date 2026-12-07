/**
 * V312 (F-274, Doc V311 „Notiz zur Seite: Stelle, Bedeutung und Notizbuch“, entschieden 06.12. nach den Vorschlägen):
 * (1) Markierung per Cmd/Strg+C wird beim „+ Notiz“ Zitat in der Notiz und Stelle an der Quelle (Option B);
 * (2) ein kopierter „Link zu Markierung“ (#:~:text=) wird Quelle + Stelle (Option C);
 * (3) neue Notizen zur Seite landen im Notizblock „Recherche“ je Projekt (Option 3).
 * Allgemeine Regel: Die erste Zeile der Notiz sagt, was es ist – deshalb steht das Zitat darunter und der Fokus oben.
 */
import type { NoteView, SourceSpot, Workspace } from './types';
import { RESEARCH_TEXT } from './terms';
import { createView, placeNote, viewsOf } from './notes';
import { textFragment } from './noteSources';

/** Längster Text, der noch als Markierung gilt. */
export const QUOTE_MAX = 4000;
/** Bis zu so vielen Wörtern ist die Stelle das ganze Zitat; darüber Anfang … Ende. */
const SPOT_WORDS = 10;
const EDGE_WORDS = 5;

const keyOf = (project?: string) => project ?? '';

/** Notizblock „Recherche“ für das Projekt (ohne Projekt: der ohne Projekt). */
export function researchView(ws: Workspace, project?: string): NoteView | undefined {
  return viewsOf(ws).find((v) => v.kind === 'block' && !!v.research && keyOf(v.research.project) === keyOf(project));
}

/** Name „Recherche · E-Sources“ bzw. „Recherche“; eindeutig unter den Sheets. */
export function researchName(ws: Workspace, project?: string): string {
  const pn = project ? (ws.projects ?? []).find((p) => p.id === project)?.name : undefined;
  const base = pn ? `${RESEARCH_TEXT.base} · ${pn}` : RESEARCH_TEXT.base;
  const taken = new Set(viewsOf(ws).map((v) => v.name.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  let i = 2;
  while (taken.has(`${base} ${i}`.toLowerCase())) i++;
  return `${base} ${i}`;
}

/** Notiz oben in den Recherche-Notizblock legen (entsteht beim ersten Mal). Ist er voll, bleibt alles wie es ist. */
export function intoResearch(ws: Workspace, noteId: string, project: string | undefined, viewId: string): Workspace {
  const pj = project && (ws.projects ?? []).some((p) => p.id === project) ? project : undefined;
  let next = ws;
  let v = researchView(next, pj);
  if (!v) {
    const made = createView(next, 'block', researchName(next, pj), { id: viewId });
    next = { ...made.ws, noteViews: viewsOf(made.ws).map((x) => (x.id === made.id ? { ...x, research: pj ? { project: pj } : {} } : x)) };
    v = researchView(next, pj)!;
  }
  const r = placeNote(next, noteId, { view: v.id, index: 0 });
  return r.ok ? r.ws : ws;
}

/** Stelle aus einem Zitat: kurz = ganzer Text, lang = erste und letzte Wörter. */
export function spotFromQuote(quote: string): SourceSpot | undefined {
  const words = quote.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return undefined;
  if (words.length <= SPOT_WORDS) return { section: words.join(' '), quote: true };
  return { section: words.slice(0, EDGE_WORDS).join(' '), to: words.slice(-EDGE_WORDS).join(' '), quote: true };
}

/** Zitat als Notiztext: leere erste Zeile (dort steht gleich, was es ist), darunter das Zitat. */
export function quoteNoteText(quote: string): string {
  const lines = quote
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l, i, all) => l || (i > 0 && all[i - 1]));
  return `\n${lines.map((l) => `> ${l}`.trimEnd()).join('\n')}`;
}

export type ClipUse =
  | { kind: 'none' }
  | { kind: 'quote'; quote: string; at?: SourceSpot }
  | { kind: 'link'; url: string; quote: string; at: SourceSpot };

/**
 * Was „+ Notiz“ mit der Zwischenablage macht: „Link zu Markierung“ → Quelle + Stelle; Text → Zitat + Stelle;
 * leer, nur eine Adresse ohne Markierung, zu lang oder schon einmal übernommen → nichts.
 */
export function clipUse(clip: string | undefined, last?: string): ClipUse {
  const t = (clip ?? '').trim();
  if (!t || t.length > QUOTE_MAX || t === (last ?? '').trim()) return { kind: 'none' };
  if (/^https?:\/\/\S+$/i.test(t)) {
    const hash = t.includes('#') ? t.slice(t.indexOf('#') + 1) : '';
    const at = textFragment(hash);
    if (!at?.section) return { kind: 'none' };
    const quote = at.to ? `${at.section} … ${at.to}` : at.section;
    return { kind: 'link', url: t, quote, at };
  }
  return { kind: 'quote', quote: t, at: spotFromQuote(t) };
}

// ---------------------------------------------------------------- dieselbe Zwischenablage nur einmal

const G = globalThis as { __esLastClip?: string };
export const lastClip = (): string | undefined => G.__esLastClip;
export const rememberClip = (t: string) => void (G.__esLastClip = t.trim());
