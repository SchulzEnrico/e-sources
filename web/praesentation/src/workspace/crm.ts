/**
 * V334 (Doc P-01 V333, Präsentation 18.12.2026 „Kundenfeedback im CRM“): Kundenfeedback als Kreislauf –
 * B1 Absender (Person mit Kunde), B2 NPS je Kunde und gesamt, B3 „Zurückgemeldet“ mit offenen Schleifen,
 * B4 Themen mit Paarvergleich (2 · 1 · 0 wie F-222) und Rangfolge mit Pfeilen, Eisenhower als zweite Sicht.
 * Alles reine Funktionen auf der Arbeitsfläche; der Reducer ruft `crmEdit` auf.
 */
import type { Feedback, FeedbackTopic, Person, Workspace } from './types';
import { feedbackById, feedbackOf } from './feedback';

export const TOPICS_MAX = 60;
export const TOPIC_NAME_MAX = 80;
export const REPLY_MAX = 4000;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isIso = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const clean = (s: string, max: number) => s.replace(/\s+/g, ' ').trim().slice(0, max);

// ---------- B1: Absender und Kunde ----------

export const personOf = (ws: Workspace, id: string | undefined): Person | undefined => (id ? (ws.persons ?? []).find((p) => p.id === id) : undefined);

/** Kunde einer Meldung: Feld „Kunde“ der Person, sonst ihr Name; ohne Absender `null`. */
export function customerOf(ws: Workspace, f: Feedback): string | null {
  const p = personOf(ws, f.from);
  if (!p) return null;
  return p.customer?.trim() || p.name;
}

/** „Ihre Rückmeldungen (n)“ an der Person – neueste zuerst. */
export const feedbackFrom = (ws: Workspace, personId: string): Feedback[] =>
  feedbackOf(ws)
    .filter((f) => f.from === personId)
    .sort((a, b) => b.at.localeCompare(a.at));

// ---------- B2: NPS ----------

export interface NpsValue {
  /** NPS −100 … +100 (gerundet); `null` ohne Werte */
  nps: number | null;
  n: number;
  promoters: number;
  passives: number;
  detractors: number;
}

/** NPS = Anteil 9–10 minus Anteil 0–6, in Prozentpunkten. */
export function npsOf(scores: readonly number[]): NpsValue {
  const v = scores.filter((x) => Number.isInteger(x) && x >= 0 && x <= 10);
  const promoters = v.filter((x) => x >= 9).length;
  const detractors = v.filter((x) => x <= 6).length;
  const n = v.length;
  return { nps: n ? Math.round(((promoters - detractors) / n) * 100) : null, n, promoters, passives: n - promoters - detractors, detractors };
}

/**
 * V349 (Bestellung P02 12.12. „Vom Opponenten zum Promotor“): Es zählt die **letzte Bewertung je Person** – wer nach
 * einer Rückmeldung erneut bewertet, wird nicht doppelt gezählt, sondern mit seiner neuen Zahl. Meldungen ohne
 * Absender zählen je für sich. Allgemeine Regel für NPS gesamt, je Kunde und je Thema.
 */
export function lastScores(items: readonly Feedback[]): number[] {
  const last = new Map<string, Feedback>();
  const loose: number[] = [];
  for (const f of items) {
    if (f.nps === undefined) continue;
    if (!f.from) {
      loose.push(f.nps);
      continue;
    }
    const o = last.get(f.from);
    if (!o || f.at > o.at || (f.at === o.at && f.id > o.id)) last.set(f.from, f);
  }
  return [...[...last.values()].map((f) => f.nps as number), ...loose];
}

/** V349: Hat sich eine Person mit ihrer letzten Bewertung vom Kritiker (0–6) zum Förderer (9–10) entwickelt? */
export function promoterTurn(items: readonly Feedback[], person: string): { from: number; to: number } | null {
  const own = items.filter((f) => f.from === person && f.nps !== undefined).sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  if (own.length < 2) return null;
  const from = own[own.length - 2].nps as number;
  const to = own[own.length - 1].nps as number;
  return from <= 6 && to >= 9 ? { from, to } : null;
}

/**
 * V350 (Enrico 10:34): Ampel für den NPS gesamt – färbt die Akzente der CRM-Sicht und der Kundenansicht.
 * Schema: 0 und darunter rot (mindestens so viele Kritiker wie Förderer), +1 bis +29 gelb (mehr Förderer, aber noch
 * keine starke Empfehlungsbasis), ab +20 grün (Enrico 10:46; über +20 gilt ein NPS gemeinhin als gut). Ohne Bewertungen gelb.
 */
export type NpsTone = 'bad' | 'mid' | 'good';
export const npsTone = (n: number | null): NpsTone => (n === null ? 'mid' : n <= 0 ? 'bad' : n < 20 ? 'mid' : 'good');

/** V350: NPS-Gruppe einer Bewertung – Förderer (Promotor) 9–10, Neutrale 7–8, Kritiker (Opponent) 0–6. */
export type NpsGroup = 'p' | 'n' | 'k';
export const npsGroup = (n: number): NpsGroup => (n >= 9 ? 'p' : n >= 7 ? 'n' : 'k');
/**
 * V350 (Enrico 11:00): Wechsel der Gruppe zwischen den letzten beiden Bewertungen einer Person (z. B. Kritiker → Förderer
 * „Vom Opponenten zum Promotor“, Förderer → Neutral …). Ohne Gruppenwechsel oder mit weniger als zwei Bewertungen: null.
 */
export function groupTurn(items: readonly Feedback[], person: string): { from: number; to: number; g0: NpsGroup; g1: NpsGroup } | null {
  const own = items.filter((f) => f.from === person && f.nps !== undefined).sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  if (own.length < 2) return null;
  const from = own[own.length - 2].nps as number;
  const to = own[own.length - 1].nps as number;
  const g0 = npsGroup(from);
  const g1 = npsGroup(to);
  return g0 === g1 ? null : { from, to, g0, g1 };
}

/** V350 (Enrico 11:08): Ampel für offene Schleifen – bis 3 grün, 4 bis 8 gelb, ab 9 rot. */
export const loopTone = (n: number): NpsTone => (n <= 3 ? 'good' : n <= 8 ? 'mid' : 'bad');

/** Vorzeichen immer zeigen: „+11“, „0“, „−20“. */
export const npsText = (n: number | null): string => (n === null ? '–' : n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

export interface CustomerRow {
  customer: string;
  persons: Person[];
  items: Feedback[];
  nps: NpsValue;
}

/** Je Kunde (alphabetisch) und gesamt – nur Meldungen mit Absender zählen; im Projekt nur dessen Meldungen. */
export function npsBoard(ws: Workspace, project: string | null = null): { total: NpsValue; customers: CustomerRow[] } {
  const items = feedbackOf(ws).filter((f) => (f.project ?? null) === project);
  const by = new Map<string, CustomerRow>();
  for (const f of items) {
    const c = customerOf(ws, f);
    if (!c) continue;
    const row = by.get(c) ?? { customer: c, persons: [], items: [], nps: npsOf([]) };
    row.items.push(f);
    const p = personOf(ws, f.from)!;
    if (!row.persons.includes(p)) row.persons.push(p);
    by.set(c, row);
  }
  const customers = [...by.values()].map((r) => ({ ...r, nps: npsOf(lastScores(r.items)) })).sort((a, b) => a.customer.localeCompare(b.customer, 'de'));
  const total = npsOf(lastScores(items.filter((f) => f.from)));
  return { total, customers };
}

// ---------- B3: Rückmeldung ----------

/**
 * V350 (Enrico 12.12. 09:50/09:57, Fachbegriff „Closing the loop“): Eine Schleife ist offen, sobald eine Rückmeldung
 * da ist und der Geber noch keine Antwort bekommen hat – sie schließt sich mit „Zurückmelden“. (Vorher V336: erst
 * offen, wenn erledigt oder verworfen.) Bestätigt eine neue Bewertung die Wirkung (7–10), ist sie keine neue Schleife.
 */
export const isOpenLoop = (f: Feedback): boolean => !f.reply && f.state !== 'replied';

/**
 * V336 – eine Regel für „Zurückmelden“ an jeder Stelle (CRM-Sicht und Karte, Leitsatz „gleicher Aufbau“):
 * erlaubt, sobald die Schleife offen ist oder schon zurückgemeldet wurde (dann als Nachtrag) – unabhängig
 * vom Schalter „Bearbeitung“. So geht es auch im Demo-Bereich, wo niemand die Befugnis „Feedback bearbeiten“ hat.
 */
export const canReply = (f: Feedback): boolean => !f.project && (isOpenLoop(f) || f.state === 'replied');

/**
 * V350 (Enrico 11:43): Eine Schleife ist erst geschlossen, wenn der Fall abgeschlossen ist – offen bleibt sie, solange
 * der Geber noch keine Antwort hat (und die Rückmeldung keine Wirkung bestätigt) oder nach der Antwort die
 * Nachbefragung aussteht (Wirkungsprüfung offen). Förderer (9–10) brauchen keine Nachbefragung.
 */
export const openLoops = (ws: Workspace, project: string | null = null): Feedback[] =>
  feedbackOf(ws).filter((f) => (f.project ?? null) === project && ((isOpenLoop(f) && !confirms(ws, f)) || checkOf(ws, f) === 'open'));
/** V350: offene Schleifen, die schon beantwortet sind und nur noch auf die Nachbefragung warten. */
export const waitingLoops = (ws: Workspace, project: string | null = null): Feedback[] => openLoops(ws, project).filter((f) => !!f.reply);

// ---------- V350: Wirkungsprüfung (Erfolgskontrolle durch Nachbefragung) ----------

/** Ein Fall = alle Rückmeldungen derselben Person zum selben Thema, ältste zuerst; jede weitere ist eine neue Runde. */
export function caseChain(ws: Workspace, f: Feedback): Feedback[] {
  if (!f.from || !f.topic) return [f];
  return feedbackOf(ws)
    .filter((g) => g.from === f.from && g.topic === f.topic && !g.project)
    .sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
}
/** Ergebnis der Wirkungsprüfung nach dieser Rückmeldung: offen (wartet auf neue Bewertung), bestätigt (9–10), verbessert (7–8), neue Runde (0–6). */
export type CheckState = 'open' | 'ok' | 'better' | 'again';
export function checkOf(ws: Workspace, f: Feedback): CheckState | null {
  if (!f.reply?.check) return null;
  const chain = caseChain(ws, f);
  const next = chain[chain.indexOf(f) + 1];
  if (!next) return 'open';
  if (next.nps === undefined) return 'open';
  return next.nps >= 9 ? 'ok' : next.nps >= 7 ? 'better' : 'again';
}
/** Schließt diese Rückmeldung eine Wirkungsprüfung positiv ab (7–10)? Dann ist sie keine neue offene Schleife. */
export function confirms(ws: Workspace, f: Feedback): boolean {
  const chain = caseChain(ws, f);
  const prev = chain[chain.indexOf(f) - 1];
  const c = prev ? checkOf(ws, prev) : null;
  return c === 'ok' || c === 'better';
}
/** Laufende Wirkungsprüfungen (zurückgemeldet, neue Bewertung steht aus). */
export const openChecks = (ws: Workspace): Feedback[] => feedbackOf(ws).filter((f) => !f.project && checkOf(ws, f) === 'open');
/** Kurzzeichen des Themas („T1“ aus „T1 Einfacher“), sonst die Platznummer. */
function topicCode(ws: Workspace, id: string): string {
  const i = topicsOf(ws).findIndex((t) => t.id === id);
  const m = /^T\d+/.exec(topicsOf(ws)[i]?.name ?? '');
  return m ? m[0] : `T${i + 1}`;
}
/** Fallnummer und Runde, z. B. { code: 'T1.3', round: 2 }: Thema · Fall (Reihenfolge der Fälle im Thema) · Runde im Fall. */
export function caseLabel(ws: Workspace, f: Feedback): { code: string; round: number } | null {
  if (!f.topic || !f.from) return null;
  const firsts = new Map<string, Feedback>();
  for (const g of feedbackOf(ws).filter((x) => x.topic === f.topic && x.from && !x.project).sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id)))
    if (!firsts.has(g.from!)) firsts.set(g.from!, g);
  const n = [...firsts.keys()].indexOf(f.from) + 1;
  const chain = caseChain(ws, f);
  return { code: `${topicCode(ws, f.topic)}.${n}`, round: chain.indexOf(f) + 1 };
}

// ---------- B4: Themen ----------

export const topicsOf = (ws: Workspace): FeedbackTopic[] => ws.topics ?? [];
export const topicById = (ws: Workspace, id: string | undefined): FeedbackTopic | undefined => (id ? topicsOf(ws).find((t) => t.id === id) : undefined);

/** Ist `a` jünger als `b`? Dann steht das Paar an `a`. Gleich alt: die größere Id. */
const younger = (a: FeedbackTopic, b: FeedbackTopic) => (a.at === b.at ? a.id > b.id : a.at > b.at);

/** Punkte von `a` gegen `b` (2 = a wichtiger, 1 = gleich, 0 = b wichtiger); `undefined` = noch nicht verglichen. */
export function pairOf(ws: Workspace, a: string, b: string): 0 | 1 | 2 | undefined {
  const ta = topicById(ws, a);
  const tb = topicById(ws, b);
  if (!ta || !tb || a === b) return undefined;
  if (younger(ta, tb)) return ta.vs?.[b];
  const v = tb.vs?.[a];
  return v === undefined ? undefined : ((2 - v) as 0 | 1 | 2);
}

/** Fehlende Vergleiche eines Themas (Ids der anderen) – ein neues Thema braucht n−1. */
export const missingPairs = (ws: Workspace, id: string): string[] => topicsOf(ws).filter((t) => t.id !== id && pairOf(ws, id, t.id) === undefined).map((t) => t.id);

export interface TopicRow {
  topic: FeedbackTopic;
  /** Punkte aus allen Vergleichen (fehlende zählen als „gleich“) */
  points: number;
  rank: number;
  /** Rang vor der letzten Runde; `undefined` = neu */
  was?: number;
  /** >0 = gestiegen (Pfeil ↑), <0 = gefallen (↓) */
  move: number;
  items: Feedback[];
  nps: NpsValue;
  missing: number;
}

/** Rangfolge: mehr Punkte zuerst; gleich viele – älteres Thema zuerst (stabile Reihenfolge). */
export function topicRank(ws: Workspace): TopicRow[] {
  const list = topicsOf(ws);
  const all = feedbackOf(ws);
  const rows = list.map((t) => {
    let points = 0;
    let missing = 0;
    for (const o of list) {
      if (o.id === t.id) continue;
      const v = pairOf(ws, t.id, o.id);
      if (v === undefined) missing++;
      points += v ?? 1;
    }
    const items = all.filter((f) => f.topic === t.id);
    return { topic: t, points, rank: 0, move: 0, items, nps: npsOf(lastScores(items)), missing, ...(t.was ? { was: t.was } : {}) };
  });
  rows.sort((a, b) => b.points - a.points || a.topic.at.localeCompare(b.topic.at) || a.topic.id.localeCompare(b.topic.id));
  rows.forEach((r, i) => {
    r.rank = i + 1;
    r.move = r.was ? r.was - r.rank : 0;
  });
  return rows;
}

/** Eisenhower: Themen nach dringend/wichtig (in der Reihenfolge des Rangs). */
export function eisenhower(ws: Workspace): Record<'do' | 'plan' | 'delegate' | 'drop', TopicRow[]> {
  const out: Record<'do' | 'plan' | 'delegate' | 'drop', TopicRow[]> = { do: [], plan: [], delegate: [], drop: [] };
  for (const r of topicRank(ws)) {
    const u = !!r.topic.urgent;
    const i = !!r.topic.important;
    out[u && i ? 'do' : i ? 'plan' : u ? 'delegate' : 'drop'].push(r);
  }
  return out;
}

/** Aktuellen Rang als „vorher“ merken – Beginn einer Vergleichsrunde. */
function snapshot(ws: Workspace): Workspace {
  if (!topicsOf(ws).length) return ws;
  const rank = new Map(topicRank(ws).map((r) => [r.topic.id, r.rank]));
  return { ...ws, topics: topicsOf(ws).map((t) => ({ ...t, was: rank.get(t.id) })) };
}

export type CrmOp =
  | { op: 'from'; id: string; person: string | null }
  | { op: 'nps'; id: string; value: number | null }
  | { op: 'topic'; id: string; topic: string | null }
  | { op: 'reply'; id: string; text: string; by?: string }
  | { op: 'unreply'; id: string; state: Feedback['state']; reply?: Feedback['reply'] }
  | { op: 'topicAdd'; topic: string; name: string }
  | { op: 'topicName'; topic: string; name: string }
  | { op: 'topicRemove'; topic: string }
  | { op: 'topicRestore'; item: FeedbackTopic; index: number; feedback: string[] }
  | { op: 'pair'; a: string; b: string; score: 0 | 1 | 2 }
  | { op: 'round'; topic?: string }
  | { op: 'flags'; topic: string; urgent?: boolean; important?: boolean }
  /** V349: Thema umgesetzt – alle noch nicht zurückgemeldeten Rückmeldungen dazu werden „Erledigt“ (Schleife offen) */
  | { op: 'topicDone'; topic: string };

function patchFb(ws: Workspace, id: string, fn: (f: Feedback) => Feedback, now: Date): Workspace {
  const f = feedbackById(ws, id);
  if (!f) return ws;
  const g = { ...fn(f), changed: now.toISOString() };
  return { ...ws, feedback: feedbackOf(ws).map((x) => (x.id === id ? g : x)) };
}
function without<K extends keyof Feedback>(f: Feedback, k: K): Feedback {
  const g = { ...f };
  delete g[k];
  return g;
}

/** Eine Änderung am Kundenfeedback; unbekannte Ziele lassen den Stand unverändert. */
export function crmEdit(ws: Workspace, o: CrmOp, now = new Date()): Workspace {
  switch (o.op) {
    case 'from':
      if (o.person && !personOf(ws, o.person)) return ws;
      return patchFb(ws, o.id, (f) => (o.person ? { ...f, from: o.person } : without(f, 'from')), now);
    case 'nps':
      if (o.value !== null && !(Number.isInteger(o.value) && o.value >= 0 && o.value <= 10)) return ws;
      return patchFb(ws, o.id, (f) => (o.value === null ? without(f, 'nps') : { ...f, nps: o.value }), now);
    case 'topic':
      if (o.topic && !topicById(ws, o.topic)) return ws;
      return patchFb(ws, o.id, (f) => (o.topic ? { ...f, topic: o.topic } : without(f, 'topic')), now);
    case 'reply': {
      const text = o.text.trim().slice(0, REPLY_MAX);
      if (!text) return ws;
      const at = now.toISOString();
      // V350: Wer nicht Förderer war (0–8), bekommt nach dem Zurückmelden eine Wirkungsprüfung
      return patchFb(ws, o.id, (f) => ({ ...f, reply: { text, at, ...(f.nps !== undefined && f.nps <= 8 ? { check: true as const } : {}) }, state: 'replied', marks: [...(f.marks ?? []), { at, kind: 'state', text: 'Zurückgemeldet', ...(o.by ? { by: o.by } : {}) }] }), now);
    }
    case 'unreply':
      return patchFb(ws, o.id, (f) => {
        const g = without(f, 'reply');
        return { ...g, state: o.state, ...(o.reply ? { reply: o.reply } : {}) };
      }, now);
    case 'topicAdd': {
      const name = clean(o.name, TOPIC_NAME_MAX);
      if (!name || topicsOf(ws).length >= TOPICS_MAX || topicById(ws, o.topic)) return ws;
      const s = snapshot(ws);
      return { ...s, topics: [...topicsOf(s), { id: o.topic, name, at: now.toISOString() }] };
    }
    case 'topicName': {
      const name = clean(o.name, TOPIC_NAME_MAX);
      if (!name || !topicById(ws, o.topic)) return ws;
      return { ...ws, topics: topicsOf(ws).map((t) => (t.id === o.topic ? { ...t, name } : t)) };
    }
    case 'topicRemove': {
      if (!topicById(ws, o.topic)) return ws;
      const topics = topicsOf(ws)
        .filter((t) => t.id !== o.topic)
        .map((t) => {
          if (!t.vs || !(o.topic in t.vs)) return t;
          const vs = { ...t.vs };
          delete vs[o.topic];
          return Object.keys(vs).length ? { ...t, vs } : without2(t);
        });
      const feedback = feedbackOf(ws).map((f) => (f.topic === o.topic ? without(f, 'topic') : f));
      return withTopics({ ...ws, ...(feedbackOf(ws).length ? { feedback } : {}) }, topics);
    }
    case 'topicRestore': {
      if (topicById(ws, o.item.id)) return ws;
      const list = [...topicsOf(ws)];
      list.splice(Math.min(o.index, list.length), 0, o.item);
      const ids = new Set(o.feedback);
      return { ...ws, topics: list, ...(feedbackOf(ws).length ? { feedback: feedbackOf(ws).map((f) => (ids.has(f.id) && !f.topic ? { ...f, topic: o.item.id } : f)) } : {}) };
    }
    case 'pair': {
      const ta = topicById(ws, o.a);
      const tb = topicById(ws, o.b);
      if (!ta || !tb || o.a === o.b || ![0, 1, 2].includes(o.score)) return ws;
      const [holder, other, v] = younger(ta, tb) ? [ta, tb.id, o.score] : [tb, ta.id, (2 - o.score) as 0 | 1 | 2];
      return { ...ws, topics: topicsOf(ws).map((t) => (t.id === holder.id ? { ...t, vs: { ...(t.vs ?? {}), [other]: v } } : t)) };
    }
    case 'round':
      return snapshot(ws);
    case 'topicDone': {
      if (!topicById(ws, o.topic)) return ws;
      const at = now.toISOString();
      const feedback = feedbackOf(ws).map((f) =>
        // V350 (P03 09:45): nur wer noch keine Rückmeldung erhalten hat – Zurückgemeldete bleiben geschlossen
        f.topic === o.topic && f.state !== 'replied' && f.state !== 'done' && !f.reply
          ? { ...f, state: 'done' as const, changed: at, marks: [...(f.marks ?? []), { at, kind: 'state' as const, text: 'Erledigt – Thema umgesetzt' }] }
          : f,
      );
      return { ...ws, ...(feedbackOf(ws).length ? { feedback } : {}), topics: topicsOf(ws).map((t) => (t.id === o.topic ? { ...t, done: true } : t)) };
    }
    case 'flags':
      return {
        ...ws,
        topics: topicsOf(ws).map((t) => {
          if (t.id !== o.topic) return t;
          const g = { ...t, ...(o.urgent !== undefined ? { urgent: o.urgent } : {}), ...(o.important !== undefined ? { important: o.important } : {}) };
          if (!g.urgent) delete g.urgent;
          if (!g.important) delete g.important;
          return g;
        }),
      };
  }
}
function without2(t: FeedbackTopic): FeedbackTopic {
  const g = { ...t };
  delete g.vs;
  return g;
}
function withTopics(ws: Workspace, topics: FeedbackTopic[]): Workspace {
  if (topics.length) return { ...ws, topics };
  const g = { ...ws };
  delete g.topics;
  return g;
}

/** Themen aus dem gespeicherten Stand – Paare nur auf vorhandene Themen. */
export function parseTopics(v: unknown): FeedbackTopic[] {
  if (!Array.isArray(v)) return [];
  const out: FeedbackTopic[] = [];
  for (const r of v) {
    if (out.length >= TOPICS_MAX) break;
    if (!isObj(r) || typeof r.id !== 'string' || !r.id || out.some((t) => t.id === r.id) || !isIso(r.at)) continue;
    const name = typeof r.name === 'string' ? clean(r.name, TOPIC_NAME_MAX) : '';
    if (!name) continue;
    const t: FeedbackTopic = { id: r.id, name, at: r.at };
    if (isObj(r.vs)) {
      const vs: Record<string, 0 | 1 | 2> = {};
      for (const [k, x] of Object.entries(r.vs)) if (x === 0 || x === 1 || x === 2) vs[k] = x;
      if (Object.keys(vs).length) t.vs = vs;
    }
    if (typeof r.was === 'number' && Number.isInteger(r.was) && r.was >= 1 && r.was <= TOPICS_MAX) t.was = r.was;
    if (r.urgent === true) t.urgent = true;
    if (r.important === true) t.important = true;
    if (r.done === true) t.done = true;
    out.push(t);
  }
  const ids = new Set(out.map((t) => t.id));
  return out.map((t) => {
    if (!t.vs) return t;
    const vs = Object.fromEntries(Object.entries(t.vs).filter(([k]) => ids.has(k) && k !== t.id)) as Record<string, 0 | 1 | 2>;
    return Object.keys(vs).length ? { ...t, vs } : without2(t);
  });
}
