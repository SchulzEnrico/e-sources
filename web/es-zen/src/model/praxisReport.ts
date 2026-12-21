/**
 * A437 (Enrico 21.12. 09:24 „eine Übergeordnete Auswahl beim Exportieren der Berichte, oder dem Vorzeigen beim Arzt … welche Angaben er immer
 * sehen will. Diese Speichert man dann“): Auswahl für den Bericht je Arzt, Praxis oder Institut. Sie steht an der Praxis (`Praxis.report`) und
 * geht mit Abgleich und Datei mit, nie in den verbundenen Ordner. Gemerkt wird, was DABEI ist – kommt später ein neuer Bereich in die App,
 * steht er nicht von selbst im Bericht für diesen Arzt.
 */
import * as D from './data';
import type { Praxis, PraxisReport } from './meds';
import { shut } from './pin';
import * as S from './stats';
import { KINDS } from './vitals';

export const REPORT_SPANS = [{ days: 7, name: 'Letzte 7 Tage' }, { days: 30, name: 'Letzte 30 Tage' }, { days: 90, name: 'Letzte 90 Tage' }, { days: 365, name: 'Letzte 12 Monate' }] as const;
/** Neu angelegt: nichts gewählt, und nur der Überblick ohne die lange Liste „Tag für Tag“ */
export const NO_REPORT: PraxisReport = { cats: [], off: [S.DAY_LIST] };
const part = (x: string) => x.includes(':'); // `k:puls`, `g:koffein`, `mind:a` – einzelne Werte innerhalb eines Bereichs

/** Auswahl der Praxis als Ansicht des Profils – damit rechnen Bericht, Arztansicht und Auswahlknöpfe wie gewohnt */
export const withReport = (p: D.Profile, r: PraxisReport): D.Profile => ({ ...p, view: { ...p.view,
  on: [...S.CATEGORIES.filter((c) => S.isPrivate(c.id) && r.cats.includes(c.id)).map((c) => c.id), ...(r.on ?? [])],
  off: [...S.CATEGORIES.filter((c) => !S.isPrivate(c.id) && !r.cats.includes(c.id)).map((c) => c.id), ...(r.off ?? [])] } });
/** Und zurück: was nach einem Tippen gewählt ist */
export function readReport(p: D.Profile, days?: number): PraxisReport {
  const on = p.view?.on ?? []; const off = p.view?.off ?? []; const a = on.filter(part); const b = off.filter(part);
  return { cats: S.CATEGORIES.filter((c) => (S.isPrivate(c.id) ? on.includes(c.id) : !off.includes(c.id))).map((c) => c.id), ...(a.length ? { on: a } : {}), ...(b.length ? { off: b } : {}), ...(days ? { days } : {}) };
}
const key = (r: PraxisReport) => JSON.stringify([[...r.cats].sort(), [...(r.on ?? [])].sort(), [...(r.off ?? [])].sort(), r.days ?? 0]);
export const sameReport = (a: PraxisReport, b: PraxisReport): boolean => key(a) === key(b);
/** Tage des Berichts: mit eigenem Zeitraum immer bis heute */
export const reportDays = (r: PraxisReport | undefined, today: string, days: string[]): string[] => (r?.days ? Array.from({ length: r.days }, (_, i) => D.addDays(today, i + 1 - r.days!)) : days);
/** Was im Bericht steht, in Worten; bei Körperwerten nur die gewählten, wenn nicht alle dabei sind */
export function reportNames(p: D.Profile, r: PraxisReport): string[] {
  const q = withReport(p, r); const kinds = KINDS.filter((k) => p.vitals?.some((v) => v.kind === k.id)); const some = kinds.filter((k) => S.vitalOn(q, k.id));
  return S.reportCats(q).filter((c) => r.cats.includes(c.id)).map((c) => (c.id === 'koerper' && some.length && some.length < kinds.length ? `${c.name} (${some.map((k) => k.name).join(', ')})` : c.name));
}
/** Gewählt, aber mit PIN gesperrt: fehlt im Bericht, bis die PIN eingegeben ist */
export const lockedIn = (p: D.Profile, r: PraxisReport): string[] => (shut(p) ? S.CATEGORIES.filter((c) => S.isLocked(c.id) && r.cats.includes(c.id)).map((c) => c.name) : []);
export const spanName = (r: PraxisReport): string => REPORT_SPANS.find((x) => x.days === r.days)?.name ?? 'wie im Überblick';
export const reportLine = (p: D.Profile, x: Praxis): string => (x.report?.cats.length ? reportNames(p, x.report).join(', ') : '');
