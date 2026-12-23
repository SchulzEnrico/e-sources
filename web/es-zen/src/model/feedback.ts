/**
 * A353 (Enrico 17:12 „Mach es wie das bei E-Sources“): Feedback zu ES-zen – Arten und Pflichtfelder wie F-221/V293.
 * Eigener Speicher, getrennt von den Einträgen; kommt nicht in die Profil-Datei. Reine Logik, Tests in feedback.test.ts.
 */
import { browserOf } from '../../../src/workspace/feedback';
import { APP_VERSION } from '../../../src/workspace/version';

/** A485: dieselbe Nummer wie E-Sources. Von Hand gepflegt blieb sie zweimal stehen (A363, A368), Meldungen nannten die falsche Version. */
export const ZEN_VERSION = APP_VERSION;
export type FbKind = 'bug' | 'wish' | 'question' | 'praise';
export type FbField = 'what' | 'expected' | 'goals' | 'severity';
export const KINDS: { id: FbKind; name: string; title: string }[] = [
  { id: 'wish', name: 'Wunsch', title: 'z. B. Mehr Sportarten' }, { id: 'bug', name: 'Fehler', title: 'z. B. Rad springt zurück' },
  { id: 'question', name: 'Frage', title: 'z. B. Was heißt Anteil?' }, { id: 'praise', name: 'Lob', title: 'z. B. Foto geht schnell' },
];
export const MUST: Record<FbKind, FbField[]> = { bug: ['what', 'severity'], wish: ['what', 'goals'], question: ['what'], praise: [] };
export const LABEL: Record<FbKind, Partial<Record<FbField, string>>> = {
  bug: { what: 'Was ist passiert?', expected: 'Was hättest du erwartet? (wenn du magst)', severity: 'Wie stark stört es?' },
  wish: { what: 'Was fehlt dir?', goals: 'Was soll die Lösung leisten?' }, question: { what: 'Was ist unklar?' }, praise: { what: 'Was gefällt dir? (wenn du magst)' },
};
export const SEVERITY = ['stört kaum', 'behindert', 'blockiert'];
export interface FbForm { kind: FbKind; title: string; what: string; expected: string; goals: string; severity: string; spot: string; pics: string[]; useSteps: boolean }
export interface Feedback extends Omit<FbForm, 'useSteps'> { id: string; at: string; place: string; env: string; steps: string; sent?: string; changed?: string; /** Profil, aus dem gemeldet wurde */ pid?: string; /** Fassung, die im verbundenen Ordner liegt (post.ts) */ arrived?: string }
/** Fassung einer Meldung */
export const stampOf = (f: Feedback): string => f.changed ?? f.at;
export const EMPTY_FORM: FbForm = { kind: 'wish', title: '', what: '', expected: '', goals: '', severity: '', spot: '', pics: [], useSteps: true };
export const PICS_MAX = 4;

export const missing = (f: FbForm): ('title' | FbField)[] => [...(f.title.trim() ? [] : ['title' as const]), ...MUST[f.kind].filter((k) => !f[k].trim())];
/** Nur die Felder der gewählten Art – was beim Umschalten in anderen Feldern stand, geht nicht mit */
export function makeFeedback(f: FbForm, o: { id: string; at: string; place: string; env: string; steps: string }): Feedback {
  const on = (k: FbField) => (k === 'what' || LABEL[f.kind][k] ? f[k].trim() : '');
  return { ...o, kind: f.kind, title: f.title.trim(), what: on('what'), expected: on('expected'), goals: on('goals'), severity: on('severity'), spot: f.spot, pics: f.pics.slice(0, PICS_MAX), steps: f.kind === 'bug' && f.useSteps ? o.steps : '' };
}
export const envText = (o: { ua: string; w: number; h: number; theme: string; app: boolean; host: string }): string =>
  [`ES-zen ${ZEN_VERSION}`, /iPhone/.test(o.ua) ? 'iPhone' : /iPad/.test(o.ua) || (/Macintosh/.test(o.ua) && /Mobile/.test(o.ua)) ? 'iPad' : /Android/.test(o.ua) ? 'Android' : /Mac/.test(o.ua) ? 'Mac' : /Windows/.test(o.ua) ? 'Windows' : '', browserOf(o.ua) ?? '', `${o.w} × ${o.h}`, o.theme === 'light' ? 'hell' : 'dunkel', o.app ? 'als App' : '', /^(localhost|127\.|192\.168\.)/.test(o.host) ? 'lokal' : 'online'].filter(Boolean).join(' · ');

const when = (iso: string) => new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const head = (f: Feedback) => `${KINDS.find((k) => k.id === f.kind)!.name}: ${f.title}`;
/** `pics` = Dateinamen der Bilder, wenn sie daneben liegen */
const body = (f: Feedback, pics?: string[]): string => [
    `- Gemeldet: ${when(f.at)}${f.changed ? `, geändert ${when(f.changed)}` : ''}`, `- Ort: ${f.place}${f.spot ? ` · Stelle „${f.spot}“` : ''}`, `- Gerät: ${f.env}`,
    ...(['what', 'expected', 'goals', 'severity'] as const).filter((k) => f[k]).map((k) => (f[k].includes('\n') ? `\n**${(LABEL[f.kind][k] ?? '').replace(/ \(.*/, '')}**\n\n${f[k]}` : `- ${(LABEL[f.kind][k] ?? '').replace(/ \(.*/, '')} ${f[k]}`)),
    ...(f.steps ? [`\n**Letzte Schritte**\n\n${f.steps}`] : []), ...(f.pics.length ? [pics ? `\n**Bilder**\n\n${pics.map((p) => `- ${p}`).join('\n')}\n` : `- Bilder: ${f.pics.length}`] : []), `- Kennung: ${f.id}`,
  ].join('\n');
export const markdown = (list: Feedback[]): string => `# Feedback zu ES-zen (${list.length})\n\n${list.map((f, i) => `## ${i + 1}. ${head(f)}\n${body(f)}`).join('\n\n')}\n`;
/** Eine Meldung als eigene Datei */
export const oneText = (f: Feedback, pics: string[]): string => `# ${head(f)}\n\n${body(f, pics)}\n`;
const isFb = (x: unknown): x is Feedback => { const f = x as Feedback | null; return !!f && typeof f === 'object' && typeof f.id === 'string' && typeof f.title === 'string' && KINDS.some((k) => k.id === f.kind); };
export const cleanList = (x: unknown): Feedback[] => (Array.isArray(x) ? x.filter(isFb).map((f) => ({ ...f, what: f.what ?? '', expected: f.expected ?? '', goals: f.goals ?? '', severity: f.severity ?? '', spot: f.spot ?? '', steps: f.steps ?? '', place: f.place ?? '', env: f.env ?? '', at: f.at ?? new Date(0).toISOString(), pics: Array.isArray(f.pics) ? f.pics.filter((p) => typeof p === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(p)) : [] })) : []);
/** Briefkasten-Datei: Meldungen anderer Browser bleiben stehen, die eigenen gelten in ihrer neuen Fassung */
export function boxFile(old: unknown, mine: Feedback[], gone: string[], now: string): { app: 'es-zen'; stand: string; meldungen: Feedback[] } {
  const ids = new Set([...mine.map((f) => f.id), ...gone]);
  const others = cleanList((old as { meldungen?: unknown } | null)?.meldungen).filter((f) => !ids.has(f.id));
  const all = [...others, ...mine].sort((a, b) => a.at.localeCompare(b.at));
  // Server nimmt höchstens 1 MB: Bilder der ältesten Meldungen zuerst weglassen, Texte nie
  for (let i = 0; JSON.stringify(all).length > 900_000 && i < all.length; i++) all[i] = { ...all[i]!, pics: [] };
  return { app: 'es-zen', stand: now, meldungen: all };
}
