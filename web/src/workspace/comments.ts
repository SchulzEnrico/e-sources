/**
 * V122 (F-231 K7, Entscheidung T5): Kommentare wie bei Trello – als Eintrag der Spur der Art „comment“ (ein Verlauf,
 * filterbar: nur Kommentare oder „Alles“ = Spur und Kommentare zusammen). Autor = Profilname, Zeit, bearbeiten,
 * löschen (Rückgängig am Ort beim Aufrufer), @Person erwähnt eine Person aus der Personenliste.
 * Trello-Kommentare (commentCard) gehen darin auf und beim Export zurück (`ref` = Id der Trello-Aktion).
 */
import type { Note, NoteEvent, Person, Workspace } from './types';
import { COMMENTS_MAX, cleanPersonTimes, noteById, trimTrail } from './notes';
import { newId } from './workspace';
import { meId, personsWithClaude } from './persons';

export const COMMENT_MAX = 5000;
export { COMMENTS_MAX };

export const commentsOf = (n: Pick<Note, 'trail'> | undefined): NoteEvent[] => (n?.trail ?? []).filter((e) => e.what === 'comment');

function withNote(ws: Workspace, id: string, fn: (n: Note) => Note): Workspace {
  let hit = false;
  const notes = (ws.notes ?? []).map((n) => (n.id === id ? ((hit = true), fn(n)) : n));
  return hit ? { ...ws, notes } : ws;
}

/** Kommentar anlegen; leerer Text ändert nichts. */
export function addComment(ws: Workspace, noteId: string, text: string, act: { by?: string; now?: number; cid?: string; ref?: string; as?: string } = {}): { ws: Workspace; cid: string } | null {
  const t = text.trim().slice(0, COMMENT_MAX);
  if (!t || !noteById(ws, noteId)) return null;
  const cid = act.cid ?? newId();
  const at = act.now ?? Date.now();
  // V304 (C3, G2): wer schreibt, hat gelesen (Person-Id; ohne Angabe „ich“). Trello-Kommentare (ref) bleiben ohne Feld = gelesen.
  const seen = act.ref ? undefined : { [act.as ?? meId(ws)]: at };
  const ev: NoteEvent = { at, what: 'comment', id: cid, text: t, ...(act.by ? { by: act.by } : {}), ...(act.ref ? { ref: act.ref } : {}), ...(seen ? { seen } : {}) };
  return { ws: withNote(ws, noteId, (n) => ({ ...n, trail: trimTrail([...n.trail, ev]), changed: at })), cid };
}

/** Kommentar ändern (Zeitpunkt bleibt, `edited` = jetzt); leerer Text = unverändert. */
export function editComment(ws: Workspace, noteId: string, cid: string, text: string, now = Date.now()): Workspace {
  const t = text.trim().slice(0, COMMENT_MAX);
  if (!t) return ws;
  return withNote(ws, noteId, (n) => ({
    ...n,
    trail: n.trail.map((e) => (e.what === 'comment' && e.id === cid && e.text !== t ? { ...e, text: t, edited: now } : e)),
  }));
}

/** Kommentar löschen. */
export function deleteComment(ws: Workspace, noteId: string, cid: string): Workspace {
  return withNote(ws, noteId, (n) => ({ ...n, trail: n.trail.filter((e) => !(e.what === 'comment' && e.id === cid)) }));
}

/** Kommentar wieder einsetzen (Rückgängig nach Löschen) – an seiner Stelle in der Zeitfolge. */
export function putComment(ws: Workspace, noteId: string, ev: NoteEvent): Workspace {
  if (ev.what !== 'comment' || !ev.id) return ws;
  return withNote(ws, noteId, (n) => (n.trail.some((e) => e.id === ev.id) ? n : { ...n, trail: trimTrail([...n.trail, ev].sort((a, b) => a.at - b.at)) }));
}

/** Teile eines Kommentars: Text und erwähnte Personen (@Name, längster Name zuerst, Groß/Klein egal). */
export function splitMentions(ws: Workspace, text: string): { text: string; person?: Person }[] {
  // V304 (C4): „@Claude“ geht immer, auch bevor Claude gespeichert ist
  const persons = [...personsWithClaude(ws)].filter((p) => p.name.trim()).sort((a, b) => b.name.length - a.name.length);
  const out: { text: string; person?: Person }[] = [];
  let buf = '';
  let i = 0;
  while (i < text.length) {
    if (text[i] === '@' && (i === 0 || /\s|[(,;]/.test(text[i - 1]))) {
      const rest = text.slice(i + 1).toLocaleLowerCase('de');
      const p = persons.find((x) => rest.startsWith(x.name.toLocaleLowerCase('de')) && !/[\p{L}\p{N}]/u.test(rest[x.name.length] ?? ''));
      if (p) {
        if (buf) out.push({ text: buf });
        buf = '';
        out.push({ text: text.slice(i, i + 1 + p.name.length), person: p });
        i += 1 + p.name.length;
        continue;
      }
    }
    buf += text[i++];
  }
  if (buf) out.push({ text: buf });
  return out;
}

/** Erwähnte Personen (ohne Doppelte). */
export const mentionsIn = (ws: Workspace, text: string): Person[] => [...new Map(splitMentions(ws, text).flatMap((x) => (x.person ? [[x.person.id, x.person] as const] : []))).values()];

/** Verlauf zum Anzeigen, neueste zuerst: nur Kommentare oder alles (Spur und Kommentare). */
export const activityOf = (n: Pick<Note, 'trail'> | undefined, all: boolean): NoteEvent[] => [...(all ? (n?.trail ?? []) : commentsOf(n))].reverse();

// ---------------------------------------------------------------- V304 (Doc V303 C3/C5): gelesen und erledigt je Person

export { cleanPersonTimes };

/** Zwei Karten vereinigen (jeweils der spätere Zeitpunkt). */
export function mergePersonTimes(a?: Record<string, number>, b?: Record<string, number>): Record<string, number> | undefined {
  if (!a) return b;
  if (!b) return a;
  const out = { ...a };
  for (const [k, t] of Object.entries(b)) out[k] = Math.max(out[k] ?? 0, t);
  return out;
}

/** Hat die Person den Kommentar gelesen? Ohne Feld (alter Stand) = gelesen. */
export const isSeenBy = (c: NoteEvent, person: string): boolean => !c.seen || !!c.seen[person] || !!c.done?.[person];
/** Hat die Person die Erwähnung erledigt? */
export const isDoneBy = (c: NoteEvent, person: string): boolean => !!c.done?.[person];

/** Alle Kommentare einer Aufgabe als gelesen von `person` markieren (Öffnen der Aufgabe). Nichts Neues = derselbe Stand. */
export function markCommentsSeen(ws: Workspace, noteId: string, person: string, now = Date.now()): Workspace {
  const n = noteById(ws, noteId);
  if (!n || !commentsOf(n).some((c) => c.seen && !c.seen[person])) return ws;
  return withNote(ws, noteId, (x) => ({ ...x, trail: x.trail.map((e) => (e.what === 'comment' && e.seen && !e.seen[person] ? { ...e, seen: { ...e.seen, [person]: now } } : e)) }));
}

/** Einen Kommentar gelesen bzw. ungelesen setzen. */
export function setCommentSeen(ws: Workspace, noteId: string, cid: string, person: string, on: boolean, now = Date.now()): Workspace {
  return withNote(ws, noteId, (x) => ({
    ...x,
    trail: x.trail.map((e) => {
      if (e.what !== 'comment' || e.id !== cid) return e;
      const seen = { ...(e.seen ?? {}) };
      if (on) seen[person] = seen[person] ?? now;
      else delete seen[person];
      return { ...e, seen };
    }),
  }));
}

/** Erwähnung erledigt bzw. wieder offen (erledigt heißt auch gelesen). */
export function setCommentDone(ws: Workspace, noteId: string, cid: string, person: string, on: boolean, now = Date.now()): Workspace {
  return withNote(ws, noteId, (x) => ({
    ...x,
    trail: x.trail.map((e) => {
      if (e.what !== 'comment' || e.id !== cid) return e;
      const done = { ...(e.done ?? {}) };
      if (on) done[person] = now;
      else delete done[person];
      const { done: _d, ...rest } = e; // eslint-disable-line @typescript-eslint/no-unused-vars
      const seen = on ? { ...(e.seen ?? {}), [person]: e.seen?.[person] ?? now } : e.seen;
      return { ...rest, ...(seen ? { seen } : {}), ...(Object.keys(done).length ? { done } : {}) };
    }),
  }));
}

/** Eine Erwähnung an eine Person: Aufgabe, Kommentar und Stand. */
export interface Mention {
  note: string;
  title: string;
  cid: string;
  by: string;
  at: number;
  text: string;
  seen: boolean;
  done: boolean;
}

/** Alle Erwähnungen einer Person (ohne `own` nicht die selbst geschriebenen), neueste zuerst. `name` = Profilname bei „ich“. */
export function mentionsFor(ws: Workspace, person: string, o: { name?: string; open?: boolean; own?: boolean; note?: string } = {}): Mention[] {
  const out: Mention[] = [];
  const meOf = meId(ws);
  // eigener Name: Profilname bei „ich“, sonst der Name der Person (z. B. „Claude“) – eigene Kommentare zählen nicht
  const nm = (o.name ?? personsWithClaude(ws).find((p) => p.id === person)?.name ?? '').trim().toLocaleLowerCase('de');
  for (const n of ws.notes ?? []) {
    if (o.note && n.id !== o.note) continue;
    for (const c of commentsOf(n)) {
      const by = c.by ?? '';
      // V304 (Enrico 10:17): mit `own` zählt auch, was ich mir selbst geschrieben habe (Erinnerung, bis erledigt)
      if (!o.own && nm && by.trim().toLocaleLowerCase('de') === nm) continue;
      // V308: „@ich“ (Person mit `me`) zählt nur für mich selbst – vorher landete Enricos „@Enrico“ auch bei Claude
      const hit = mentionsIn(ws, c.text ?? '').some((p) => p.id === person || (!!nm && ((p.me && person === meOf) || p.name.trim().toLocaleLowerCase('de') === nm)));
      if (!hit) continue;
      const m: Mention = { note: n.id, title: (n.title || n.text.split('\n')[0] || '').replace(/^#+\s*/, '').trim(), cid: c.id!, by, at: c.at, text: (c.text ?? '').replace(/\s+/g, ' ').trim(), seen: isSeenBy(c, person), done: isDoneBy(c, person) };
      if (o.open && m.done) continue;
      out.push(m);
    }
  }
  return out.sort((a, b) => b.at - a.at);
}

// ---------------------------------------------------------------- V306 (Enrico 11:45): Namensvorschläge hinter „@“

/** Angefangene Erwähnung vor der Schreibmarke: „@“ am Zeilen- oder Wortanfang, danach bis zu 60 Zeichen ohne Zeilenumbruch. */
export function mentionQuery(text: string, caret: number): { start: number; q: string } | null {
  const pre = text.slice(0, caret);
  const at = pre.lastIndexOf('@');
  if (at < 0 || (at > 0 && !/\s/.test(pre[at - 1]))) return null;
  const q = pre.slice(at + 1);
  if (q.length > 60 || /[\n@]/.test(q) || /\s{2}/.test(q)) return null;
  return { start: at, q };
}

/** Passende Personen: Name beginnt mit der Eingabe, sonst ein Wort im Namen; höchstens `max`. Leere Eingabe = alle. */
export function mentionMatches<P extends { name: string }>(persons: P[], q: string, max = 8): P[] {
  const k = q.trim().toLocaleLowerCase('de');
  const named = persons.filter((p) => p.name.trim());
  if (!k) return named.slice(0, max);
  const lc = (p: P) => p.name.trim().toLocaleLowerCase('de');
  const first = named.filter((p) => lc(p).startsWith(k));
  const word = named.filter((p) => !first.includes(p) && lc(p).split(/\s+/).some((w) => w.startsWith(k)));
  const hit = [...first, ...word];
  // Ganz ausgeschrieben und eindeutig: keine Liste mehr nötig
  if (hit.length === 1 && lc(hit[0]) === k && !/\s$/.test(q)) return [];
  return hit.slice(0, max);
}

/** Übernehmen: „@Eingabe“ durch „@Name “ ersetzen; liefert neuen Text und Schreibmarke. */
export function applyMention(text: string, caret: number, start: number, name: string): { text: string; caret: number } {
  const ins = `@${name} `;
  const rest = text.slice(caret).replace(/^ /, '');
  return { text: text.slice(0, start) + ins + rest, caret: start + ins.length };
}
