/**
 * A454 (F-283, Enrico 22.12.2026 06:17 „dass ich dort auch überall ESzen öffnen kann … in jeden Tab, jeden Slot oder auch
 * als schwebendes Fenster“): Lage und Größe des schwebenden Fensters mit ES-zen. Wie beim Launcher gehört das zum Browser,
 * nicht zur Arbeitsfläche: je Desk im localStorage, nicht im Export und nicht im Abgleich. Es steht nur drin, WO das
 * Fenster liegt – Einträge aus ES-zen liest E-Sources nie.
 */
import { floatTop } from './guestMode';
import { OWN_APPS, OWN_HOST } from './display';
import type { Tab } from './types';

/** Immer die Adresse online: Dort liegen Enricos Einträge, auch wenn E-Sources gerade am Dev-Server läuft. */
export const ZEN_URL = `https://${OWN_HOST}${OWN_APPS[0]}`;

/** Zeigt die Adresse ES-zen? */
export const isZen = (url?: string): boolean => !!url && url.startsWith(ZEN_URL);

export const ZEN_MIN = { w: 320, h: 360 };
const DEFAULT = { w: 430, h: 760 };
const EDGE = 8;
/** Unter der Kopfleiste */
const TOP = 56;

export interface ZenWindow {
  open: boolean;
  /** Eingeklappt zum Symbol – ES-zen bleibt dabei geladen. */
  min: boolean;
  /** Linke obere Ecke in Pixeln; negativ = Vorgabe (rechts unter der Kopfleiste). */
  x: number;
  y: number;
  w: number;
  h: number;
}
export const ZEN_DEFAULT: ZenWindow = { open: false, min: false, x: -1, y: -1, ...DEFAULT };

export interface ZenRect { x: number; y: number; w: number; h: number }

/** Lage und Größe, die wirklich in den sichtbaren Bereich passen; die gemerkte Wahl bleibt dabei unverändert. */
export function zenRect(s: Pick<ZenWindow, 'x' | 'y' | 'w' | 'h'>, vw: number, vh: number): ZenRect {
  const w = Math.min(Math.max(s.w, ZEN_MIN.w), Math.max(0, vw - 2 * EDGE));
  const top = floatTop(EDGE);
  const h = Math.min(Math.max(s.h, ZEN_MIN.h), Math.max(0, vh - EDGE - Math.max(top, s.x < 0 ? TOP : EDGE)));
  const fit = (v: number, size: number, view: number) => Math.round(Math.max(EDGE, Math.min(v, view - size - EDGE)));
  return { x: fit(s.x < 0 ? vw : s.x, w, vw), y: Math.max(top, fit(s.x < 0 ? TOP : s.y, h, vh)), w: Math.round(w), h: Math.round(h) };
}

export function parseZen(raw: unknown): ZenWindow {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const num = (v: unknown, def: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : def);
  return {
    open: d.open === true,
    min: d.min === true,
    x: num(d.x, -1),
    y: num(d.y, -1),
    w: Math.max(ZEN_MIN.w, num(d.w, DEFAULT.w)),
    h: Math.max(ZEN_MIN.h, num(d.h, DEFAULT.h)),
  };
}

const KEY = 'esource.zenwindow.v1';
const keyOf = (win: string) => (win ? `${KEY}.${win}` : KEY);
export function loadZen(win: string): ZenWindow {
  try {
    return parseZen(JSON.parse(localStorage.getItem(keyOf(win)) ?? 'null'));
  } catch {
    return ZEN_DEFAULT;
  }
}
export function saveZen(win: string, s: ZenWindow): void {
  try {
    localStorage.setItem(keyOf(win), JSON.stringify(s));
  } catch {
    /* Speicher voll oder gesperrt – dann gilt die Lage nur bis zum Neuladen */
  }
}

/** Tabs, in denen ES-zen die Seite ablösen kann: leere und Webseiten (dort führt „Zurück“ wieder hin) – nie Notiz, Sheet, Projekt oder Dokument. */
export const zenTabs = (tabs: Tab[]): Tab[] => tabs.filter((t) => t.url || !(t.note || t.view || t.project || t.doc || t.folder || t.inspect));
