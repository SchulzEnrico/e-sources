/**
 * A353 (Enrico 17:12 „Mach es wie das bei E-Sources“): Feedback zu ES-zen – Arten und Pflichtfelder wie F-221/V293.
 * Eigener Speicher, getrennt von den Einträgen; kommt nicht in die Profil-Datei. Reine Logik, Tests in feedback.test.ts.
 */
import { browserOf } from '../../../src/workspace/feedback';

export const ZEN_VERSION = 'A357';
export type FbKind = 'bug' | 'wish' | 'question' | 'praise';
export type FbField = 'what' | 'expected' | 'goals' | 'severity';
export const KINDS: { id: FbKind; name: string; title: string }[] = [
  { id: 'wish', name: 'Wunsch', title: 'z. B. Mehr Sportarten' }, { id: 'bug', name: 'Fehler', title: 'z. B. Rad springt zurück' },
  { id: 'question', name: 'Frage', title: 'z. B. Was heißt Anteil?' }, { id: 'praise', name: 'Lob', title: 'z. B. Foto geht schnell' },
];
export const MUST: Record<FbKind, FbField[]> = { bug: ['what', 'expected', 'severity'], wish: ['what', 'goals'], question: ['what'], praise: [] };
export const LABEL: Record<FbKind, Partial<Record<FbField, string>>> = {
  bug: { what: 'Was ist passiert?', expected: 'Was hättest du erwartet?', severity: 'Wie stark stört es?' },
  wish: { what: 'Was fehlt dir?', goals: 'Was soll die Lösung leisten?' }, question: { what: 'Was ist unklar?' }, praise: { what: 'Was gefällt dir? (wenn du magst)' },
};
export const SEVERITY = ['stört kaum', 'behindert', 'blockiert'];
export interface FbForm { kind: FbKind; title: string; what: string; expected: string; goals: string; severity: string; spot: string; pics: string[]; useSteps: boolean }
export interface Feedback extends Omit<FbForm, 'useSteps'> { id: string; at: string; place: string; env: string; steps: string; sent?: string; changed?: string }
export const EMPTY_FORM: FbForm = { kind: 'wish', title: '', what: '', expected: '', goals: '', severity: '', spot: '', pics: [], useSteps: true };
export const PICS_MAX = 4;

export const missing = (f: FbForm): ('title' | FbField)[] => [...(f.title.trim() ? [] : ['title' as const]), ...MUST[f.kind].filter((k) => !f[k].trim())];
/** Nur die Felder der gewählten Art – was beim Umschalten in anderen Feldern stand, geht nicht mit */
export function makeFeedback(f: FbForm, o: { id: string; at: string; place: string; env: string; steps: string }): Feedback {
  const on = (k: FbField) => (k === 'what' || MUST[f.kind].includes(k) ? f[k].trim() : '');
  return { ...o, kind: f.kind, title: f.title.trim(), what: on('what'), expected: on('expected'), goals: on('goals'), severity: on('severity'), spot: f.spot, pics: f.pics.slice(0, PICS_MAX), steps: f.kind === 'bug' && f.useSteps ? o.steps : '' };
}
export const envText = (o: { ua: string; w: number; h: number; theme: string; app: boolean; host: string }): string =>
  [`ES-zen ${ZEN_VERSION}`, /iPhone/.test(o.ua) ? 'iPhone' : /iPad/.test(o.ua) || (/Macintosh/.test(o.ua) && /Mobile/.test(o.ua)) ? 'iPad' : /Android/.test(o.ua) ? 'Android' : /Mac/.test(o.ua) ? 'Mac' : /Windows/.test(o.ua) ? 'Windows' : '', browserOf(o.ua) ?? '', `${o.w} × ${o.h}`, o.theme === 'light' ? 'hell' : 'dunkel', o.app ? 'als App' : '', /^(localhost|127\.|192\.168\.)/.test(o.host) ? 'lokal' : 'online'].filter(Boolean).join(' · ');

const when = (iso: string) => new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export function markdown(list: Feedback[]): string {
  const one = (f: Feedback, i: number) => [
    `## ${i + 1}. ${KINDS.find((k) => k.id === f.kind)!.name}: ${f.title}`,
    `- Gemeldet: ${when(f.at)}${f.changed ? `, geändert ${when(f.changed)}` : ''}`, `- Ort: ${f.place}${f.spot ? ` · Stelle „${f.spot}“` : ''}`, `- Gerät: ${f.env}`,
    ...(['what', 'expected', 'goals', 'severity'] as const).filter((k) => f[k]).map((k) => (f[k].includes('\n') ? `\n**${(LABEL[f.kind][k] ?? '').replace(/ \(.*/, '')}**\n\n${f[k]}` : `- ${(LABEL[f.kind][k] ?? '').replace(/ \(.*/, '')} ${f[k]}`)),
    ...(f.steps ? [`\n**Letzte Schritte**\n\n${f.steps}`] : []), ...(f.pics.length ? [`- Bilder: ${f.pics.length}`] : []), `- Kennung: ${f.id}`,
  ].join('\n');
  return `# Feedback zu ES-zen (${list.length})\n\n${list.map(one).join('\n\n')}\n`;
}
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
