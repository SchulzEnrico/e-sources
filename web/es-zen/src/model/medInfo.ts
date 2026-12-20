/**
 * A410 (F-282, Doc A409b W1–W4, Enrico 20.12. 07:58 „ein Feld, dass die Wirkung beschreibt und eines was die Indikation angeht … Historien der
 * einzelnen Angabe … durch Komma getrennt … wie es geholfen hat, oder ob es sogar bei etwas anderem hilft“, 08:25 „vergiss Wirkung, Indikation …
 * nicht“): drei Listen je Mittel (Plan-Mittel und eigene Kachel) – Indikation (mit Quelle), Wirkung (eigene Worte), „Hilft auch bei“.
 * Jede Angabe hat ein „seit“; entfernt bekommt sie ein „bis“ und bleibt im Verlauf. Am selben Tag Angelegtes verschwindet beim Entfernen ganz.
 * `fuer` (Text der aktuellen Indikation) und `tags` (aktuelles „Hilft auch bei“) bleiben mitgeführt – Bericht, Tabellen, Suche und Kacheln lesen sie.
 * Schutzregel A362/A380: ES-zen schreibt hier nie selbst etwas hinein – nur, was eingetragen wird, die Indikation immer mit Quelle.
 */
export type InfoSrc = 'packung' | 'beipack' | 'praxis' | 'selbst';
export interface InfoItem { text: string; /** seit (Tag); leer = vor dem Verlauf (aus „Wofür“ übernommen) */ from: string; /** bis (Tag), dann nicht mehr aktuell */ to?: string; src?: InfoSrc }
export interface InfoLists { ind?: InfoItem[]; eff?: InfoItem[]; also?: InfoItem[] }
export type InfoKey = keyof InfoLists;
export const INFO_KEYS: InfoKey[] = ['ind', 'eff', 'also'];
export const INFO_LABEL: Record<InfoKey, string> = { ind: 'Indikation', eff: 'Wirkung', also: 'Hilft auch bei' };
export const INFO_HINT: Record<InfoKey, string> = {
  ind: 'wofür das Mittel ist – so, wie es auf Packung, Beipackzettel oder bei der Praxis steht',
  eff: 'wie es bei dir wirkt, in deinen Worten (z. B. beruhigend, macht müde)',
  also: 'wobei es dir sonst noch hilft, in deinen Worten',
};
export const INFO_TEXT_MAX = 120;
export const INFO_ITEMS_MAX = 40;
export interface InfoHas { lists?: InfoLists; fuer?: { text: string; src: InfoSrc }; tags?: string[] }

const SRCS: InfoSrc[] = ['packung', 'beipack', 'praxis', 'selbst'];
const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
const key = (t: string) => t.trim().toLocaleLowerCase('de');

/** Komma, Semikolon oder Zeilenumbruch trennen; jede Angabe einmal */
export function splitList(s: string): string[] {
  const seen = new Set<string>(); const out: string[] = [];
  for (const raw of s.split(/[,;\n]/)) { const t = raw.trim().slice(0, INFO_TEXT_MAX); if (!t || seen.has(key(t))) continue; seen.add(key(t)); out.push(t); }
  return out;
}
export const nowOf = (l: InfoItem[]): InfoItem[] => l.filter((i) => !i.to);
export const nowText = (l: InfoItem[]): string => nowOf(l).map((i) => i.text).join(', ');

/** Listen eines Mittels; ohne Verlauf aus „Wofür“ und „Hilft mir bei“ abgeleitet (seit unbekannt) */
export function listsOf(x: InfoHas): Required<InfoLists> {
  return {
    ind: x.lists?.ind ?? (x.fuer ? splitList(x.fuer.text).map((text) => ({ text, from: '', src: x.fuer!.src })) : []),
    eff: x.lists?.eff ?? [],
    also: x.lists?.also ?? (x.tags ?? []).map((text) => ({ text, from: '' })),
  };
}

/**
 * Neue aktuelle Angaben setzen: Gebliebenes bleibt mit seinem „seit“ und seiner Quelle, Neues bekommt heute und `src`,
 * Weggelassenes bekommt „bis heute“ – nur am selben Tag Angelegtes fällt ganz weg (Tippfehler sollen keinen Verlauf machen).
 */
export function setList(prev: InfoItem[], texts: string[], today: string, src?: InfoSrc): InfoItem[] {
  const want = new Map(texts.map((t) => [key(t), t.trim().slice(0, INFO_TEXT_MAX)] as const));
  const out: InfoItem[] = [];
  for (const i of prev) {
    if (i.to) { out.push(i); continue; }
    if (want.has(key(i.text))) { out.push(i); want.delete(key(i.text)); continue; }
    if (i.from === today) continue;
    out.push({ ...i, to: today });
  }
  for (const text of want.values()) if (text) out.push({ text, from: today, ...(src ? { src } : {}) });
  return out.slice(-INFO_ITEMS_MAX);
}

/** Listen speichern und `fuer`/`tags` als aktuellen Stand mitführen */
export function withLists<T extends InfoHas>(x: T, l: Required<InfoLists>): T {
  const { lists: _l, fuer: _f, tags: _t, ...rest } = x;
  const ind = nowOf(l.ind); const also = nowOf(l.also).map((i) => i.text.slice(0, 30));
  const lists: InfoLists = {}; for (const k of INFO_KEYS) if (l[k].length) lists[k] = l[k];
  return {
    ...rest,
    ...(Object.keys(lists).length ? { lists } : {}),
    ...(ind.length ? { fuer: { text: ind.map((i) => i.text).join(', ').slice(0, 600), src: ind.find((i) => i.src)?.src ?? 'selbst' } } : {}),
    ...(also.length ? { tags: also.slice(0, 12) } : {}),
  } as T;
}

/** Gleicher Inhalt? (für „Änderungen übernehmen“) */
export const sameLists = (a: Required<InfoLists>, b: Required<InfoLists>): boolean => INFO_KEYS.every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]));

export function cleanLists(x: unknown): InfoLists | undefined {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return undefined;
  const o = x as Record<string, unknown>; const out: InfoLists = {};
  for (const k of INFO_KEYS) {
    const l = (Array.isArray(o[k]) ? (o[k] as unknown[]) : []).flatMap((i): InfoItem[] => {
      if (!i || typeof i !== 'object') return [];
      const r = i as Record<string, unknown>; const text = typeof r.text === 'string' ? r.text.trim().slice(0, INFO_TEXT_MAX) : '';
      if (!text) return [];
      const from = isDay(r.from) ? r.from : ''; const to = isDay(r.to) && r.to >= from ? r.to : undefined;
      const src = k === 'ind' && SRCS.includes(r.src as InfoSrc) ? (r.src as InfoSrc) : undefined;
      return [{ text, from, ...(to ? { to } : {}), ...(src ? { src } : {}) }];
    }).slice(-INFO_ITEMS_MAX);
    if (l.length) out[k] = l;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Heute als Tag (Ortszeit) */
export const todayKey = (d = new Date()): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/**
 * Bisherige Eingaben („Wofür“ im Stift und im Plan, „Hilft mir bei“) schreiben weiter nur `fuer`/`tags`. Gibt es schon Listen,
 * zieht diese Funktion sie nach – Gleiches bleibt mit seinem „seit“, Neues ab heute, Weggelassenes bekommt „bis heute“.
 */
export function syncInfo<T extends InfoHas>(x: T, today = todayKey()): T {
  if (!x.lists) return x;
  const l = listsOf(x);
  const ind = key(x.fuer?.text ?? '') === key(nowText(l.ind)) ? l.ind : setList(l.ind, splitList(x.fuer?.text ?? ''), today, x.fuer?.src);
  const tagsNow = nowOf(l.also).map((i) => key(i.text.slice(0, 30))).join('|');
  const also = (x.tags ?? []).map(key).join('|') === tagsNow ? l.also : setList(l.also, x.tags ?? [], today);
  return withLists(x, { ...l, ind, also });
}
