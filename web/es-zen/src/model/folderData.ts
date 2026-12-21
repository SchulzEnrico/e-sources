/**
 * Verbundener Ordner (F-282, Enrico 17.12. 06:50: „das muss zukünftig automatisch gehen“) – die Rechnung dazu, ohne Browser.
 * Hinein kommen nur Übernahme-Dateien (`into`), jede genau einmal: `got` im Profil merkt sich ihren Inhalt und wandert im Abgleich
 * mit – sonst holte ein zweites Gerät Gelöschtes zurück.
 */
import { cleanSoll } from './sollData';
import * as D from './data';

export const IN = '1 Für ES-zen';
export const OUT = '2 Aus ES-zen';
export const BEFORE = 'Vor dem Übernehmen';
export const FEEDBACK = 'Feedback';
const KEEP = 80;

/** Kennung des Inhalts (cyrb53) – derselbe Text ergibt überall dieselbe */
export function mark(t: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
export const remember = (p: D.Profile, m: string): D.Profile => (p.got?.includes(m) ? p : { ...p, got: [...(p.got ?? []), m].slice(-KEEP) });

export interface Taken { state: D.State; /** neu dazugekommene oder geänderte Einträge, Workbooks, Sätze */ pages: number; entries: number; books: number; rules: number; /** A439: nachgetragene Einnahmen */ meds: number }
/** Datei ins Profil übernehmen. Schon Übernommenes und Fremdes ergibt `null`, auch fertige Sicherungen – sie brauchen eine Entscheidung. */
export function takeFile(s: D.State, pid: string, text: string): Taken | null {
  const me = s.profiles.find((p) => p.id === pid);
  const m = mark(text);
  if (!me || me.got?.includes(m)) return null;
  const f = D.readFile(text);
  if (!f?.into) return null;
  const done = D.loadFile(s, { ...f, profile: { ...f.profile, id: me.id, name: me.name } }, 'add');
  const state = { ...D.editProfile(done, pid, (p) => remember(p, m)), active: s.active };
  const now = state.profiles.find((p) => p.id === pid)!;
  const diff = <T extends { id: string }>(a: T[], b: T[]) => { const old = new Map(a.map((x) => [x.id, x])); return b.filter((x) => JSON.stringify(old.get(x.id)) !== JSON.stringify(x)).length; };
  return { state, pages: diff(me.pages, now.pages), entries: diff(me.entries, now.entries), books: diff(me.books, now.books), rules: diff(me.rules.list, now.rules.list), meds: diff(me.meds?.once ?? [], now.meds?.once ?? []) };
}
export const takenText = (t: Omit<Taken, 'state'>): string => {
  const l = ([[t.pages, 'Eintrag in Workbooks', 'Einträge in Workbooks'], [t.entries, 'Eintrag im Tag', 'Einträge im Tag'], [t.rules, 'Satz zum Merken', 'Sätze zum Merken'], [t.meds, 'Einnahme', 'Einnahmen']] as const).filter(([n]) => n).map(([n, one, more]) => `${n} ${n === 1 ? one : more}`);
  return l.length ? `Übernommen: ${l.join(', ')}` : t.books ? `Übernommen: ${t.books} ${t.books === 1 ? 'Workbook' : 'Workbooks'}` : '';
};

/**
 * Sicherung für den Ordner. Gewohnheiten sind nie dabei (Doc A362: „Privat ab Werk“; der Ordner ist unverschlüsselt und für andere
 * gedacht) – sie stehen nur in „Als Datei sichern“. Ohne `all` nur Workbooks und Spielregeln – als Übernahme-Datei (`into`), damit sie beim Laden nie
 * etwas ersetzen kann, was darin fehlt.
 */
export function outFile(s: D.State, p: D.Profile, all: boolean, at = new Date()): { name: string; text: string } {
  const { got: _g, post: _o, view: _v, habits: _h, habitSet: _s, soll: soll0, meds: _m, good: _gd, friends: _fr, energy: _en, move: _mv, mind: _mi, often: _of, ...rest0 } = p; /* A425: „Oft genutzt“ nie in den Ordner */ /* A421: Fragebögen nie in den Ordner */ // A392: Energieziel und Ausnahmesituation nie in den Ordner // A375: Medikamente (Art. 9) nie in den Ordner; A381 (GT7): „Was mir guttut“ auch nicht
  // A373: ärztliche Werte zu Alkohol und Koffein sind Gewohnheiten und kommen nie in den Ordner
  const soll = cleanSoll(soll0, false); const rest = { ...rest0, ...(soll ? { soll } : {}) };
  const full = D.fileOf(s, rest, at);
  const base = D.fileName(p, at);
  if (all) return { name: base, text: JSON.stringify(full, null, 1) };
  const { photo: _p, ...kenn } = p.kenn; const { vitals: _a, body: _b, work: _w, tips: _t, aims: _c, numbers: _d, soll: _e, praxen: _f, rats: _g2, ...few } = rest;
  return { name: base.replace(/^ES-zen_/, 'ES-zen_Workbooks_'), text: JSON.stringify({ ...full, into: true, foods: [], profile: { ...few, kenn, base: { weights: [] }, tiles: [], entries: [], notes: {} } }, null, 1) };
}
/** Was sich ändern muss, damit neu geschrieben wird (der Zeitpunkt allein zählt nicht) */
export const outMark = (s: D.State, p: D.Profile, all: boolean): string => mark(outFile(s, p, all, new Date(0)).text);
