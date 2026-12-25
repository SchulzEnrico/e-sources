/**
 * A482 (F-285): Sitzung als Gast – anmelden mit dem Schlüssel des Abgleichs, abmelden von Hand oder nach Minuten ohne
 * Eingabe. Regeln wie in ES-zen (Doc A376): vorher senden, Zwischenablage leeren, neu laden. Der Arbeitsspeicher
 * (guestMode.ts) ist danach leer, auf dem Gerät lag nie etwas.
 */
import { useSyncExternalStore } from 'react';
import { GistError, cleanToken, connectGist, fetchRemote, loadGist, saveGist } from './gist';
import { LEFT_PARAM, asGuest } from './guestMode';
import { keepDeviceFields, loadSyncMeta, storeImported } from './storage';
import { GUEST_TEXT as T } from './terms';
import { setToursAuto } from './tour';
import { gistState, syncNow } from './useGistSync';
import { GUEST_ID } from './deviceDesks';
import { receive } from './deviceMerge';
import type { Workspace } from './types';
import { defaultWorkspace } from './workspace';

/** Eigener Schlüssel für den fremden Rechner: nur „gist“, die Laufzeit wählt man auf der Seite */
export const GUEST_TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=E-Sources%20Gast';
export const TOKENS_URL = 'https://github.com/settings/tokens';
/** dieselben Zeiten wie in ES-zen (A412) */
export const MINUTES = [5, 15, 30, 60, 240, 600] as const;
export type Minutes = (typeof MINUTES)[number];
export const WARN_MS = 60_000;

export interface GuestState {
  login: string;
  minutes: Minutes;
  last: number;
  leaving: boolean;
}
let st: GuestState | null = null;
const subs = new Set<() => void>();
const set = (s: GuestState | null) => {
  st = s;
  subs.forEach((f) => f());
};
export const guestState = (): GuestState | null => st;
export const useGuest = (): GuestState | null => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => st);

/** Schlüssel prüfen und den Stand holen. Bei einem Fehler bleibt alles, wie es war. */
export async function enterGuest(token: string, minutes: Minutes): Promise<void> {
  const t = cleanToken(token);
  if (!t) throw new GistError(T.empty);
  const c = await connectGist(t);
  const file = await fetchRemote(c);
  if (!file) throw new GistError(T.noSync);
  // A522: Der fremde Rechner zeigt seinen eigenen Gast-Desk, beim ersten Mal leer
  const blank: Workspace = { ...defaultWorkspace(), deskOwner: GUEST_ID };
  storeImported(keepDeviceFields(receive(file.workspace, blank).ws, blank));
  setToursAuto(false);
  saveGist({ ...c, seen: file.savedAt, syncedAt: Date.now() });
  set({ login: c.login, minutes, last: Date.now(), leaving: false });
  watch();
}

/** Gibt es Änderungen, die noch nicht im Abgleich sind? */
export const unsent = (): boolean => {
  const c = loadGist();
  return !!c && loadSyncMeta().changedAt > c.syncedAt;
};
/** Jede Eingabe zählt als „noch da“ */
export const touch = (now = Date.now()): void => {
  if (st && now - st.last > 1000) set({ ...st, last: now });
};
export const leftMs = (now = Date.now()): number => (st ? st.last + st.minutes * 60_000 - now : Infinity);

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Alles senden. Ein laufender Abgleich wird abgewartet, danach zählt nur, was wirklich angekommen ist. */
async function sendAll(ms = 15_000): Promise<void> {
  // Offene Felder übernehmen ihren Text beim Verlassen
  (document.activeElement as HTMLElement | null)?.blur?.();
  await wait(700);
  const end = Date.now() + ms;
  while (unsent() && Date.now() < end) {
    if (gistState().status !== 'busy') {
      await Promise.race([syncNow(), wait(end - Date.now())]);
      if (unsent() && gistState().status === 'error') return;
    }
    await wait(200);
  }
}

export type Leave = 'left' | 'unsent';
/** Abmelden. Ohne Verbindung meldet es `unsent`, außer mit `force`; nach Ablauf der Zeit geht es immer. */
export async function leaveGuest(o: { force?: boolean } = {}): Promise<Leave> {
  if (!st || st.leaving) return 'left';
  // Zwischenablage zuerst: Der Browser erlaubt es nur direkt nach dem Klick
  try {
    void navigator.clipboard?.writeText('').catch(() => undefined);
  } catch {
    /* nicht erlaubt */
  }
  set({ ...st, leaving: true });
  await sendAll();
  if (!o.force && unsent()) {
    set({ ...st!, leaving: false, last: Date.now() });
    return 'unsent';
  }
  gone = true;
  window.name = '';
  document.title = 'E-Sources';
  localStorage.clear();
  sessionStorage.clear();
  window.location.replace(`${window.location.pathname}?${LEFT_PARAM}`);
  return 'left';
}

let gone = false;
let watching = false;
function watch(): void {
  if (watching) return;
  watching = true;
  for (const t of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const) window.addEventListener(t, () => touch(), { passive: true, capture: true });
  const look = () => {
    if (!st || st.leaving) return;
    if (leftMs() > 0) return void set({ ...st });
    // Der Schreibtisch verschwindet sofort, auch wenn das Senden noch dauert
    document.documentElement.classList.add('guest-gone');
    void leaveGuest({ force: true });
  };
  window.setInterval(look, 5000);
  document.addEventListener('visibilitychange', look);
  window.addEventListener('beforeunload', (e) => {
    if (gone || !unsent()) return;
    e.preventDefault();
    e.returnValue = '';
  });
  // Weggegangen und mit „Zurück“ wiedergekommen: Der Browser holt die Seite sonst samt Inhalt aus seinem Zwischenspeicher
  window.addEventListener('pageshow', (e) => {
    if ((e as PageTransitionEvent).persisted) window.location.reload();
  });
}

// ---------------------------------------------------------------- Dateien
export type AskFile = (name: string) => Promise<boolean>;
let ask: AskFile | null = null;
export const setAskFile = (f: AskFile | null): void => void (ask = f);
/**
 * Eine Datei bliebe im Ordner „Downloads“ des fremden Rechners liegen. Alle Stellen in E-Sources laden über einen Link mit
 * `download` herunter, darum wird genau dieser Klick abgefangen und einzeln gefragt.
 */
export function guardDownloads(): void {
  if (!asGuest()) return;
  const raw = HTMLAnchorElement.prototype.click;
  const hold = async (a: HTMLAnchorElement) => {
    const name = a.download;
    // sofort lesen: Die Adresse gilt nur wenige Sekunden
    const blob = fetch(a.href).then((r) => r.blob());
    blob.catch(() => undefined);
    if (!(await (ask ? ask(name || T.file) : Promise.resolve(false)))) return;
    const url = URL.createObjectURL(await blob);
    const out = document.createElement('a');
    out.href = url;
    out.download = name;
    out.dataset.guestOk = '1';
    raw.call(out);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
    if (this.hasAttribute('download') && !this.dataset.guestOk) void hold(this).catch(() => undefined);
    else raw.call(this);
  };
  document.addEventListener(
    'click',
    (e) => {
      const a = (e.target as Element | null)?.closest?.('a[download]') as HTMLAnchorElement | null;
      if (!a || a.dataset.guestOk) return;
      e.preventDefault();
      e.stopPropagation();
      void hold(a).catch(() => undefined);
    },
    true,
  );
}
