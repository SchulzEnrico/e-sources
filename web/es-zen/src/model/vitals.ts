/**
 * A361 (F-282, Doc „Essen und Bewegung verbinden, Körperwerte eintragen“, K1–K9): Körperwerte – reine Logik.
 * Sie stehen als eigenes Feld `vitals` im Profil, nicht unter `entries`: Ältere Fassungen werfen Einträge aus Bereichen weg, die sie
 * nicht kennen, und der Abgleich hielte das für gelöscht. Unbekannte Felder geben sie dagegen unverändert weiter.
 * Einordnung (K6): nur Werte in Ruhe, nur Erwachsene, immer mit Quelle und dem Hinweis auf die Praxis. Das Gewicht wird nie eingeordnet.
 */
import type { Entry, Profile } from './data';
import { de, range } from './units';

export type VitalId = 'puls' | 'spo2' | 'rr' | 'temp' | 'atem' | 'zucker';
export interface Vital { id: string; day: string; time: string; kind: VitalId; v: number; /** unterer Blutdruckwert */ v2?: number; when?: string; note?: string; /** gehört zu dieser Bewegung */ entry?: string; created: number; changed?: number }
export interface Limit { lo?: number; hi?: number; lo2?: number; hi2?: number; /** eigener Satz, z. B. „Praxis anrufen“ */ say?: string }
export interface Body { /** gezeigte Kacheln */ kinds?: (VitalId | 'gewicht')[]; limits?: Partial<Record<VitalId, Limit>>; /** Einordnung nach Richtwerten aus */ plain?: true; mmol?: true; /** Minuten vor und nach einer Bewegung (K2) */ before?: number; after?: number; /** Frage „Bewegung, aber keine Mahlzeit“ aus (K3) */ quiet?: true; /** heute schon beantwortet */ asked?: string }
export interface Kind { id: VitalId; name: string; unit: string; lo: number; hi: number; step: number; start: number; when: string[]; rest: string[]; from: string; source: { name: string; url: string } }

export const KINDS: Kind[] = [
  { id: 'puls', name: 'Herzfrequenz', unit: 'Schläge/min', lo: 25, hi: 240, step: 1, start: 70, when: ['in Ruhe', 'bei Bewegung', 'danach'], rest: ['in Ruhe'], from: 'Apple Watch, Brustgurt, Blutdruckgerät oder am Handgelenk zählen', source: { name: 'Deutsche Herzstiftung', url: 'https://herzstiftung.de/ihre-herzgesundheit/anzeichen-fuer-herzprobleme-erkennen/welcher-puls-ist-normal' } },
  { id: 'spo2', name: 'Blutsauerstoff', unit: '%', lo: 50, hi: 100, step: 1, start: 97, when: ['in Ruhe', 'bei Bewegung', 'nachts'], rest: ['in Ruhe'], from: 'Fingerclip oder Apple Watch (je nach Modell)', source: { name: 'Apotheken Umschau', url: 'https://www.apotheken-umschau.de/diagnose/diagnoseverfahren/sauerstoffsaettigung-im-blut-normwerte-messung-und-symptome-745365.html' } },
  { id: 'rr', name: 'Blutdruck', unit: 'mmHg', lo: 50, hi: 260, step: 1, start: 120, when: ['in Ruhe', 'danach'], rest: ['in Ruhe'], from: 'Blutdruckgerät mit Manschette, nicht die Uhr', source: { name: 'gesund.bund.de', url: 'https://gesund.bund.de/bluthochdruck' } },
  { id: 'temp', name: 'Temperatur', unit: '°C', lo: 33, hi: 43, step: 0.1, start: 36.7, when: [], rest: [], from: 'Fieberthermometer', source: { name: 'gesundheit.gv.at', url: 'https://www.gesundheit.gv.at/lexikon/f/lexikon-fieber' } },
  { id: 'atem', name: 'Atemfrequenz', unit: 'Atemzüge/min', lo: 4, hi: 70, step: 1, start: 15, when: ['in Ruhe', 'bei Bewegung', 'nachts'], rest: ['in Ruhe'], from: 'eine Minute lang zählen oder Apple Watch im Schlaf', source: { name: 'MSD Manual', url: 'https://www.msdmanuals.com/de/heim/lungen-und-atemwegserkrankungen/biologie-von-lunge-und-atemwegen/steuerung-der-atmung' } },
  { id: 'zucker', name: 'Blutzucker', unit: 'mg/dl', lo: 20, hi: 600, step: 1, start: 90, when: ['nüchtern', 'nach dem Essen', 'sonst'], rest: ['nüchtern'], from: 'Blutzuckermessgerät oder Laborwert, nicht die Uhr', source: { name: 'gesundheit.gv.at', url: 'https://www.gesundheit.gv.at/krankheiten/stoffwechsel/diabetes/diagnose' } },
];
export const kindOf = (id: string): Kind => KINDS.find((k) => k.id === id)!;
/** K5: am Anfang nur diese drei */
export const START: (VitalId | 'gewicht')[] = ['puls', 'spo2', 'gewicht'];
export const shownKinds = (p: Profile): (VitalId | 'gewicht')[] => p.body?.kinds ?? START;
export const DIA = { lo: 30, hi: 160, start: 80 };

// Blutzucker wird immer in mg/dl gespeichert; mmol/l ist nur die Anzeige
const MMOL = 18.02;
export const toShown = (k: VitalId, v: number, mmol?: boolean): number => (k === 'zucker' && mmol ? Math.round((v / MMOL) * 10) / 10 : v);
export const fromShown = (k: VitalId, v: number, mmol?: boolean): number => (k === 'zucker' && mmol ? Math.round(v * MMOL) : v);
export const unitOf = (k: Kind, mmol?: boolean): string => (k.id === 'zucker' && mmol ? 'mmol/l' : k.unit);
export const stepsOf = (k: Kind, mmol?: boolean): number[] => (k.id === 'zucker' && mmol ? range(1.1, 33.3, 0.1) : range(k.lo, k.hi, k.step));
/** Getippter Wert: auf die Raste gerundet, außerhalb des Möglichen → null */
export function fit(k: Kind, n: number, mmol?: boolean): number | null { const l = stepsOf(k, mmol); const tenth = k.step < 1 || (k.id === 'zucker' && mmol); const x = tenth ? Math.round(n * 10) / 10 : Math.round(n); return x >= l[0]! && x <= l.at(-1)! ? x : null; }

export const vitalText = (x: Pick<Vital, 'kind' | 'v' | 'v2'>, mmol?: boolean): string => `${de(toShown(x.kind, x.v, mmol))}${x.v2 === undefined ? '' : ` zu ${de(x.v2)}`} ${unitOf(kindOf(x.kind), mmol)}`.replace(' %', '\u00a0%');
export const vitalLine = (x: Vital, mmol?: boolean, notes = true): string => `${[x.time, `${kindOf(x.kind).name}, ${vitalText(x, mmol)}`].filter(Boolean).join('  ')}${x.when ? ` (${x.when})` : ''}${notes && x.note?.trim() ? ` – ${x.note.trim()}` : ''}`;
export const vitalsOf = (p: Profile, day: string): Vital[] => (p.vitals ?? []).filter((x) => x.day === day).sort((a, b) => (a.time || '99').localeCompare(b.time || '99') || a.created - b.created);
export const lastVital = (p: Profile, kind: VitalId): Vital | undefined => (p.vitals ?? []).filter((x) => x.kind === kind).sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time) || a.created - b.created).at(-1);
export const putVital = (p: Profile, x: Vital): Profile => { const l = p.vitals ?? []; return { ...p, vitals: l.some((y) => y.id === x.id) ? l.map((y) => (y.id === x.id ? { ...x, changed: Date.now() } : y)) : [...l, x] }; };
export const dropVital = (p: Profile, id: string): Profile => { const l = (p.vitals ?? []).filter((x) => x.id !== id); return { ...p, vitals: l.length ? l : undefined }; };

export interface Rating { level: 'ok' | 'off' | 'far'; text: string; /** nach eigener Grenze statt nach Richtwert */ own?: true }
const HELP = 'Kommen Brustschmerzen, Atemnot, Verwirrtheit oder Ohnmacht dazu: 112 rufen.';
const ADVICE = 'Miss in Ruhe noch einmal. Bleibt der Wert so, lass ihn ärztlich abklären.';
/** Einordnung eines Werts; null = keine (Bewegung, nachts, ausgeschaltet, unter 18) */
export function rate(p: Pick<Profile, 'body' | 'base'>, x: Pick<Vital, 'kind' | 'v' | 'v2' | 'when'>, year = new Date().getFullYear()): Rating | null {
  const own = p.body?.limits?.[x.kind];
  if (own && [own.lo, own.hi, own.lo2, own.hi2].some((n) => n !== undefined)) {
    const low = (own.lo !== undefined && x.v < own.lo) || (own.lo2 !== undefined && x.v2 !== undefined && x.v2 < own.lo2);
    const high = (own.hi !== undefined && x.v > own.hi) || (own.hi2 !== undefined && x.v2 !== undefined && x.v2 > own.hi2);
    return low || high ? { level: 'off', own: true, text: `${high ? 'Über' : 'Unter'} deiner eigenen Grenze.${own.say?.trim() ? ` ${own.say.trim()}` : ''}` } : { level: 'ok', own: true, text: 'Innerhalb deiner eigenen Grenzen.' };
  }
  if (p.body?.plain || (p.base.birthYear && year - p.base.birthYear < 19)) return null;
  const k = kindOf(x.kind);
  if (k.rest.length && !k.rest.includes(x.when ?? '')) return null;
  const ok = (text: string): Rating => ({ level: 'ok', text }); const off = (text: string): Rating => ({ level: 'off', text }); const far = (text: string): Rating => ({ level: 'far', text });
  switch (x.kind) {
    case 'puls':
      if (x.v > 100) return far(`Über 100 in Ruhe. Das sollte ärztlich abgeklärt werden. ${HELP}`);
      if (x.v < 40) return far(`Unter 40 in Ruhe gilt als zu niedrig. Bist du nicht sehr gut trainiert, lass es ärztlich abklären. ${HELP}`);
      if (x.v > 80) return off('Etwas höher als üblich. Üblich sind in Ruhe etwa 60 bis 80. Aufregung, Kaffee oder ein Infekt reichen dafür schon.');
      if (x.v < 60) return off('Etwas niedriger als üblich. Üblich sind in Ruhe etwa 60 bis 80. Bei Menschen, die viel Sport machen, ist das häufig.');
      return ok('Im üblichen Bereich. Üblich sind in Ruhe etwa 60 bis 80.');
    case 'spo2':
      if (x.v < 90) return far(`Deutlich niedriger als üblich. Miss sofort noch einmal, mit warmen, ruhigen Fingern. Stimmt der Wert, hol dir gleich ärztliche Hilfe. ${HELP}`);
      if (x.v < 95) return off(`Niedriger als üblich. Üblich sind in Ruhe 95 bis 100 %. Kalte Finger oder Nagellack stören die Messung. ${ADVICE}`);
      return ok('Im üblichen Bereich. Üblich sind in Ruhe 95 bis 100 %.');
    case 'rr': {
      const d = x.v2 ?? 0;
      if (x.v >= 180 || d >= 110) return far(`Sehr hoch. Setz dich hin und miss nach einigen Minuten noch einmal. Bleibt er so hoch, hol dir noch heute ärztlichen Rat. ${HELP}`);
      if (x.v >= 140 || d >= 90) return off('Erhöht. Als normal gilt unter 140 zu 90. Eine einzelne Messung sagt noch wenig: Miss an mehreren Tagen und zeig die Werte in deiner Praxis.');
      return ok('Im üblichen Bereich. Als normal gilt unter 140 zu 90.');
    }
    case 'temp':
      if (x.v >= 41) return far('Sehr hohes Fieber. Über 41 °C ist lebensgefährlich: 112 rufen.');
      if (x.v >= 38) return off('Fieber. Davon spricht man ab 38 °C. Hält es an oder geht es dir schlecht, ruf deine Praxis an.');
      if (x.v >= 37.5) return off('Erhöhte Temperatur. Fieber beginnt bei 38 °C.');
      if (x.v < 35) return far(`Sehr niedrig. Miss noch einmal nach. Stimmt der Wert, hol dir ärztliche Hilfe. ${HELP}`);
      return ok('Keine erhöhte Temperatur. Die beginnt bei 37,5 °C.');
    case 'atem':
      if (x.v > 24) return far(`Deutlich schneller als üblich. Üblich sind in Ruhe etwa 12 bis 20. ${ADVICE} ${HELP}`);
      if (x.v > 20) return off(`Schneller als üblich. Üblich sind in Ruhe etwa 12 bis 20. ${ADVICE}`);
      if (x.v < 12) return off(`Langsamer als üblich. Üblich sind in Ruhe etwa 12 bis 20. ${x.v < 8 ? `${ADVICE} ${HELP}` : 'Bei Entspannung und guter Ausdauer kommt das vor.'}`);
      return ok('Im üblichen Bereich. Üblich sind in Ruhe etwa 12 bis 20.');
    case 'zucker':
      if (x.v < 70) return far(`Niedrig. Hast du Diabetes, geh nach deinem Plan für Unterzucker vor. Sonst miss noch einmal und hol dir ärztlichen Rat. ${HELP}`);
      if (x.v >= 126) return off(`Erhöht. Nüchtern gilt unter ${de(p.body?.mmol ? 5.6 : 100)} als normal. Lass das in den nächsten Tagen ärztlich abklären.`);
      if (x.v >= 100) return off(`Etwas erhöht. Nüchtern gilt unter ${de(p.body?.mmol ? 5.6 : 100)} als normal. Sprich es beim nächsten Termin an.`);
      return ok(`Im üblichen Bereich. Nüchtern gilt unter ${de(p.body?.mmol ? 5.6 : 100)} als normal.`);
  }
}
export const RATING_WORD = { ok: 'im üblichen Bereich', off: 'weicht ab', far: 'weicht deutlich ab' } as const;
/** In der Liste steht nur, was abweicht – das Übliche braucht keinen Vermerk */
export const ratingWord = (r: Rating | null): string => (!r || r.level === 'ok' ? '' : r.own ? 'außerhalb deiner Grenze' : RATING_WORD[r.level]);

// ---------------------------------------------------------------- davor und danach (Weg A, K2/K3)
export const BEFORE = 240, AFTER = 120;
const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const gap = (m: number): string => (m < 1 ? 'direkt' : m < 60 ? `${m} Min.` : `${de(Math.round(m / 30) / 2)} Std.`);
export interface Around { before: { name: string; ago: number }[]; after: { name: string; in: number }[]; /** ml bis zum Beginn der Bewegung, seit dem Morgen */ drunk: number }
/** Was rund um eine Bewegung gegessen und getrunken wurde. Nur Einträge mit Uhrzeit; nichts gefunden heißt „nicht eingetragen“. */
export function around(p: Profile, e: Entry, ml: (x: Entry) => number | null): Around | null {
  if (e.cat !== 'bewegung' || e.unit === 'steps' || !e.time) return null;
  const from = min(e.time), to = from + (e.unit === 'min' ? (e.amount ?? 0) : 0);
  const day = p.entries.filter((x) => x.day === e.day && x.time && x.id !== e.id).sort((a, b) => a.time.localeCompare(b.time));
  const food = day.filter((x) => x.cat === 'essen').map((x) => ({ name: x.name, at: min(x.time) }));
  const before = food.filter((x) => x.at <= from && from - x.at <= (p.body?.before ?? BEFORE)).reverse().map((x) => ({ name: x.name, ago: from - x.at }));
  const after = food.filter((x) => x.at > from && x.at - to <= (p.body?.after ?? AFTER)).map((x) => ({ name: x.name, in: Math.max(0, x.at - to) }));
  const drunk = day.filter((x) => min(x.time) <= from).reduce((a, x) => a + (ml(x) ?? 0), 0);
  return before.length || after.length || drunk ? { before, after, drunk } : null;
}
export function aroundText(a: Around): string[] {
  const list = (l: { name: string; t: string }[]) => l.slice(0, 3).map((x) => `${x.name} (${x.t})`).join(', ') + (l.length > 3 ? ` und ${l.length - 3} weitere` : '');
  return [
    ...(a.before.length ? [`Davor gegessen: ${list(a.before.map((x) => ({ name: x.name, t: x.ago < 1 ? 'direkt davor' : `${gap(x.ago)} vorher` })))}`] : []),
    ...(a.drunk ? [`Bis dahin getrunken: ${de(a.drunk)} ml`] : []),
    ...(a.after.length ? [`Danach gegessen: ${list(a.after.map((x) => ({ name: x.name, t: x.in < 1 ? 'direkt danach' : `nach ${gap(x.in)}` })))}`] : []),
  ];
}
/** K3: Bewegung eingetragen, aber keine Mahlzeit – Minuten für die Frage, sonst 0 */
export function unfed(p: Profile, today: string, calm: (e: Entry) => boolean): number {
  if (p.body?.quiet || p.body?.asked === today) return 0;
  const l = p.entries.filter((e) => e.day === today);
  if (l.some((e) => e.cat === 'essen')) return 0;
  const m = l.filter((e) => e.cat === 'bewegung' && e.unit === 'min' && !calm(e)).reduce((a, e) => a + (e.amount ?? 0), 0);
  return m >= 30 ? m : 0;
}

// ---------------------------------------------------------------- Prüfen beim Laden
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x: unknown, lo: number, hi: number): number | undefined => (typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi ? x : undefined);
export function cleanVitals(x: unknown): Vital[] | undefined {
  const l = (Array.isArray(x) ? x : []).filter((v) => {
    if (!isObj(v) || typeof v.id !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(String(v.day))) return false;
    const k = KINDS.find((y) => y.id === v.kind);
    return !!k && num(v.v, k.lo, k.hi) !== undefined && (k.id !== 'rr' || num(v.v2, DIA.lo, DIA.hi) !== undefined);
  }) as unknown as Vital[];
  return l.length ? l.map((v) => ({ ...v, time: /^([01]\d|2[0-3]):[0-5]\d$/.test(v.time) ? v.time : '', created: Number(v.created) || 0 })) : undefined;
}
export function cleanBody(x: unknown): Body | undefined {
  if (!isObj(x)) return undefined;
  const ids: string[] = [...KINDS.map((k) => k.id), 'gewicht'];
  const limits = Object.fromEntries(Object.entries(isObj(x.limits) ? x.limits : {}).filter(([k, v]) => ids.includes(k) && isObj(v)));
  const out: Body = { ...(Array.isArray(x.kinds) ? { kinds: x.kinds.filter((k) => ids.includes(String(k))) as Body['kinds'] } : {}), ...(Object.keys(limits).length ? { limits: limits as Body['limits'] } : {}), ...(x.plain === true ? { plain: true } : {}), ...(x.mmol === true ? { mmol: true } : {}), ...(x.quiet === true ? { quiet: true } : {}), ...(typeof x.asked === 'string' ? { asked: x.asked } : {}) };
  const b = num(x.before, 0, 1440), a = num(x.after, 0, 1440);
  if (b !== undefined) out.before = b;
  if (a !== undefined) out.after = a;
  return Object.keys(out).length ? out : undefined;
}
/** Zwei Geräte haben Werte eingetragen: beide bleiben, bei demselben Wert gilt der neuere */
export function mergeVitals(a: Vital[], b: Vital[]): Vital[] {
  const at = (x: Vital) => x.changed ?? x.created; const m = new Map(a.map((x) => [x.id, x]));
  for (const x of b) { const y = m.get(x.id); if (!y || at(x) > at(y)) m.set(x.id, x); }
  return [...m.values()].sort((x, y) => x.created - y.created || (x.id < y.id ? -1 : 1));
}
