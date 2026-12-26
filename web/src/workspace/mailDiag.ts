/**
 * V314 (Prüfpunkte 12/13, Enrico 14:53 „Es ist sogar diese Notiz fällig“ – bei Claude nicht nachstellbar): **Lage der
 * Aufgaben im Briefkasten** (allgemeine Regel „Claude sieht, was die App sieht“). Nur in `an-Claude.json` steht neben
 * den offenen Erwähnungen ein Block `lage`: welche offenen Notizen mit Termin es gibt, in welchen Sheets sie liegen, ob
 * „Alle Aufgaben“ sie zeigt und – wenn nicht – warum (Feierabend, kein Sheet, nur „nicht in Alle Aufgaben“ …).
 * So muss Enrico nichts beschreiben, und Claude findet die Ursache ohne Rückfrage. Keine Zeitstempel im Block –
 * die Datei wird nur neu geschrieben, wenn sich etwas ändert. Reine Funktion (mit Test).
 */
import type { Note, Workspace } from './types';
import { dayOf, idsIn, notesOf, titleOf, viewsOf } from './notes';
import { isOpenTask, isTaskSheet, projectLive, taskList, type TaskShow } from './taskDesk';
import { isOff, offFilter, shownWs, spaceById, spaceOfNote } from './afterWork';
import { planState } from './plan';
import { dayBoardsOf } from './dayBoards';
import { PRUEFLISTE, pruefId } from './pruefliste';

/** Höchstens so viele Notizen im Block (die nächsten Termine zuerst). */
export const DIAG_MAX = 40;

export interface DiagTask {
  id: string;
  titel: string;
  faellig: string;
  zustand: string;
  sheets: string[];
  space?: string;
  /** zeigt „Alle Aufgaben“ sie in dieser Stellung (mit Feierabend so, wie die App ihn gerade anwendet)? */
  sichtbar: boolean;
  /** Grund, wenn nicht sichtbar */
  grund?: string;
}

export interface Diag {
  heute: string;
  feierabend: boolean;
  stellung: TaskShow;
  zahl: { offenMitTermin: number; inAlleAufgaben: number; mitTerminAlle: number; terminNurImEntwurf: number };
  /** Notizen, deren Termin nur im ungespeicherten Entwurf steht, und erledigte mit Termin heute (Titel) */
  nurEntwurf?: string[];
  erledigtHeute?: string[];
  aufgaben: DiagTask[];
  /** V323: Sheets mit Plan oder Tagesboards – ob ein Plan übernommen wurde und welche Tagesboards entstanden */
  plaene?: DiagPlan[];
  /** V328: Prüfliste im Stand – Zahl der Punkte, fehlende (als Bereiche „203–208“) und am Stand als gelöscht vermerkte. */
  pruef?: { punkte: number; imStand: number; fehlen?: string; weg?: string };
  /** Aufgaben, an denen gerade Erwähnungen offen sind – mit Entwurf, Zustand und Erinnerung (worüber Enrico schreibt) */
  erwaehnt?: DiagSeen[];
}

export interface DiagPlan {
  sheet: string;
  tagesboard: boolean;
  /** Plan: Zeitraum, Art, Stand („im Plan / hinterher“), zuletzt nachgeführt */
  plan?: { von: string; bis: string; modus: string; aufgaben: number; erledigt: number; heute: number; hinterher: number; nachgefuehrt?: string };
  /** vorhandene Tagesboards (Name, Karten, davon offen) – neueste zuerst, höchstens 7 */
  boards: { name: string; tag: string; karten: number; offen: number }[];
  /** V327: Einträge im Sheet insgesamt und offene ohne Termin (fallen aus dem Plan) – zeigt, ob nachgelegte Punkte angekommen sind */
  eintraege?: number;
  offenOhneTermin?: number;
  /** die letzten (höchstens 3) offenen Einträge ohne Termin – Titel */
  ohneTerminTitel?: string[];
}

export interface DiagSeen extends Omit<DiagTask, 'faellig'> {
  faellig?: string;
  /** Felder eines ungespeicherten Entwurfs (mit Wert) */
  entwurf?: Record<string, unknown>;
  erinnerung?: unknown;
  verlauf?: string[];
}

/** Warum eine offene Notiz mit Termin nicht in „Alle Aufgaben“ steht – `undefined`, wenn sie dort stünde. */
function whyHidden(ws: Workspace, n: Note, shown: Workspace, inList: Set<string>, until: string | undefined, off: boolean): string | undefined {
  if (inList.has(n.id)) return undefined;
  const views = viewsOf(ws).filter((v) => idsIn(v).includes(n.id));
  // V316 (Lage im Briefkasten: „Testphase beginnt“, fällig morgen, hieß „Projekt ruht“, obwohl das Projekt läuft):
  // Vorgänge eines laufenden Projekts haben das Projekt als Heimat – dann zählen die übrigen Gründe (Feierabend, Rad).
  if (!views.length) {
    if (n.project && !projectLive(ws, n.project)) return 'Projekt ruht (fertig, abgebrochen, pausiert oder Idee) bzw. fehlt';
    if (!n.project) return 'liegt in keinem Sheet';
  } else if (views.every((v) => v.notAll)) return 'nur in Sheets mit „nicht in Alle Aufgaben“';
  if (off && !shown.notes?.some((x) => x.id === n.id)) return 'ruht im Feierabend (Arbeits-Space)';
  if (until !== undefined && n.due && n.due > until) return 'Termin liegt nach der Stellung des Rads';
  return 'unbekannt';
}

export function taskDiag(ws: Workspace, show: TaskShow, now = Date.now(), seen: readonly string[] = []): Diag {
  const today = dayOf(now);
  const off = isOff(ws, now);
  const shown = shownWs(ws, offFilter(ws, now));
  const inList = new Set(taskList(shown, show, today).map((t) => t.note.id));
  const until = show === 'open' ? undefined : show === 'due' ? today : undefined;
  const open = notesOf(ws).filter((n) => !!n.due && isOpenTask(n));
  const listed = (n: Note) => inList.has(n.id);
  const aufgaben = open
    .slice()
    .sort((a, b) => Math.abs(Date.parse(a.due!) - Date.parse(today)) - Math.abs(Date.parse(b.due!) - Date.parse(today)))
    .slice(0, DIAG_MAX)
    .map((n): DiagTask => {
      const sheets = viewsOf(ws)
        .filter((v) => idsIn(v).includes(n.id))
        .map((v) => `${v.name} (${v.kind}${isTaskSheet(v) ? ', Aufgaben-Sheet' : ''}${v.notAll ? ', nicht in Alle Aufgaben' : ''})`);
      const sp = spaceById(ws, spaceOfNote(ws, n));
      const grund = whyHidden(ws, n, shown, inList, until, off);
      return {
        id: n.id,
        titel: titleOf(n).slice(0, 80),
        faellig: n.due!,
        zustand: n.state ?? 'open',
        sheets,
        ...(sp ? { space: `${sp.name}${sp.work ? ' (Arbeit)' : sp.priv ? ' (ruht bei der Arbeit)' : ''}` } : {}),
        sichtbar: listed(n),
        ...(grund ? { grund } : {}),
      };
    });
  const sheetsOf = (id: string) => viewsOf(ws).filter((v) => idsIn(v).includes(id)).map((v) => `${v.name} (${v.kind}${v.notAll ? ', nicht in Alle Aufgaben' : ''})`);
  const erwaehnt = [...new Set(seen)]
    .map((id) => notesOf(ws).find((n) => n.id === id))
    .filter((n): n is Note => !!n)
    .map((n): DiagSeen => {
      const grund = !isOpenTask(n) ? 'nicht offen' : !n.due ? 'kein gespeicherter Termin' : whyHidden(ws, n, shown, inList, until, off);
      return {
        id: n.id,
        titel: titleOf(n).slice(0, 80),
        ...(n.due ? { faellig: n.due } : {}),
        zustand: n.state ?? 'open',
        sheets: sheetsOf(n.id),
        sichtbar: inList.has(n.id),
        ...(grund ? { grund } : {}),
        ...(n.draft ? { entwurf: n.draft.fields as Record<string, unknown> } : {}),
        ...(n.remind ? { erinnerung: n.remind } : {}),
        // die letzten Schritte im Verlauf (ohne Kommentartexte) – zeigt, ob ein Termin gesetzt und wieder entfernt wurde
        verlauf: (n.trail ?? []).filter((e) => e.what !== 'comment').slice(-6).map((e) => `${new Date(e.at).toISOString().slice(0, 16)} ${e.what}${e.detail ? ` ${String(e.detail).slice(0, 60)}` : ''}`),
      };
    });
  const all = notesOf(ws);
  const plaene = viewsOf(ws)
    .filter((v) => !v.dayOf && (v.plan || v.dayBoards))
    .map((v): DiagPlan => {
      const st = v.plan ? planState(ws, v.plan, today) : undefined;
      const boards = dayBoardsOf(ws, v.id).reverse().slice(0, 7).map((b) => {
        const ids = (b.cols ?? []).flatMap((c) => c.ids);
        return { name: b.name, tag: b.dayOf!.date, karten: ids.length, offen: ids.filter((id) => { const x = all.find((n) => n.id === id); return !!x && isOpenTask(x); }).length };
      });
      const inView = idsIn(v).map((id) => all.find((n) => n.id === id)).filter((n): n is Note => !!n);
      const noDue = inView.filter((n) => isOpenTask(n) && !n.due);
      return {
        sheet: v.name,
        tagesboard: !!v.dayBoards,
        eintraege: inView.length,
        offenOhneTermin: noDue.length,
        ...(noDue.length ? { ohneTerminTitel: noDue.slice(-3).map((n) => titleOf(n).slice(0, 60)) } : {}),
        ...(v.plan && st ? { plan: { von: v.plan.from, bis: v.plan.to, modus: String(v.plan.mode ?? 'push'), aufgaben: st.total, erledigt: st.done, heute: st.today, hinterher: st.behind, ...(v.plan.followed ? { nachgefuehrt: v.plan.followed } : {}) } } : {}),
        boards,
      };
    });
  const draftOnly = all.filter((n) => !n.due && !!n.draft?.fields.due);
  const doneToday = all.filter((n) => n.due === today && !isOpenTask(n));
  const missing = PRUEFLISTE.filter((p) => !all.some((n) => n.id === pruefId(p.nr))).map((p) => p.nr);
  const pruef = ws.pruef?.view
    ? {
        punkte: PRUEFLISTE.length,
        imStand: PRUEFLISTE.length - missing.length,
        ...(missing.length ? { fehlen: nrRanges(missing) } : {}),
        ...(ws.pruef.weg?.length ? { weg: nrRanges(ws.pruef.weg) } : {}),
      }
    : undefined;
  return {
    heute: today,
    feierabend: off,
    stellung: show,
    zahl: { offenMitTermin: open.length, inAlleAufgaben: inList.size, mitTerminAlle: all.filter((n) => !!n.due).length, terminNurImEntwurf: draftOnly.length },
    ...(draftOnly.length ? { nurEntwurf: draftOnly.slice(0, 10).map((n) => `${titleOf(n).slice(0, 60)} (${n.id})`) } : {}),
    ...(doneToday.length ? { erledigtHeute: doneToday.slice(0, 10).map((n) => `${titleOf(n).slice(0, 60)} (${n.id})`) } : {}),
    aufgaben,
    ...(plaene.length ? { plaene } : {}),
    ...(pruef ? { pruef } : {}),
    ...(erwaehnt.length ? { erwaehnt } : {}),
  };
}

/** V328: Nummern als kurze Bereiche – [1, 2, 3, 7, 9, 10] → „1–3, 7, 9–10“. */
export function nrRanges(nrs: readonly number[]): string {
  const out: string[] = [];
  const s = [...new Set(nrs)].sort((a, b) => a - b);
  for (let i = 0; i < s.length; ) {
    let j = i;
    while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
    out.push(i === j ? `${s[i]}` : `${s[i]}–${s[j]}`);
    i = j + 1;
  }
  return out.join(', ');
}
