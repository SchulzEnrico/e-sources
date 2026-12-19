/**
 * A392 (F-282, Doc A390 E1–E12, Stufe 2 – Teil 1): Energieziel aus Grundbedarf und Bewegung. Reine Rechnung, kein Browser.
 *
 *   Tagesziel = Grundumsatz (Mifflin-St Jeor) × PAL (DGE, ohne Sport) + Σ (MET − 1) × kg × Stunden (Compendium 2024)
 *
 * Schutzregeln (Doc A390 „Schutzregeln, die mit dem Ziel kommen“, Doc A352 Z6/Z9) – nicht abschaltbar:
 * - Kein Standard unter 18, in der Schwangerschaft/Stillzeit und bei BMI unter 18,5 – dann „Bitte mit der Praxis festlegen“.
 * - Ein eigenes Ziel nie unter dem Grundumsatz; bei BMI unter 18,5 nie unter dem Bedarf (kein Ziel, das tiefer führt). Nur ärztlich darf tiefer.
 * - Fehlende Grunddaten werden genannt, nie geraten. Aktivitäten ohne MET-Wert oder ohne Minuten zählen nicht und werden genannt.
 * - Der Alltag (Gruppe „Alltag in Bewegung“, Schritte) steckt schon im PAL und zählt nicht noch einmal (E12); Ruhe zählt nicht als Bewegung.
 * - Bewegung ist kein Freibrief: eigene Zeile „+150 kcal durch Spazieren“, nie „verdient“.
 * - Ausnahmesituation (Z9): selbst gewählt oder bei starkem Gewichtsverlust (GLIM: mehr als 5 % in 6 Monaten) – keine Kalorien, keine Ringe,
 *   keine Ziele, keine Hinweise zu Zucker und Fett; fester Hinweis zur ärztlichen Begleitung.
 * Solange `ENERGY_ON` aus ist, rechnet nur der Test damit: Ziel und Schutzregeln kommen nur zusammen mit dem Fenster „Energieziel“ (Leitplanke A352).
 */
import * as D from './data';
import { poolById } from './pool';
import { arztOf } from './sollData';
import { de } from './units';

export const ENERGY_ON: boolean = true;

export const SOURCES = {
  bmr: { name: 'Mifflin u. a. 1990 (Mifflin-St Jeor)', url: 'https://pubmed.ncbi.nlm.nih.gov/2305711/' },
  pal: { name: 'DGE, Referenzwerte für die Energiezufuhr (PAL)', url: 'https://www.dge.de/wissenschaft/referenzwerte/energie/' },
  met: { name: '2024 Adult Compendium of Physical Activities (Herrmann u. a.)', url: 'https://pacompendium.com' },
  glim: { name: 'GLIM-Kriterien zur Mangelernährung (Cederholm u. a. 2019)', url: 'https://pubmed.ncbi.nlm.nih.gov/30181091/' },
} as const;

/**
 * MET je Aktivität aus dem Pool, mit Code im Compendium 2024 – am 19.12.2026 auf pacompendium.com nachgesehen. Immer der allgemeine bzw.
 * mittlere Eintrag. Ohne passenden Eintrag (z. B. Gartenarbeit, Tai-Chi, Eishockey, Minigolf, Padel) bewusst kein Wert: lieber nicht zählen als raten.
 */
export const MET: Record<string, readonly [number, string]> = {
  Spazieren: [3.5, '17160'], Gehen: [3.8, '17190'], Wandern: [6.0, '17080'], 'Nordic Walking': [4.3, '17302'], Bergsteigen: [5.3, '17034'], 'Mit dem Hund gehen': [3.0, '17165'],
  Reiten: [5.5, '15370'], Inlineskaten: [7.0, '15590'], Skateboard: [5.0, '15580'],
  Laufen: [8.0, '12150'], Joggen: [7.5, '12020'], Intervalltraining: [7.0, '02210'], Radfahren: [7.0, '01014'], 'E-Bike': [6.0, '01084'], Mountainbike: [8.5, '01009'], Rennrad: [8.0, '01030'],
  Krafttraining: [3.5, '02054'], Kraftübungen: [3.8, '02022'], Kraftgeräte: [3.5, '02054'], Hanteltraining: [3.5, '02054'], Kettlebell: [7.5, '02040'], Liegestütze: [3.8, '02022'],
  'Functional Training': [5.0, '02035'], CrossFit: [7.5, '02040'], Ergometer: [6.8, '01200'], Crosstrainer: [5.0, '02048'], Rudergerät: [5.0, '02071'], Stepper: [9.3, '02065'],
  Seilspringen: [11.0, '02068'], Trampolin: [6.3, '15700'],
  Dehnen: [2.3, '02101'], Yoga: [2.3, '02150'], Pilates: [2.8, '02105'], Rückengymnastik: [3.5, '02030'], Gymnastik: [3.5, '02030'], Aerobic: [7.3, '02000'], Zumba: [6.5, '02310'],
  Spinning: [9.0, '01270'], HIIT: [7.0, '02210'], 'Bauch, Beine, Po': [3.8, '02022'],
  Fußball: [7.0, '15610'], Handball: [12.0, '15320'], Basketball: [7.5, '15055'], Volleyball: [3.0, '15720'], Beachvolleyball: [8.0, '15725'], Hockey: [7.8, '15350'], Football: [8.0, '15230'],
  Rugby: [6.3, '15562'], Baseball: [5.0, '15620'], Tennis: [6.8, '15675'], Tischtennis: [4.0, '15660'], Badminton: [5.5, '15030'], Squash: [7.3, '15652'], Golf: [4.5, '15255'],
  Bowling: [3.0, '15090'], Kegeln: [3.0, '15090'], Frisbee: [3.0, '15240'],
  Schwimmen: [6.0, '18310'], Aquafitness: [5.5, '18355'], Rudern: [3.5, '18070'], 'Kanu oder Kajak': [5.0, '18100'], 'Stand-up-Paddling': [6.5, '18224'], Segeln: [3.3, '18140'],
  Surfen: [3.0, '18220'], Windsurfen: [5.0, '18380'], Tauchen: [7.0, '18200'], Schnorcheln: [5.0, '18210'],
  Boxen: [5.8, '15110'], Kickboxen: [7.3, '15457'], Judo: [10.3, '15430'], Karate: [10.3, '15430'], Taekwondo: [10.3, '15430'], 'Jiu-Jitsu': [10.3, '15430'], Ringen: [6.0, '15730'], Fechten: [6.0, '15200'],
  Skifahren: [6.3, '19160'], Langlauf: [8.5, '19090'], Snowboard: [6.3, '19160'], Schlittschuhlaufen: [7.0, '19030'], Schlittenfahren: [7.0, '19180'], Schneeschuhwandern: [5.3, '19190'],
  Tanzen: [5.0, '03033'], Ballett: [5.0, '03010'], Klettern: [8.0, '15533'], Bouldern: [8.8, '15534'], Turnen: [3.8, '15300'], Bogenschießen: [4.3, '15010'], Billard: [2.5, '15080'], Dart: [2.5, '15180'],
};
/** Training aus den Trainingsplänen (Doc A390 P6): „Resistance (weight) training, multiple exercises, 8-15 reps“ */
export const STRENGTH = [3.5, '02054'] as const;
/** Steckt schon im PAL (E12) bzw. ist keine Bewegung */
export const NOT_COUNTED = ['Alltag in Bewegung', 'Zur Ruhe kommen'];

export type Lack = 'Geburtsjahr' | 'Größe' | 'Gewicht' | 'Geschlecht' | 'Alltagsaktivität';
export type Praxis = 'jung' | 'schwanger' | 'untergewicht';
export const PRAXIS_TEXT: Record<Praxis, string> = {
  jung: 'Unter 18 Jahren gibt ES-zen keinen Standard. Bitte mit der Praxis festlegen.',
  schwanger: 'In Schwangerschaft und Stillzeit gibt ES-zen keinen Standard. Bitte mit der Praxis festlegen.',
  untergewicht: 'Bei einem BMI unter 18,5 gibt ES-zen keinen Standard. Bitte mit der Praxis festlegen.',
};
export interface Move { name: string; min: number; met: number; code: string; kcal: number; /** A394 (E11): Uhrzeit des Eintrags bzw. Trainingsbeginn – für die Stufen der Bedarfslinie */ time?: string }
export interface Need {
  bmr: number; pal: number; /** Bedarf ohne Sport */ base: number; moves: Move[]; /** zählt nicht, mit Grund */ skipped: string[]; total: number;
  kg: number; age: number; bmi: number; /** kein Standard, nur ärztlich */ praxis?: Praxis;
}
/** Profil-Angaben zum Energieziel (eigenes Feld, wandert im Abgleich mit, nie in Datei oder Ordner) */
export interface EnergySet {
  /** Tagesziel Mahlzeiten als Anzahl statt Energie (E5) */ count?: true;
  /** eigenes Ziel in kcal (E7) */ own?: number;
  /** schwanger oder stillend: kein Standard */ pregnant?: true;
  /** Ausnahmesituation selbst gewählt seit (Tag) */ halt?: string;
  /** starker Gewichtsverlust: mit der Praxis besprochen am (Tag) – zählt erst wieder bei neuem Verlust danach */ talked?: string;
  /** A395 (Stufe 3, Z3): Ausrichtung; fehlt = halten */ aim?: 'zu' | 'ab' | 'muskel';
  /** A395: Tempo; fehlt = sanft */ pace?: 'mittel';
  /** A395: freiwilliges Zielgewicht in kg (nie unter BMI 18,5 beim Abnehmen) */ kg?: number;
  changed?: number;
}
type P = Pick<D.Profile, 'base' | 'entries'> & { energy?: EnergySet; train?: D.Profile['train']; soll?: D.Profile['soll'] };

const year = (day: string) => Number(day.slice(0, 4));
export const weightOn = (p: Pick<D.Profile, 'base'>, day: string): number | null => p.base.weights.filter((w) => w.day <= day).at(-1)?.kg ?? null;
/** Grundumsatz nach Mifflin-St Jeor: 10 × kg + 6,25 × cm − 5 × Jahre + 5 (Männer) bzw. − 161 (Frauen) */
export const bmrOf = (kg: number, cm: number, age: number, sex: 'w' | 'm'): number => 10 * kg + 6.25 * cm - 5 * age + (sex === 'm' ? 5 : -161);
export const bmiOf = (kg: number, cm: number): number => kg / (cm / 100) ** 2;
/** Netto-Energie einer Bewegung: der Ruhe-Anteil (1 MET) steckt schon im Grundumsatz */
export const moveKcal = (met: number, kg: number, min: number): number => Math.max(0, (met - 1) * kg * (min / 60));

export function lackOf(p: P, day: string): Lack[] {
  const b = p.base; return [...(b.birthYear ? [] : ['Geburtsjahr' as const]), ...(b.height ? [] : ['Größe' as const]), ...(weightOn(p, day) == null ? ['Gewicht' as const] : []), ...(b.sex ? [] : ['Geschlecht' as const]), ...(b.activity ? [] : ['Alltagsaktivität' as const])];
}
/** MET einer eingetragenen Bewegung: über die Pool-Kennung, sonst nur bei genau gleichem Namen */
export function metOf(e: Pick<D.Entry, 'name' | 'ref'>): readonly [number, string] | null | 'alltag' {
  const pool = poolById(e.ref);
  if (pool && NOT_COUNTED.includes(pool.group)) return 'alltag';
  return MET[pool?.name ?? e.name] ?? null;
}
/** Bedarf eines Tages – oder was fehlt. Rundet erst am Ende. */
export function needOf(p: P, day: string): Need | { lack: Lack[] } {
  const lack = lackOf(p, day); if (lack.length) return { lack };
  const kg = weightOn(p, day)!; const cm = p.base.height!; const age = year(day) - p.base.birthYear!; const bmi = bmiOf(kg, cm);
  const bmr = bmrOf(kg, cm, age, p.base.sex!); const pal = D.ACTIVITY.find((a) => a.id === p.base.activity)!.pal;
  const moves: Move[] = []; const skipped: string[] = [];
  for (const e of p.entries) {
    if (e.day !== day || e.cat !== 'bewegung') continue;
    const m = metOf(e);
    if (m === 'alltag') { if (poolById(e.ref)?.group === 'Alltag in Bewegung') skipped.push(`${e.name}: steckt schon in deiner Alltagsaktivität`); continue; }
    if (!m) { skipped.push(`${e.name}: kein Wert im Compendium`); continue; }
    if (e.unit !== 'min' || !e.amount) { skipped.push(`${e.name}: ohne Minuten`); continue; }
    moves.push({ name: e.name, min: e.amount, met: m[0], code: m[1], kcal: moveKcal(m[0], kg, e.amount), ...((e.time || e.sort) ? { time: e.time || e.sort } : {}) });
  }
  for (const s of p.train?.sessions ?? []) {
    if (s.gone || s.day !== day) continue;
    const name = `Training ${s.planName}`;
    if (!s.min) { skipped.push(`${name}: ohne Dauer`); continue; }
    moves.push({ name, min: s.min, met: STRENGTH[0], code: STRENGTH[1], kcal: moveKcal(STRENGTH[0], kg, s.min), ...(s.start ? { time: s.start } : {}) });
  }
  const praxis: Praxis | undefined = age < 18 ? 'jung' : p.energy?.pregnant ? 'schwanger' : bmi < 18.5 ? 'untergewicht' : undefined;
  const base = bmr * pal;
  return { bmr: Math.round(bmr), pal, base: Math.round(base), moves: moves.map((x) => ({ ...x, kcal: Math.round(x.kcal) })), skipped, total: Math.round(base + moves.reduce((a, x) => a + x.kcal, 0)), kg, age, bmi, ...(praxis ? { praxis } : {}) };
}
export const isNeed = (x: Need | { lack: Lack[] }): x is Need => 'total' in x;
/** Zeile für die Bewegung (nie „verdient“): „+150 kcal durch Spazieren“ */
export const moveLine = (m: Move): string => `+${de(m.kcal)} kcal durch ${m.name}`;
/** Untergrenze für ein eigenes Ziel (E7): Grundumsatz; bei BMI unter 18,5 der Bedarf ohne Sport. Unter 18/schwanger: kein eigenes Ziel. */
export function ownFloor(n: Need): number | null { if (n.praxis === 'jung' || n.praxis === 'schwanger') return null; return n.praxis === 'untergewicht' ? n.base : n.bmr; }
export function ownGoal(p: P, n: Need): number | null { const own = p.energy?.own; const floor = ownFloor(n); return own && floor !== null ? Math.max(own, floor) : null; }

/** GLIM: Gewichtsverlust über 5 % innerhalb von 6 Monaten (nach `since`, wenn mit der Praxis besprochen) */
export const LOSS_PART = 0.05; export const LOSS_DAYS = 182;
export function lossOf(p: Pick<D.Profile, 'base'> & { energy?: EnergySet }, today: string): number {
  const from = [D.addDays(today, -LOSS_DAYS), p.energy?.talked ?? ''].sort().at(-1)!;
  const l = p.base.weights.filter((w) => w.day >= from && w.day <= today); const now = weightOn(p, today);
  if (!l.length || now == null) return 0; const top = Math.max(...l.map((w) => w.kg));
  return top > 0 ? (top - now) / top : 0;
}
/** Ausnahmesituation „wieder Halt finden“: selbst gewählt oder starker Gewichtsverlust */
export const haltWhy = (p: Pick<D.Profile, 'base'> & { energy?: EnergySet }, today: string): 'selbst' | 'verlust' | null => (p.energy?.halt ? 'selbst' : lossOf(p, today) > LOSS_PART + 1e-9 ? 'verlust' : null);
export const HALT_TEXT = 'Gerade zählt nur, dass du isst und trinkst. ES-zen zeigt deshalb keine Kalorien, keine Ringe und keine Ziele.';
/** Fester Hinweis (Doc A352 Z9): Refeeding – wer länger sehr wenig gegessen hat, soll das Mehr-Essen ärztlich begleiten lassen */
export const REFEED_TEXT = 'Wer länger sehr wenig gegessen hat, sollte wieder mehr essen nur mit ärztlicher Begleitung: Zu schnell kann es den Körper überfordern (Refeeding-Syndrom). Bitte sprich mit deiner Praxis.';

export function cleanEnergy(x: unknown): EnergySet | undefined {
  if (!x || typeof x !== 'object') return undefined; const o = x as Record<string, unknown>; const e: EnergySet = {};
  if (o.count === true) e.count = true;
  if (typeof o.own === 'number' && o.own >= 500 && o.own <= 10000) e.own = Math.round(o.own);
  if (o.pregnant === true) e.pregnant = true;
  if (o.aim === 'zu' || o.aim === 'ab' || o.aim === 'muskel') e.aim = o.aim;
  if (o.pace === 'mittel' && (e.aim === 'zu' || e.aim === 'ab')) e.pace = 'mittel';
  if (typeof o.kg === 'number' && o.kg >= 20 && o.kg <= 300 && e.aim) e.kg = Math.round(o.kg * 10) / 10;
  for (const k of ['halt', 'talked'] as const) if (typeof o[k] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o[k] as string)) e[k] = o[k] as string;
  if (typeof o.changed === 'number') e.changed = o.changed;
  return Object.keys(e).filter((k) => k !== 'changed').length ? e : undefined;
}

/** A393: Ausnahmesituation aktiv? Nur mit `ENERGY_ON` – Ziel und Schutz kommen zusammen. Leert Ringe, Tagesziele, Nährwerte und Hinweise zu Zucker und Fett. */
export const inHalt = (p: Pick<D.Profile, 'base'> & { energy?: EnergySet }, today = D.dayKey(new Date())): boolean => ENERGY_ON && haltWhy(p, today) !== null;
/** E5: Tagesziel „Mahlzeiten“ als Energie (ab Werk, wenn Nährwerte sichtbar sind) oder als Anzahl (`energy.count`) */
export const byEnergy = (p: Pick<D.Profile, 'numbers'> & { energy?: EnergySet }): boolean => ENERGY_ON && !p.energy?.count && p.numbers !== false;
/** Woher das Energieziel kommt – im Ring und im Fenster mit Quelle */
export const ENERGY_SOURCE = { name: 'Mifflin-St Jeor, DGE (PAL) und Compendium 2024', url: SOURCES.pal.url } as const;
/**
 * Das Energieziel eines Tages ohne ärztlichen Wert (der geht in `soll.ts` vor): eigenes Ziel (nie unter der Untergrenze) oder der Bedarf.
 * Kein Standard bei `praxis` (unter 18, schwanger/stillend, BMI unter 18,5); fehlen Grunddaten, gibt es keins.
 */
export function goalOf(p: P, day: string): { v: number; from: 'eigen' | 'standard'; need: Need; /** A395: Ausrichtung */ aim?: Shift } | null {
  if (!ENERGY_ON) return null;
  const n = needOf(p, day); if (!isNeed(n)) return null;
  const own = ownGoal(p, n); if (own) return { v: own, from: 'eigen', need: n };
  // A395 (Stufe 3): Ausrichtung verschiebt nur den Bedarf; bei BMI unter 18,5 nur nach oben (zunehmen), unter 18/schwanger gar nicht
  const sh = shiftOf(p, day, n);
  if (n.praxis && !(n.praxis === 'untergewicht' && sh.kcal > 0)) return null;
  return { v: sh.kcal ? Math.max(n.total + sh.kcal, sh.kcal < 0 ? n.bmr : 0) : n.total, from: 'standard', need: n, ...(sh.aim !== 'halten' ? { aim: sh } : {}) };
}

// ---------------------------------------------------------------- A395: Stufe 3 – Ausrichtung und Zielgewicht (Doc A395 G1–G10)

export type Aim = 'halten' | 'zu' | 'ab' | 'muskel';
export const AIMS: { id: Aim; name: string }[] = [{ id: 'halten', name: 'Halten' }, { id: 'zu', name: 'Zunehmen' }, { id: 'ab', name: 'Abnehmen' }, { id: 'muskel', name: 'Muskeln aufbauen' }];
/** G3–G5: kcal je Tag. Abnehmen −250/−500 (S3-Leitlinie Adipositas 2024: 500–600), zunehmen +300/+500 (300–700), Muskeln +300 */
export const SHIFT = { ab: { sanft: -250, mittel: -500 }, zu: { sanft: 300, mittel: 500 }, muskel: { sanft: 300, mittel: 300 } } as const;
export const ALIGN_SOURCES = {
  ab: { name: 'S3-Leitlinie Adipositas 2024 (Patienteninfo ernaehrung.de)', url: 'https://ernaehrung.de/wp-content/uploads/pdf/patinfo/de/patienteninfo-adipositas-uebergewicht.pdf' },
  zu: { name: 'PTA heute: Bei Untergewicht – wie nimmt man gesund zu? (2024)', url: 'https://ptaheute.de/aktuelles/2024/08/26/bei-untergewicht-wie-nimmt-man-gesund-zu' },
  muskel: { name: 'ISSN Position Stand: protein and exercise (2017)', url: 'https://pubmed.ncbi.nlm.nih.gov/28642676/' },
} as const;
/** G5/G6: Eiweiß je kg – beim Abnehmen 1,0 (ernaehrung.de: 0,8–1,0), Muskeln 1,4 (ISSN: 1,4–2,0, unterer Rand) */
export const PROTEIN = { ab: 1, muskel: 1.4 } as const;
export const PACE_WEEK = 0.5; export const PACE_DAYS = 28;
export const PACE_TEXT = 'Dein Gewicht ist in den letzten vier Wochen im Schnitt um mehr als 0,5 kg je Woche gesunken. Bitte mit deiner Praxis besprechen.';
export const REACHED_TEXT = 'Zielgewicht erreicht – ES-zen rechnet jetzt mit „halten“.';

/** Kleinstes Zielgewicht beim Abnehmen: BMI 18,5, auf 0,1 kg aufgerundet */
export const minKg = (cm: number): number => Math.ceil(18.5 * (cm / 100) ** 2 * 10) / 10;
/** Welche Stellungen gelten? Unter 18 und schwanger/stillend keine; BMI unter 18,5 und Ausnahmesituation ohne „abnehmen“ (G10, Z6) */
export function aimsFor(p: Pick<D.Profile, 'base'> & { energy?: EnergySet }, day: string): Aim[] {
  const b = p.base; const kg = weightOn(p, day);
  if (b.birthYear && year(day) - b.birthYear < 18) return [];
  if (p.energy?.pregnant) return [];
  if (inHalt(p, day)) return ['halten'];
  if (kg != null && b.height && bmiOf(kg, b.height) < 18.5) return ['halten', 'zu'];
  return ['halten', 'zu', 'ab', 'muskel'];
}
/** Zielgewicht: ärztlicher Wert geht vor (G7), sonst das eigene */
export const targetKg = (p: { soll?: D.Profile['soll']; energy?: EnergySet }): { kg: number; arzt: boolean } | null => {
  const a = arztOf(p, 'gewicht');
  return a ? { kg: a.v, arzt: true } : p.energy?.kg ? { kg: p.energy.kg, arzt: false } : null;
};
/** G8: am Ziel? Abnehmen: Gewicht ≤ Ziel; zunehmen/Muskeln: Gewicht ≥ Ziel */
export function reachedOf(p: Pick<D.Profile, 'base'> & { soll?: D.Profile['soll']; energy?: EnergySet }, day: string): boolean {
  const a = p.energy?.aim; const t = targetKg(p); const w = weightOn(p, day);
  if (!a || !t || w == null) return false;
  return a === 'ab' ? w <= t.kg + 1e-9 : w >= t.kg - 1e-9;
}
/** Die wirksame Stellung an einem Tag – gesperrte Stellungen und ein erreichtes Ziel rechnen wie „halten“ */
export function aimOf(p: Pick<D.Profile, 'base'> & { soll?: D.Profile['soll']; energy?: EnergySet }, day: string): Aim {
  const a = p.energy?.aim ?? 'halten';
  return aimsFor(p, day).includes(a) && !reachedOf(p, day) ? a : 'halten';
}
export interface Shift { aim: Aim; pace: 'sanft' | 'mittel'; kcal: number; /** beim Abnehmen auf den Grundumsatz begrenzt */ clipped?: true }
export function shiftOf(p: Pick<D.Profile, 'base'> & { soll?: D.Profile['soll']; energy?: EnergySet }, day: string, n?: Need): Shift {
  const aim = aimOf(p, day); const pace = p.energy?.pace === 'mittel' && (aim === 'zu' || aim === 'ab') ? 'mittel' : 'sanft';
  if (aim === 'halten') return { aim, pace, kcal: 0 };
  const kcal = SHIFT[aim][pace];
  return { aim, pace, kcal, ...(n && kcal < 0 && n.total + kcal < n.bmr ? { clipped: true as const } : {}) };
}
/** G7: Was spricht gegen dieses Zielgewicht? null = passt */
export function kgProblem(p: Pick<D.Profile, 'base'>, day: string, aim: Aim, kg: number): string | null {
  const w = weightOn(p, day); const cm = p.base.height;
  if (aim === 'halten') return 'Beim Halten gibt es kein Zielgewicht.';
  if (w == null) return 'Erst ein Gewicht eintragen.';
  if (aim === 'ab') {
    if (cm && kg < minKg(cm)) return `Nie unter BMI 18,5 – bei deiner Größe also mindestens ${de(minKg(cm))} kg.`;
    if (kg >= w) return `Zum Abnehmen liegt das Ziel unter deinem Gewicht (${de(w)} kg).`;
  } else if (kg <= w) return `Zum Zunehmen liegt das Ziel über deinem Gewicht (${de(w)} kg).`;
  return null;
}
/** G10: Sinkt das Gewicht über vier Wochen im Schnitt um mehr als 0,5 kg je Woche? Nur Hinweis, nie Rot, Rad bleibt */
export function paceWarn(p: Pick<D.Profile, 'base'>, today: string): boolean {
  const now = weightOn(p, today); const old = p.base.weights.filter((w) => w.day <= D.addDays(today, -PACE_DAYS)).at(-1);
  if (now == null || !old) return false;
  const weeks = (D.dayDate(today).getTime() - D.dayDate(old.day).getTime()) / (7 * 86_400_000);
  return weeks > 0 && (old.kg - now) / weeks > PACE_WEEK + 1e-9;
}
/** Zeile zu fehlenden Grunddaten (nie raten) */
export const lackText = (l: Lack[]): string => `Für ein Energieziel fehlen noch: ${l.join(', ')}. Du trägst sie unter „Profil und Grunddaten“ ein.`;
/** Eigenes Ziel ändern (E7): nie unter der Untergrenze speichern; `undefined` nimmt es zurück */
export function setEnergy(p: D.Profile, x: Partial<EnergySet>): D.Profile {
  const e = cleanEnergy({ ...p.energy, ...x, changed: Date.now() });
  for (const [k, v] of Object.entries(x)) if (v === undefined && e) delete (e as Record<string, unknown>)[k];
  return { ...p, energy: e && Object.keys(e).some((k) => k !== 'changed') ? e : undefined };
}
