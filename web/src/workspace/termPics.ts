/**
 * V175 (F-157, Doc „V175 – F-157 Bebilderte Erklärungen“, entschieden 28.11.2026: Option B, B2–B7 wie Vorschlag):
 * Schema-Bilder zu Begriffen. Die Bilder werden aus dem Code gezeichnet (`components/TermPic.tsx`), folgen also
 * Design, Akzentfarbe, hell/dunkel/Kontrast und bleiben richtig, wenn sich Namen ändern – die Wörter der Legende
 * kommen aus `TERMS` (eine Quelle). Hier steht nur, welcher Begriff welches Bild mit welchem hervorgehobenen Teil
 * bekommt, die Legende (B6: Nummern im Bild, Legende darunter als Text) und der Alternativtext (NF-03).
 */
import { splitTerm, termKey } from './glossary';
import { CASE_TEXT, DESK_LAYOUT_TEXT, PSP_TEXT, TERMS } from './terms';

export type PicKind = 'chain' | 'modes' | 'float' | 'cockpit' | 'library' | 'adjust' | 'stage' | 'sheets' | 'spaces' | 'psp' | 'gantt' | 'net';
export type PicPart =
  | 'desk' | 'slot' | 'stack' | 'portal' | 'tab' | 'source'
  | 'deskMode' | 'notesMode' | 'taskMode' | 'projectMode'
  | 'pad' | 'sheet' | 'dock'
  | 'cockpit' | 'radar'
  | 'star' | 'library'
  | 'view' | 'adjust'
  | 'mainStage' | 'launcher' | 'browser'
  | 'kanban' | 'todo' | 'eisenhower'
  | 'space' | 'case' | 'layout'
  | 'psp' | 'summaryTask' | 'projectTask' | 'pspCode'
  | 'gantt' | 'criticalPath' | 'totalFloat' | 'milestone'
  | 'networkPlan';

export const PIC_TEXT = {
  show: 'Bild zeigen',
  hide: 'Bild ausblenden',
  showHint: (t: string) => `Schema-Bild zu „${t}“ zeigen – das erklärte Teil ist hervorgehoben`,
  here: 'hier erklärt',
  legend: 'Legende',
  fig: (n: number, title: string) => `Abb. ${n} – ${title}`,
  alt: (title: string, names: string[], hi: string) => `Schema „${title}“ mit ${names.join(', ')}. Hervorgehoben: ${hi}.`,
  example: 'Beispiel:',
  showMe: 'Zeig es mir',
  showMeHint: (t: string) => `„${t}“ auf deinem Desk einrahmen (schließt die Hilfe; Esc oder Klick beendet)`,
  showMeAt: (t: string) => `Hier: ${t}`,
  showMeEnd: 'Esc oder Klick beendet',
  showMeSay: (t: string) => `${t} ist eingerahmt. Esc beendet.`,
  withPic: 'mit Bild',
  /** Teile ohne eigenen Begriff in TERMS */
  radar: 'Radar',
  star: 'Stern',
  browser: 'Neuer Browser-Tab',
  titles: {
    chain: 'Aufbau eines Desks',
    modes: 'Die vier Desk-Ansichten',
    float: 'Pads und Dock über dem Desk',
    cockpit: 'Cockpit mit Radar',
    library: 'Source in der Library speichern',
    adjust: 'View und Adjust',
    stage: 'Main Stage und Launcher',
    sheets: 'Drei Arten von Sheets',
    spaces: 'Space, Case und Layout',
    psp: 'Projektstrukturplan (PSP)',
    gantt: 'Gantt mit kritischem Pfad',
    net: 'Netzplan mit Puffer',
  } as Record<PicKind, string>,
};

/** Reihenfolge der Bilder (für Abbildungsnummern im Handbuch, B7) */
export const PIC_ORDER: PicKind[] = ['chain', 'modes', 'float', 'cockpit', 'library', 'adjust', 'stage', 'sheets', 'spaces', 'psp', 'gantt', 'net'];

/** Teile je Bild in Legenden-Reihenfolge (Nummer = Platz + 1) */
export const PIC_PARTS: Record<PicKind, PicPart[]> = {
  chain: ['desk', 'slot', 'stack', 'portal', 'tab', 'source'],
  // V195: Task Desk ergänzt, Reihenfolge wie im Rad (Notes · Tasks · Projects · Sources)
  modes: ['notesMode', 'taskMode', 'projectMode', 'deskMode'],
  float: ['desk', 'pad', 'sheet', 'dock'],
  cockpit: ['cockpit', 'radar'],
  library: ['star', 'library'],
  adjust: ['view', 'adjust'],
  // V176 (F-157 weiter): Bilder 7–9
  stage: ['mainStage', 'launcher', 'browser'],
  sheets: ['kanban', 'todo', 'eisenhower'],
  spaces: ['space', 'case', 'layout'],
  // V177 (F-157 weiter, Enrico: „Ja, alle drei“): Bilder 10–12 zu den Projekt-Begriffen (ICB4)
  psp: ['psp', 'summaryTask', 'projectTask', 'pspCode'],
  gantt: ['gantt', 'criticalPath', 'totalFloat', 'milestone'],
  net: ['networkPlan', 'criticalPath', 'totalFloat'],
};

const name = (s: string) => (splitTerm(s)?.term ?? s).replace(/\s*\(.*\)\s*$/, '');

/** Sichtbarer Name eines Teils – aus TERMS, sonst aus PIC_TEXT */
export function partName(p: PicPart): string {
  switch (p) {
    case 'deskMode': return name(TERMS.deskModeTerm);
    case 'notesMode': return name(TERMS.notesModeTerm);
    case 'taskMode': return name(TERMS.taskModeTerm);
    case 'projectMode': return name(TERMS.projectModeTerm);
    case 'radar': return PIC_TEXT.radar;
    case 'star': return PIC_TEXT.star;
    case 'browser': return PIC_TEXT.browser;
    case 'space': return name(CASE_TEXT.spaceTerm);
    case 'case': return name(CASE_TEXT.caseTerm);
    case 'layout': return name(DESK_LAYOUT_TEXT.term);
    case 'milestone': return PSP_TEXT.milestone;
    default: return name(TERMS[p] as string);
  }
}

export interface TermPic {
  kind: PicKind;
  /** hervorgehobenes Teil */
  hi: PicPart;
}

/** Begriff (Glossar-Schlüssel) → Bild + hervorgehobenes Teil */
const BY_KEY: Record<string, TermPic> = {
  desk: { kind: 'chain', hi: 'desk' },
  slot: { kind: 'chain', hi: 'slot' },
  stack: { kind: 'chain', hi: 'stack' },
  portal: { kind: 'chain', hi: 'portal' },
  tab: { kind: 'chain', hi: 'tab' },
  source: { kind: 'chain', hi: 'source' },
  'source desk': { kind: 'modes', hi: 'deskMode' },
  'note desk': { kind: 'modes', hi: 'notesMode' },
  'task desk': { kind: 'modes', hi: 'taskMode' },
  'project desk': { kind: 'modes', hi: 'projectMode' },
  pad: { kind: 'float', hi: 'pad' },
  sheet: { kind: 'float', hi: 'sheet' },
  dock: { kind: 'float', hi: 'dock' },
  cockpit: { kind: 'cockpit', hi: 'cockpit' },
  library: { kind: 'library', hi: 'library' },
  view: { kind: 'adjust', hi: 'view' },
  adjust: { kind: 'adjust', hi: 'adjust' },
  'main stage': { kind: 'stage', hi: 'mainStage' },
  launcher: { kind: 'stage', hi: 'launcher' },
  'kanban-board': { kind: 'sheets', hi: 'kanban' },
  'to-do-liste': { kind: 'sheets', hi: 'todo' },
  'eisenhower-matrix': { kind: 'sheets', hi: 'eisenhower' },
  space: { kind: 'spaces', hi: 'space' },
  case: { kind: 'spaces', hi: 'case' },
  layout: { kind: 'spaces', hi: 'layout' },
  psp: { kind: 'psp', hi: 'psp' },
  'psp-code': { kind: 'psp', hi: 'pspCode' },
  sammelvorgang: { kind: 'psp', hi: 'summaryTask' },
  vorgang: { kind: 'psp', hi: 'projectTask' },
  gantt: { kind: 'gantt', hi: 'gantt' },
  'kritischer pfad': { kind: 'gantt', hi: 'criticalPath' },
  netzplan: { kind: 'net', hi: 'networkPlan' },
  puffer: { kind: 'net', hi: 'totalFloat' },
};

export function picFor(term: string): TermPic | null {
  return BY_KEY[termKey(term)] ?? null;
}

export interface LegendItem {
  n: number;
  part: PicPart;
  name: string;
  hi: boolean;
}

export function picLegend(p: TermPic): LegendItem[] {
  return PIC_PARTS[p.kind].map((part, i) => ({ n: i + 1, part, name: partName(part), hi: part === p.hi }));
}

export function picAlt(p: TermPic): string {
  return PIC_TEXT.alt(PIC_TEXT.titles[p.kind], picLegend(p).map((l) => `${l.n} ${l.name}`), partName(p.hi));
}

/** Abbildungsnummer (B7) */
export function picNumber(kind: PicKind): number {
  return PIC_ORDER.indexOf(kind) + 1;
}

/**
 * B5 „Zeig es mir“: wo das Teil auf dem echten Desk steht. Der Knopf erscheint nur, wenn das Element gerade sichtbar
 * ist (Prüfung im Browser über `findShown`). Selektoren wie in der Tour (`tour.ts`).
 */
const SHOW_ME: Record<string, string> = {
  desk: 'main',
  slot: 'main section[data-panel-id]',
  portal: 'main section[data-panel-id]',
  stack: 'main .stack',
  tab: 'main section[data-panel-id] [role="tab"]',
  source: 'main section[data-panel-id] iframe',
  view: '.tb-center .tb-viewwheel',
  pad: '.pad:not(.pad--portal)',
  dock: '.dock__pads',
  'source desk': '.toolbar .tb-mode',
  'note desk': '.toolbar .tb-mode',
  'project desk': '.toolbar .tb-mode',
  'task desk': '.toolbar .tb-mode',
  'main stage': 'main .win__stagebtn',
  launcher: '.toolbar .tb-launcher',
  // V177 (F-157 B5 weiter): Sheets im Pad und das Cockpit – nur wenn gerade eines zu sehen ist
  sheet: '.pad .pad__tab',
  'kanban-board': '.pad .sheet--kanban',
  'to-do-liste': '.pad .sheet--todo',
  'eisenhower-matrix': '.sheet--matrix',
  cockpit: '#overview',
};

export function showMeSelector(term: string): string | null {
  return SHOW_ME[termKey(term)] ?? null;
}

/** Erstes sichtbares Element zum Selektor (Breite und Höhe > 0, im Fenster); null, wenn keines. */
/**
 * V175/V180 (F-157 B5): Ort der Meldung „Hier: …“ zum Rahmen (x, y, w, h) im Fenster vw × vh – Meldung am Ort:
 * unter dem Rahmen, sonst darüber, sonst innen unten mittig. Ein großer Rahmen (z. B. „Desk“ unter der Kopfleiste)
 * bekommt die Meldung immer innen unten – darüber läge sie auf Kopfleiste, ES-Zeichen und Desk-Namen.
 */
export function showMeTagPos(x: number, y: number, w: number, h: number, vw: number, vh: number): { top: number; left: number; inside: boolean } {
  const big = w > vw * 0.8 && h > vh * 0.6;
  const below = !big && y + h + 40 < vh;
  const above = !big && y > 44;
  const inside = !below && !above;
  const top = below ? y + h + 6 : above ? y - 38 : y + h - 46;
  const left = inside ? Math.max(8, Math.round(x + w / 2 - 136)) : Math.min(Math.max(8, x), Math.max(8, vw - 280));
  return { top, left, inside };
}

export function findShown(sel: string, doc: Document = document): HTMLElement | null {
  for (const el of Array.from(doc.querySelectorAll<HTMLElement>(sel))) {
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    if (r.bottom < 0 || r.right < 0 || r.top > window.innerHeight || r.left > window.innerWidth) continue;
    if (getComputedStyle(el).visibility === 'hidden') continue;
    return el;
  }
  return null;
}
