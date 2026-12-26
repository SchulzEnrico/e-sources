/**
 * A467 (F-200, Doc A466 „Untersuchen als eigener Slot“): Wo „Untersuchen“ steht – im eigenen Slot neben dem Portal, im
 * Portal oder im schwebenden Fenster. Offen ist es weiter über `devView.inspect` am untersuchten Portal; der Slot daneben
 * ist ein gewöhnliches Portal, dessen Reiter nur verweisen (`Tab.inspect` = Id des untersuchten Portals). Verschieben,
 * Stapeln und Speichern gehen deshalb wie bei jedem Portal.
 * Die Wahl des Orts und die Lage des Fensters gelten je Gerät (localStorage, nicht im Abgleich).
 */
import type { ScreenSetup } from './screen';
import type { PanelMeta, Tab, Workspace } from './types';
import { TAB_MAX, addArea, areaOf, canAddArea, newId, removePanel, setStackFront, viewOf } from './workspace';
import { INSPECT_TEXT as T } from './terms';

export const INSPECT_PLACES = ['beside', 'inside', 'float'] as const;
export type InspectPlace = (typeof INSPECT_PLACES)[number];
export const isInspectPlace = (v: unknown): v is InspectPlace => (INSPECT_PLACES as readonly unknown[]).includes(v);

export interface Rect { x: number; y: number; w: number; h: number }
export interface InspectPrefs extends Rect { place: InspectPlace }
export const FLOAT_MIN = { w: 300, h: 240 };
const EDGE = 8;
/** Unter der Kopfleiste; `x` negativ = Vorgabe (rechts) */
const TOP = 56;
export const PREFS_START: InspectPrefs = { place: 'beside', x: -1, y: -1, w: 460, h: 560 };

export function parsePrefs(raw: unknown): InspectPrefs {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const num = (v: unknown, def: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : def);
  return {
    place: isInspectPlace(d.place) ? d.place : PREFS_START.place,
    x: num(d.x, -1),
    y: num(d.y, -1),
    w: Math.max(FLOAT_MIN.w, num(d.w, PREFS_START.w)),
    h: Math.max(FLOAT_MIN.h, num(d.h, PREFS_START.h)),
  };
}
const KEY = 'esource.inspect.v1';
export function loadPrefs(): InspectPrefs {
  try {
    return parsePrefs(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return PREFS_START;
  }
}
export function savePrefs(p: InspectPrefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* Speicher gesperrt – dann gilt die Wahl bis zum Neuladen */
  }
}

const hit = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi));

/**
 * Lage des schwebenden Fensters im sichtbaren Bereich. Die Main Stage bleibt frei (Enrico 22.12. 13:18): Läge es darüber,
 * rückt es an die nächste freie Seite und wird dort notfalls kleiner. null = nirgends genug Platz.
 */
export function floatRect(s: Rect, vw: number, vh: number, stage?: Rect | null): Rect | null {
  const into = (b: Rect): Rect | null => {
    if (b.w < FLOAT_MIN.w || b.h < FLOAT_MIN.h) return null;
    const w = clamp(s.w, FLOAT_MIN.w, b.w);
    const h = clamp(s.h, FLOAT_MIN.h, b.h);
    return { x: Math.round(clamp(s.x < 0 ? vw : s.x, b.x, b.x + b.w - w)), y: Math.round(clamp(s.x < 0 ? TOP : s.y, b.y, b.y + b.h - h)), w: Math.round(w), h: Math.round(h) };
  };
  const all: Rect = { x: EDGE, y: EDGE, w: vw - 2 * EDGE, h: vh - 2 * EDGE };
  const r = into(all);
  if (!r || !stage || !hit(r, stage)) return r;
  const right = stage.x + stage.w + EDGE;
  const bottom = stage.y + stage.h + EDGE;
  const free = [
    { ...all, w: stage.x - 2 * EDGE },
    { ...all, x: right, w: vw - EDGE - right },
    { ...all, h: stage.y - 2 * EDGE },
    { ...all, y: bottom, h: vh - EDGE - bottom },
  ].map(into).filter((x): x is Rect => !!x);
  const cost = (c: Rect) => Math.abs(c.x - r.x) + Math.abs(c.y - r.y) + (r.w - c.w) + (r.h - c.h);
  return free.sort((a, b) => cost(a) - cost(b))[0] ?? null;
}

// ---------------------------------------------------------------- Reiter im Slot daneben

export const isInspectTab = (t: Tab): t is Tab & { inspect: string } => !t.url && !!t.inspect;
const winOf = (p: PanelMeta) => p.win ?? '';
const isOn = (p: PanelMeta) => !!p.dev && !!p.devView?.inspect;

/** Untersuchte Portale eines Desks */
export const inspectedIn = (ws: Workspace, win = ''): PanelMeta[] => ws.panels.filter((p) => winOf(p) === win && isOn(p));

/** Reiter zu diesem untersuchten Portal, wenn es daneben untersucht wird */
export function inspectTabOf(ws: Workspace, target: string): { panel: PanelMeta; tab: Tab } | null {
  for (const panel of ws.panels) {
    const tab = panel.tabs.find((t) => isInspectTab(t) && t.inspect === target);
    if (tab) return { panel, tab };
  }
  return null;
}
/** Der Untersuchen-Slot dieses Desks (höchstens einer) */
export const inspectHost = (ws: Workspace, win = ''): PanelMeta | undefined => ws.panels.find((p) => winOf(p) === win && p.tabs.some(isInspectTab));

const setPanel = (ws: Workspace, id: string, f: (p: PanelMeta) => PanelMeta): Workspace => ({ ...ws, panels: ws.panels.map((p) => (p.id === id ? f(p) : p)) });

const turnOff = (p: PanelMeta): PanelMeta => {
  if (!p.devView?.inspect) return p;
  const { inspect: _i, ...view } = p.devView; // eslint-disable-line @typescript-eslint/no-unused-vars
  const { devView: _v, ...rest } = p; // eslint-disable-line @typescript-eslint/no-unused-vars
  return Object.keys(view).length ? { ...rest, devView: view } : rest;
};

/**
 * Untersuchen neben dem Portal zeigen: neuer Slot rechts daneben (teilt sich dessen Fläche) oder, wenn es ihn auf diesem
 * Desk schon gibt, ein Reiter mehr darin. null = geht nicht. Ob der Platz in Pixeln reicht, prüft die App vorher.
 */
export function openBeside(ws: Workspace, setup: ScreenSetup, target: string): Workspace | null {
  const win = setup.win ?? '';
  const p = ws.panels.find((x) => x.id === target);
  if (!p || winOf(p) !== win) return null;
  const have = inspectTabOf(ws, target);
  if (have && winOf(have.panel) === win) return setStackFront(setPanel(ws, have.panel.id, (x) => ({ ...x, activeTab: have.tab.id })), setup, have.panel.id);
  const tab: Tab = { id: newId(), inspect: target };
  const host = inspectHost(ws, win);
  if (host) {
    if (host.tabs.length >= TAB_MAX) return null; // Untersuchen bleibt bei einem Slot, hier kein Folge-Portal
    return setStackFront(setPanel(ws, host.id, (x) => ({ ...x, tabs: [...x.tabs, tab], activeTab: tab.id })), setup, host.id);
  }
  const near = areaOf(viewOf(ws, setup), target);
  if (!near || !canAddArea(ws, setup)) return null;
  const next = addArea(ws, setup, 'right', near);
  const made = next.panels.find((x) => !ws.panels.some((o) => o.id === x.id));
  if (!made) return null;
  return { ...setPanel(next, made.id, (x) => ({ ...x, name: T.btn, tabs: [tab], activeTab: tab.id })), nextNumber: ws.nextNumber };
}

/** Reiter wegnehmen; bleibt nichts übrig, geht der Slot mit zu und das Portal bekommt seine Fläche zurück. */
function dropTabs(ws: Workspace, gone: (t: Tab, p: PanelMeta) => boolean): Workspace {
  let out = ws;
  for (const p of ws.panels) {
    const tabs = p.tabs.filter((t) => !gone(t, p));
    if (tabs.length === p.tabs.length) continue;
    if (!tabs.length) {
      out = removePanel(out, p.id);
      continue;
    }
    const at = p.tabs.findIndex((t) => t.id === p.activeTab);
    const active = tabs.some((t) => t.id === p.activeTab) ? p.activeTab : tabs[Math.min(at, tabs.length - 1)].id;
    out = setPanel(out, p.id, (x) => ({ ...x, tabs, activeTab: active }));
  }
  return out;
}

/** Vom Slot daneben an einen anderen Ort: Reiter weg, untersucht wird weiter. */
export const leaveBeside = (ws: Workspace, win = ''): Workspace => dropTabs(ws, (t, p) => isInspectTab(t) && winOf(p) === win);

/** Reiter von Hand schließen = Untersuchen an diesem Portal aus. */
export function closeInspectTab(ws: Workspace, tabId: string): Workspace {
  const t = ws.panels.flatMap((p) => p.tabs).find((x) => x.id === tabId);
  if (!t || !isInspectTab(t)) return ws;
  return dropTabs(setPanel(ws, t.inspect, turnOff), (x) => x.id === tabId);
}

/**
 * Nach jeder Aktion: Reiter und untersuchte Portale passen zusammen.
 * - Verschwand der Reiter (Slot geschlossen, eine Adresse geöffnet), ist Untersuchen dort aus.
 * - Reiter ohne untersuchtes Portal, doppelte und solche auf einem anderen Desk fallen weg.
 */
export function tidyInspect(prev: Workspace, next: Workspace): Workspace {
  const tabsIn = (w: Workspace) => w.panels.some((p) => p.tabs?.some((t) => t.inspect));
  if (!tabsIn(next) && (prev === next || !tabsIn(prev))) return next;
  let out = next;
  for (const p of prev.panels)
    for (const t of p.tabs)
      if (isInspectTab(t) && !inspectTabOf(next, t.inspect) && next.panels.some((x) => x.id === t.inspect && isOn(x))) out = setPanel(out, t.inspect, turnOff);
  if (out.panels.some((p) => p.tabs.some((t) => t.url && t.inspect)))
    out = { ...out, panels: out.panels.map((p) => ({ ...p, tabs: p.tabs.map((t) => { if (!t.url || !t.inspect) return t; const { inspect: _i, ...rest } = t; return rest; }) })) }; // eslint-disable-line @typescript-eslint/no-unused-vars
  const on = new Map(out.panels.filter(isOn).map((p) => [p.id, winOf(p)]));
  const seen = new Set<string>();
  return dropTabs(out, (t, p) => {
    if (!isInspectTab(t)) return false;
    if (on.get(t.inspect) !== winOf(p) || seen.has(t.inspect)) return true;
    seen.add(t.inspect);
    return false;
  });
}
