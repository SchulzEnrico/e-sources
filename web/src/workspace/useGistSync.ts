/**
 * F-169 Stufe 2: Läuft einmal je Browserfenster in App (überlebt den Desk-Wechsel). Holt beim Start
 * und beim Zurückkehren, sendet nach Änderungen (30 s Ruhe) und beim Verlassen der App. Mehrere
 * Fenster stimmen sich über eine Web-Lock ab, damit nur eines zugleich abgleicht.
 */
import { loadFailed } from './loadGuard';
import { useEffect, useRef, useSyncExternalStore, type Dispatch } from 'react';
import { GistError, conflictShrinks, onlyHere, fetchRemote, firstSync, fetchVersion, loadGist, newerWins, planSync, pushRemote, saveGist } from './gist';
import { claimState, keepProfile } from './merge';
import { deviceName, ownDevice, setFor, face } from './deviceDesks';
import { blankHere, fromVersion, keepOthers, mergeSets, mergeSynced, receive } from './deviceMerge';
import { WORKSPACE_KEY, keepDeviceFields, loadSyncMeta, parseWorkspace, reseedPruefliste, storeImported } from './storage';
import { deviceLabel } from './transfer';
import { asGuest } from './guestMode';
import type { Workspace } from './types';
import type { Action } from './useWorkspace';
import * as Wt from './watch';
import { switchOf } from './ruleSet';
import { WATCH_TEXT } from './terms';

export interface GistState {
  status: 'off' | 'idle' | 'busy' | 'error';
  /** Letzter erfolgreicher Abgleich (ms). */
  at?: number;
  error?: string;
  /** Beim Holen wurden Änderungen dieses Geräts ersetzt – „Rückgängig“ möglich. */
  undo?: boolean;
  /** Kurze Meldung zum letzten Schritt (geholt/gesendet), für Ansage und Anzeige. */
  last?: 'pulled' | 'pushed' | 'same' | 'merged';
  /** F-278 (V333, Z8): beim Zusammenführen übernommene Änderungen und woher (Gerät) */
  merged?: { n: number; from: string; alts: number; desks?: string[] };
}

/** F-278 (Z8): Geräte, die zuletzt gesendet haben (Name → Zeit, ms), nur auf diesem Gerät gemerkt. */
const DEVICES = 'esource.gist.devices';
export function loadDevices(): { name: string; at: number }[] {
  try {
    const m = JSON.parse(localStorage.getItem(DEVICES) ?? '{}') as Record<string, number>;
    return Object.entries(m).filter(([, at]) => typeof at === 'number').map(([name, at]) => ({ name, at })).sort((a, b) => b.at - a.at);
  } catch {
    return [];
  }
}
function noteDevice(name: string, at: number): void {
  if (!name || !at) return;
  try {
    const m = JSON.parse(localStorage.getItem(DEVICES) ?? '{}') as Record<string, number>;
    if ((m[name] ?? 0) >= at) return;
    m[name] = at;
    localStorage.setItem(DEVICES, JSON.stringify(m));
  } catch {
    // ohne Speicher keine Geräteliste
  }
}

let state: GistState = { status: loadGist() ? 'idle' : 'off' };
const subs = new Set<() => void>();
const set = (s: GistState) => {
  state = s;
  subs.forEach((f) => f());
};
export const useGistState = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
  );

/** Aktueller Zustand außerhalb von React (z. B. direkt nach „Verbinden“). */
export const gistState = () => state;

type Force = 'local' | 'remote' | undefined;
let runner: ((force?: Force) => Promise<void>) | null = null;
/** Jetzt abgleichen (z. B. nach „Verbinden“ oder Klick auf „Jetzt abgleichen“). */
export const syncNow = (force?: Force) => (runner ? runner(force) : Promise.resolve());
/** Nach „Trennen“: Anzeige zurücksetzen. */
export const gistOff = () => set({ status: 'off' });

/** F-278 (V333, Z7): senden 5 s nach der letzten Änderung, holen alle 60 s, solange sichtbar. */
const QUIET = 5_000;
const POLL = 60_000;
const BACKUP = 'esource.gist.backup';

/** „Rückgängig“ nach dem Holen: Stand dieses Geräts von vorher zurück; er wird danach gesendet. */
export function restoreBackup(dispatch: Dispatch<Action>): boolean {
  try {
    const old = parseWorkspace(JSON.parse(localStorage.getItem(BACKUP) ?? 'null'));
    if (!old) return false;
    const ws = restoreWs ? claimState(restoreWs, fromVersion(old, restoreWs), Date.now()) : old;
    storeImported(ws);
    const c = loadGist();
    if (c) saveGist({ ...c, syncedAt: 0 }); // als lokale Änderung zählen, damit er gesendet wird
    dispatch({ type: 'replace', ws });
    localStorage.removeItem(BACKUP);
    void syncNow();
    return true;
  } catch {
    return false;
  }
}
/** A522 (G10): der eigene Name des Geräts, sonst die grobe Bezeichnung */
const device = () => (restoreWs && deviceName(restoreWs, ownDevice())) || deviceLabel(navigator.userAgent, navigator.maxTouchPoints > 1);

/** V304: Anzahl Notizen (ohne Papierkorb-Feinheiten – grob genug für den Schutz). */
export const countNotes = (w: Workspace): number => (w.notes ?? []).length;
/** Würde der Abgleich viele Notizen verlieren? (mindestens 10 hier und weniger als die Hälfte dort) */
export const shrinks = (here: Workspace, there: Workspace): boolean => countNotes(here) >= 10 && countNotes(there) < countNotes(here) / 2;
/**
 * V329 (Datenverlust 07.12., 3. Mal): Haben beide Seiten geändert und der Stand dieses Geräts hat weniger Notizen als
 * der im Abgleich, wird er nie still hochgeladen – auch wenn er neuer ist. So überschrieb ein Browser mit altem Stand
 * (403 Notizen; morgens nur von E-Sources selbst geändert) den echten Stand (566). Rückfrage statt Gewinner.
 */
const CONFLICT_TEXT = (here: number, there: number) =>
  `Nicht abgeglichen: Beide Seiten wurden geändert, hier stehen ${here} Notizen, im Abgleich ${there}. Damit nichts verloren geht, entscheide im Abgleich: „Trotzdem von dort holen“ (der Stand hier bleibt für „Rückgängig“) oder „Frühere Fassungen …“.`;
/** V332: Text, wenn beim Holen Notizen/Sheets verloren gingen, die es nur hier gibt. */
export const ONLY_HERE_TEXT = (o: { notes: number; sheets: number; names: string[] }) =>
  `Nicht abgeglichen: Beide Seiten wurden geändert, und nur hier stehen ${[o.sheets ? `${o.sheets} ${o.sheets === 1 ? 'Sheet' : 'Sheets'}` : '', o.notes ? `${o.notes} ${o.notes === 1 ? 'Notiz' : 'Notizen'}` : ''].filter(Boolean).join(' und ')} (${o.names.map((x) => `„${x}“`).join(', ')}). Holen würde sie ersetzen. Entscheide im Abgleich: „Von hier senden“ (dein Stand gilt, Änderungen dort gehen verloren) oder „Trotzdem von dort holen“ (der Stand hier bleibt für „Rückgängig“).`;
const SHRINK_TEXT = (here: number, there: number) =>
  `Nicht übernommen: Im Abgleich stehen nur ${there} Notizen, hier ${here}. Nur wenn das so gewollt ist: im Abgleich „Trotzdem von dort holen“.`;

/**
 * V304 (Rettung nach dem Datenverlust vom 06.12.): eine frühere Fassung aus dem Verlauf des Gists zurückholen. Der
 * jetzige Stand wird vorher für „Rückgängig“ gesichert; die Fassung wird übernommen und sofort als neuester Stand
 * hochgeladen, damit die anderen Geräte sie bekommen.
 */
let restoreDispatch: Dispatch<Action> | null = null;
let restoreWs: Workspace | null = null;
export async function restoreVersion(version: string): Promise<{ notes: number }> {
  const c = loadGist();
  if (!c || !restoreDispatch || !restoreWs) throw new GistError('Abgleich ist nicht eingerichtet.');
  const file = await fetchVersion(c, version);
  try {
    localStorage.setItem(BACKUP, localStorage.getItem(WORKSPACE_KEY) ?? '');
  } catch {
    // ohne Platz kein Rückgängig
  }
  // A522: Zurück kommen die Desks dieses Geräts, die der anderen bleiben, wie sie sind
  const now = face(restoreWs, ownDevice());
  const next = claimState(now, keepDeviceFields(fromVersion(file.workspace, now), now), Date.now());
  storeImported(next);
  restoreDispatch({ type: 'replace', ws: next });
  const r = await pushRemote(c, next, device());
  saveGist({ ...(loadGist() ?? c), gistId: r.gistId, seen: r.savedAt, syncedAt: Date.now() });
  noteDevice(device(), Date.now()); // A522: „zuletzt gesendet“ stand nach dem Zurückholen noch auf der alten Zeit
  set({ status: 'idle', at: Date.now(), last: 'pushed' });
  return { notes: countNotes(next) };
}

export function useGistSync(ws: Workspace, dispatch: Dispatch<Action>) {
  const wsRef = useRef(ws);
  wsRef.current = ws;
  restoreDispatch = dispatch;
  restoreWs = ws;
  const busy = useRef(false);

  useEffect(() => {
    const run = async (force?: Force) => {
      const c = loadGist();
      if (!c) return set({ status: 'off' });
      // V304 (loadGuard.ts): nach einem Ladefehler kein Abgleich in diesem Fenster
      if (loadFailed()) return set({ status: 'error', at: state.at, error: 'Abgleich angehalten: Der gespeicherte Stand ließ sich nicht laden. Bitte Seite neu laden.' });
      if (busy.current) return;
      busy.current = true;
      set({ ...state, status: 'busy', error: undefined });
      try {
        const remote = await fetchRemote(c);
        const changedAt = loadSyncMeta().changedAt;
        let plan = force === 'local' ? 'push' : force === 'remote' && remote ? 'pull' : planSync(changedAt, c, remote?.savedAt ?? null);
        const first = firstSync(c); // A521: neues Gerät – für Desks, Layouts und Einstellungen gilt der Stand aus dem Abgleich
        // A522: Stand von dort auf die Desks drehen, die hier gezeigt werden. Kennt der Abgleich dieses Gerät noch nicht, wird zusammengeführt und gesendet
        const fresh = first && !changedAt && !!remote?.workspace.deskOwner && !setFor(remote.workspace, wsRef.current.deskOwner ?? '');
        const here = fresh ? blankHere(wsRef.current) : wsRef.current;
        const got = remote ? receive(remote.workspace, here) : null;
        if (remote && got) remote.workspace = got.ws;
        if (got && !got.known && plan !== 'push' && !force) plan = 'conflict';
        const both = plan === 'conflict';
        if (remote) noteDevice(remote.device, Date.parse(remote.savedAt));
        // F-278 (V333, Bauplan 3): Änderungen auf beiden Seiten – zusammenführen und senden, statt einen Stand zu ersetzen
        if (both && !force) {
          let merged: ReturnType<typeof mergeSynced> | null = null;
          try {
            merged = mergeSynced(here, remote!.workspace, { hereNewer: newerWins(changedAt, remote!.savedAt) === 'push', syncedAt: c.syncedAt, device: remote!.device, own: device(), first });
          } catch {
            merged = null; // Z9: geht Zusammenführen nicht, gelten die Rückfragen unten
          }
          if (merged) {
            try {
              localStorage.setItem(BACKUP, localStorage.getItem(WORKSPACE_KEY) ?? '');
            } catch {
              // ohne Platz kein Rückgängig
            }
            const next = reseedPruefliste(keepDeviceFields(merged.ws, wsRef.current));
            collectNews(wsRef.current, next);
            storeImported(next);
            dispatch({ type: 'replace', ws: next });
            const t0 = Date.now();
            const r = await pushRemote(c, next, device());
            saveGist({ ...(loadGist() ?? c), gistId: r.gistId, seen: r.savedAt, syncedAt: t0 });
            noteDevice(device(), t0);
            return set({ status: 'idle', at: Date.now(), last: 'merged', undo: true, merged: { n: merged.fromThere, from: remote!.device, alts: merged.alts, desks: merged.desks } });
          }
        }
        if (both) plan = first ? 'pull' : newerWins(changedAt, remote!.savedAt);
        // V329: bei Änderungen auf beiden Seiten nie den kleineren Stand still hochladen
        if (both && plan === 'push' && force !== 'local' && conflictShrinks(wsRef.current, remote!.workspace)) {
          return set({ status: 'error', at: state.at, error: CONFLICT_TEXT(countNotes(wsRef.current), countNotes(remote!.workspace)) });
        }
        // V332: bei Änderungen auf beiden Seiten nie still ersetzen, was es nur hier gibt (Notizen, Sheets)
        if (both && plan === 'pull' && force !== 'remote') {
          const o = onlyHere(wsRef.current, remote!.workspace);
          if (o.notes || o.sheets) return set({ status: 'error', at: state.at, error: ONLY_HERE_TEXT(o) });
        }
        // V304 (Datenverlust 06.12.): ein Stand mit viel weniger Notizen wird nicht still übernommen
        if (plan === 'pull' && force !== 'remote' && shrinks(wsRef.current, remote!.workspace)) {
          return set({ status: 'error', at: state.at, error: SHRINK_TEXT(countNotes(wsRef.current), countNotes(remote!.workspace)) });
        }
        if (plan === 'pull') {
          // Änderungen dieses Geräts werden ersetzt: vorher für „Rückgängig“ sichern – V304: immer, nicht nur bei Konflikt
          if (both || countNotes(wsRef.current) > 0) {
            try {
              localStorage.setItem(BACKUP, localStorage.getItem(WORKSPACE_KEY) ?? '');
            } catch {
              // ohne Platz kein Rückgängig
            }
          }
          // Bildschirm-Einstellung bleibt die dieses Geräts; V328: danach die Prüfliste wie beim Laden prüfen
          const next = reseedPruefliste(keepDeviceFields(force === 'remote' ? remote!.workspace : keepProfile(remote!.workspace, wsRef.current), wsRef.current));
          collectNews(wsRef.current, next); // V132 (F-231 K10d): Neuigkeiten aus dem Unterschied
          storeImported(next);
          dispatch({ type: 'replace', ws: next });
          saveGist({ ...c, seen: remote!.savedAt, syncedAt: Date.now() });
          return set({ status: 'idle', at: Date.now(), last: 'pulled', undo: both });
        }
        // V304: ebenso nie still einen viel kleineren Stand hochladen (er würde die anderen Geräte leeren)
        if (plan === 'push' && force !== 'local' && remote && shrinks(remote.workspace, wsRef.current)) {
          return set({ status: 'error', at: state.at, error: `Nicht hochgeladen: Hier stehen nur ${countNotes(wsRef.current)} Notizen, im Abgleich ${countNotes(remote.workspace)}. Bitte Seite neu laden oder im Abgleich eine Fassung laden.` });
        }
        if (plan === 'push') {
          const t0 = Date.now(); // Änderungen während des Sendens zählen danach als neu
          // A521: „Von hier senden“ ist eine bewusste Entscheidung und gilt danach auch auf den anderen Geräten
          const claimed = force === 'local' ? claimState(wsRef.current, wsRef.current, t0) : wsRef.current;
          // A522: Die Desks der anderen Geräte überschreibt auch bewusstes Senden nie mit einem älteren Stand
          const mine = force === 'local' && remote ? keepOthers(claimed, { ...remote.workspace, deskSets: mergeSets(claimed, remote.workspace, { hereNewer: true, syncedAt: c.syncedAt }, remote.workspace.devices) }) : claimed;
          if (mine !== wsRef.current) {
            storeImported(mine);
            dispatch({ type: 'replace', ws: mine });
          }
          const r = await pushRemote(c, mine, device());
          saveGist({ ...(loadGist() ?? c), gistId: r.gistId, seen: r.savedAt, syncedAt: t0 });
          noteDevice(device(), t0);
          return set({ status: 'idle', at: Date.now(), last: 'pushed' });
        }
        set({ status: 'idle', at: Date.now(), last: 'same' });
      } catch (e) {
        set({ status: 'error', at: state.at, error: e instanceof GistError ? e.message : 'Abgleich fehlgeschlagen.' });
      } finally {
        busy.current = false;
      }
    };
    // nur ein Fenster zugleich (Web Locks; ohne sie läuft es trotzdem)
    const locked = (force?: Force) =>
      !asGuest() && 'locks' in navigator ? navigator.locks.request('esource-gist', { ifAvailable: true }, (l) => (l ? run(force) : undefined)).then(() => undefined) : run(force);
    runner = locked;
    let last = 0;
    const back = () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < 15_000) return;
      last = Date.now();
      void locked();
    };
    const leave = () => {
      const c = loadGist();
      if (document.visibilityState === 'hidden' && c && loadSyncMeta().changedAt > c.syncedAt) void locked();
    };
    const first = setTimeout(() => {
      last = Date.now();
      void locked();
    }, 1500);
    // F-278 (Z7): solange sichtbar alle 60 s holen
    const poll = setInterval(() => {
      if (document.visibilityState !== 'visible' || Date.now() - last < POLL - 1000) return;
      last = Date.now();
      void locked();
    }, POLL);
    document.addEventListener('visibilitychange', back);
    document.addEventListener('visibilitychange', leave);
    window.addEventListener('focus', back);
    return () => {
      clearTimeout(first);
      clearInterval(poll);
      document.removeEventListener('visibilitychange', back);
      document.removeEventListener('visibilitychange', leave);
      window.removeEventListener('focus', back);
      if (runner === locked) runner = null;
    };
  }, [dispatch]);

  // nach Änderungen: 5 s Ruhe (F-278 Z7, vorher 30 s), dann senden (run prüft selbst, ob es etwas zu senden gibt)
  useEffect(() => {
    if (state.status === 'off') return;
    const t = setTimeout(() => void syncNow(), QUIET);
    return () => clearTimeout(t);
  }, [ws]);
}

/** V132 (F-231 K10d, B8): Neuigkeiten aus dem Abgleich ablegen und – nach Schalter A8 – als Mitteilung des Systems zeigen. */
export function collectNews(before: Workspace, after: Workspace): Wt.NewsItem[] {
  try {
    const fresh = Wt.newsOf(before, after);
    if (!fresh.length) return [];
    Wt.saveNews(Wt.mergeNews(Wt.loadNews(), fresh));
    if (switchOf(after, 'newsSystem') === 'on' && typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
      const first = fresh[0];
      const body = fresh.length === 1 ? `${WATCH_TEXT.kind[first.kind](first.by)}: ${first.title}` : `${fresh.length} × – ${fresh.slice(0, 3).map((x) => x.title).join(', ')}`;
      try {
        new Notification(WATCH_TEXT.systemTitle, { body, tag: 'esource-news' });
      } catch {
        /* z. B. iOS ohne App auf dem Startbildschirm */
      }
    }
    return fresh;
  } catch {
    return [];
  }
}
