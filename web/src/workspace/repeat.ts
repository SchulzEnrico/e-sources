/**
 * V287 (F-271, Vorschlag Claude – Tasks): Wiederkehrende Aufgaben wie in Todoist oder Things.
 * Eine Notiz mit „fällig am“ kann sich wiederholen: täglich, an Arbeitstagen (Mo–Fr), wöchentlich, monatlich
 * oder jährlich. Wird sie erledigt, bleibt sie offen und „fällig“ rückt auf den nächsten Termin nach heute;
 * „nicht beginnen vor“ rückt um denselben Abstand mit, abgehakte Punkte im Text („- [x]“) werden wieder offen.
 * So bleibt eine Routine eine einzige Notiz mit ihrer Spur – keine Flut von Kopien (die gibt es weiter über die
 * Zeitplan-Regel „Karte aus Vorlage anlegen“).
 */
import type { Note, NoteRepeat } from './types';

export const NOTE_REPEATS: readonly NoteRepeat[] = ['day', 'workday', 'week', 'month', 'year'];

export const isRepeat = (v: unknown): v is NoteRepeat => typeof v === 'string' && (NOTE_REPEATS as readonly string[]).includes(v);

const toDate = (day: string) => new Date(`${day}T12:00:00Z`);
const toDay = (d: Date) => d.toISOString().slice(0, 10);

/** Ein Schritt weiter. Monat/Jahr: gleicher Tag, in kürzeren Monaten der letzte (31.01. → 28.02.); `base` = gewünschter Tag im Monat. */
function step(day: string, r: NoteRepeat, base: number): string {
  const d = toDate(day);
  if (r === 'day') d.setUTCDate(d.getUTCDate() + 1);
  else if (r === 'week') d.setUTCDate(d.getUTCDate() + 7);
  else if (r === 'workday') {
    do d.setUTCDate(d.getUTCDate() + 1);
    while (d.getUTCDay() === 0 || d.getUTCDay() === 6);
  } else {
    const y = d.getUTCFullYear() + (r === 'year' ? 1 : 0);
    const m = d.getUTCMonth() + (r === 'month' ? 1 : 0);
    const last = new Date(Date.UTC(y, m + 1, 0, 12)).getUTCDate();
    return toDay(new Date(Date.UTC(y, m, Math.min(base, last), 12)));
  }
  return toDay(d);
}

/**
 * Nächster Termin: mindestens ein Schritt ab „fällig“; liegt er dann noch nicht nach heute (überfällig erledigt),
 * weiter bis nach heute – verpasste Termine werden übersprungen, nicht nachgeholt.
 */
export function nextDue(due: string, r: NoteRepeat, today: string): string {
  const base = Number(due.slice(8, 10));
  let d = step(due, r, base);
  for (let i = 0; d <= today && i < 4000; i++) d = step(d, r, base);
  return d;
}

/**
 * V290 (F-271, Vorschlag Claude): Die späteren Termine einer Wiederholung – Schritt für Schritt ab „fällig“ (der
 * Termin selbst gehört nicht dazu), nur die im Zeitraum `from`…`to`, höchstens `max`. Für Kalender und Vorschau.
 */
export function dueSeries(due: string, r: NoteRepeat, from: string, to: string, max = 400): string[] {
  const base = Number(due.slice(8, 10));
  const out: string[] = [];
  let d = step(due, r, base);
  for (let i = 0; d <= to && out.length < max && i < 4000; i++, d = step(d, r, base)) if (d >= from) out.push(d);
  return out;
}

const dayDiff = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86400000);
const shift = (day: string, n: number) => {
  const d = toDate(day);
  d.setUTCDate(d.getUTCDate() + n);
  return toDay(d);
};

/** Abgehakte Punkte im Text wieder offen („- [x] …“ → „- [ ] …“). */
export const reopenChecks = (text: string) => text.replace(/^(\s*[-*+]\s+\[)[xX](\])/gm, '$1 $2');

/** Wiederholt sich die Notiz beim Erledigen? */
export const repeats = (n: Pick<Note, 'repeat' | 'due'>): boolean => !!n.repeat && !!n.due;

/**
 * A526 (F-271): Geht die Serie nach dem Erledigen weiter? Liegt der nächste Termin hinter dem Ende („bis“), ist die
 * Aufgabe mit diesem Erledigen fertig wie jede andere.
 */
export const goesOn = (n: Pick<Note, 'repeat' | 'due' | 'repeatEnd'>, today: string): boolean =>
  !!n.repeat && !!n.due && (!n.repeatEnd || nextDue(n.due, n.repeat, today) <= n.repeatEnd);

/** Die Notiz nach dem Erledigen einer Wiederholung: offen, neuer Termin, Punkte wieder offen. */
export function repeatNote(n: Note, today: string): Note {
  if (!n.repeat || !n.due) return n;
  const due = nextDue(n.due, n.repeat, today);
  const out: Note = { ...n, state: 'open', due, text: reopenChecks(n.text) };
  const gap = dayDiff(n.due, due);
  if (n.notBefore) out.notBefore = shift(n.notBefore, gap);
  // eine einmalige Erinnerung gehörte zum alten Termin – sie rückt mit (eine eigene Wiederholung läuft selbst weiter)
  if (n.remind && !n.remind.repeat) {
    const at = new Date(Date.parse(n.remind.at) + gap * 86400000);
    if (!Number.isNaN(at.getTime())) out.remind = { at: at.toISOString() };
  }
  delete out.waitReason;
  return out;
}
