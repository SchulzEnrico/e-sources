/**
 * A365 (F-282, Doc A362): Alle Hinweise an einer Stelle, jeder mit seiner Kategorie (Gewohnheiten, Essen, Arbeit und Erholung). Kein Lob, kein Rot.
 * `tips` am Profil: `off` = abgeschaltet, `seen` = gelesen am … (ruht dann vier Wochen). Gewohnheiten haben ihre eigenen Schalter in `habitSet`.
 */
import * as D from './data';
import { type FoodTip, foodNotes } from './foodHints';
import { type Source, type Use, gapDays, groupsIn, rateOf } from './habitRate';
import { GROUPS, agreed, groupOf } from './habits';
import { type WorkNote, type WorkTip, sleepNote, weekNotes, workNotes } from './work';

export type TipSwitch = FoodTip | 'arbeit' | 'schlaf' | 'medrates' | 'guttut';
export interface Tips { off?: TipSwitch[]; seen?: Record<string, string> }
export const SWITCHES: { id: TipSwitch; name: string; hint: string }[] = [
  { id: 'zucker', name: 'Zucker', hint: 'Wenn an mindestens 5 von 7 Tagen Essen eingetragen ist. Immer geschätzt, ohne Kalorien.' },
  { id: 'gesf', name: 'Gesättigte Fette', hint: 'Genauso. Für Fett insgesamt nennt die DGE rund 30 % der Energie als Richtwert, dazu gibt es keinen Hinweis.' },
  { id: 'arbeit', name: 'Arbeitszeit, Pausen und Ruhezeit', hint: 'Nach dem Arbeitszeitgesetz. Über 55 Stunden in der Woche nach WHO und ILO.' },
  { id: 'schlaf', name: 'Schlaf', hint: 'Wenn du mindestens eine Stunde weniger schläfst als in den vier Wochen davor.' },
  /* A402 (Enrico 19.12. 19:15 „stört total und ist nicht wegschaltbar“) */
  { id: 'medrates', name: 'So oft genommen (Medikamente)', hint: 'Karte im Überblick: an wie vielen Tagen Schlaf- und Beruhigungsmittel, Opioide, Schmerzmittel und Nasenspray eingetragen sind. Die Warnung beim Mischen bleibt immer an.' },
  /* A411 (Doc A409b W8) */
  { id: 'guttut', name: 'Was dir schon gutgetan hat (beim Befinden)', hint: 'Nach einem Eintrag wie „angespannt“ ein ruhiger Kasten mit deinen eigenen Einträgen aus „Was mir guttut“. Mittel, die abhängig machen können, stehen dort nie.' },
];
export const REST = 28;
const switchOf = (id: FoodTip | WorkTip): TipSwitch => (id === 'zucker' || id === 'gesf' || id === 'schlaf' ? id : 'arbeit');
export const tipOn = (p: Pick<D.Profile, 'tips'>, id: TipSwitch): boolean => !p.tips?.off?.includes(id);
const edit = (p: D.Profile, part: Tips): D.Profile => { const t = { ...p.tips, ...part }; return { ...p, tips: t.off?.length || (t.seen && Object.keys(t.seen).length) ? { ...(t.off?.length ? { off: t.off } : {}), ...(t.seen ? { seen: t.seen } : {}) } : undefined }; };
export const switchTip = (p: D.Profile, id: TipSwitch, on: boolean): D.Profile => edit(p, { off: [...(p.tips?.off ?? []).filter((x) => x !== id), ...(on ? [] : [id])] });
export const readTip = (p: D.Profile, id: string, today: string): D.Profile => edit(p, { seen: { ...p.tips?.seen, [id]: today } });
const quiet = (p: D.Profile, id: string, today: string): boolean => { const d = p.tips?.seen?.[id]; return !!d && gapDays(d, today) <= REST; };

export interface Tip { id: string; area: string; title: string; text: string; source?: Source; /** steht ausführlich in der Karte „Gewohnheiten“ */ habit?: true }
/** Hinweise zu einem Arbeitstag, direkt am Eintrag */
export const workTips = (p: D.Profile, day: string, today: string): WorkNote[] => (tipOn(p, 'arbeit') ? workNotes(p, day).filter((x) => !quiet(p, x.id, today)) : []);
export function tipsOf(s: Pick<D.State, 'foods'>, p: D.Profile, uses: Use[], day: string, today: string): Tip[] {
  const sleep = sleepNote(p, day); const note = (area: string) => (x: { id: FoodTip | WorkTip; title: string; text: string; source: Source }): Tip[] => (tipOn(p, switchOf(x.id)) && !quiet(p, x.id, today) ? [{ id: x.id, area, title: x.title, text: x.text, source: x.source }] : []);
  return [
    ...(agreed(p) && !p.habitSet?.plain ? groupsIn(uses, day, GROUPS.map((g) => g.id)).flatMap((g): Tip[] => { const r = rateOf(p, uses, g, day); return r && r.level > 0 && r.word ? [{ id: `g:${g}`, area: 'Gewohnheiten', title: `${groupOf(g).name}: ${r.word}`, text: '', habit: true }] : []; }) : []),
    ...foodNotes(s, p, day, today).flatMap(note('Essen')),
    ...[...weekNotes(p, day), ...(sleep ? [sleep] : [])].flatMap(note('Arbeit und Erholung')),
  ];
}
export function cleanTips(x: unknown): Tips | undefined {
  const o = x && typeof x === 'object' ? (x as Record<string, unknown>) : {};
  const off = (Array.isArray(o.off) ? o.off : []).filter((y): y is TipSwitch => SWITCHES.some((z) => z.id === y));
  const seen = Object.fromEntries(Object.entries(o.seen && typeof o.seen === 'object' ? o.seen : {}).filter(([, v]) => /^\d{4}-\d{2}-\d{2}$/.test(String(v)))) as Record<string, string>;
  return off.length || Object.keys(seen).length ? { ...(off.length ? { off } : {}), ...(Object.keys(seen).length ? { seen } : {}) } : undefined;
}
