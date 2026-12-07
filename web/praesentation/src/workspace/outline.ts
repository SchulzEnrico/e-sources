/**
 * F-253 (V225, Doc V225 „ICB4-Blätter gegen den Report“, entschieden 08:06): Gliederung einer Vorlage frei anpassen –
 * Reihenfolge, Einrückung, Nummer, Titel, Untertitel, Ausblenden, automatische Nummern. Inhalte hängen an der
 * Blatt-Kennung, nicht an der Nummer: Umsortieren ändert keine Daten. Die mitgelieferte Vorlage bleibt unverändert;
 * zum Anpassen entsteht eine Kopie (`copyTemplate`).
 */
import { REST_TEXT as R } from './terms';
import type { FormDef, FormTemplate, Workspace } from './types';
import { BUILT_IN_IDS, TEMPLATES_MAX, outlineNumbers, parseFormTemplates, setTemplate, templatesOf } from './formKit';

export type OutlineOp =
  | { kind: 'move'; form: string; by: number }
  | { kind: 'indent'; form: string; by: 1 | -1 }
  | { kind: 'off'; form: string; off: boolean }
  | { kind: 'text'; form: string; name?: string; sub?: string; chapter?: string }
  | { kind: 'auto'; on: boolean }
  | { kind: 'rename'; name: string };

/** Mitgelieferte Vorlagen lassen sich nicht ändern, nur kopieren. */
/** F-253 Schritt 3 (V227): alle drei mitgelieferten Vorlagen – GPM Level D, Report 2020, ICB 4.0 */
export const isBuiltIn = (tid: string): boolean => BUILT_IN_IDS.includes(tid);

/** Vorlage kopieren (ohne Projekt) – Name eindeutig, höchstens TEMPLATES_MAX eigene. */
export function copyTemplate(ws: Workspace, fromId: string, name: string, tid: string): Workspace | null {
  const src = templatesOf(ws).find((t) => t.id === fromId);
  const n = name.trim().slice(0, 60);
  if (!src || !n || !tid || (ws.formTemplates?.length ?? 0) >= TEMPLATES_MAX) return null;
  if (templatesOf(ws).some((t) => t.id === tid || t.name.toLowerCase() === n.toLowerCase())) return null;
  const copy: FormTemplate = { ...(JSON.parse(JSON.stringify(src)) as FormTemplate), id: tid, name: n };
  return { ...ws, formTemplates: [...(ws.formTemplates ?? []), copy] };
}

/** Freier Name für eine Kopie: „Name (Kopie)“, „Name (Kopie 2)“ … */
export function copyName(ws: Workspace, base: string): string {
  const taken = new Set(templatesOf(ws).map((t) => t.name.toLowerCase()));
  const root = `${base.slice(0, 50)} (Kopie`;
  for (let i = 1; i < 100; i++) {
    const n = i === 1 ? `${root})` : `${root} ${i})`;
    if (!taken.has(n.toLowerCase())) return n;
  }
  return `${root} ${Date.now() % 1000})`;
}

const clean = (v: string | undefined, max: number): string | undefined => (v === undefined ? undefined : v.replace(/\s+/g, ' ').trim().slice(0, max));

/** Eine Änderung an der Gliederung; `null`, wenn nichts zu tun ist oder die Vorlage mitgeliefert ist. */
export function editOutline(ws: Workspace, tid: string, op: OutlineOp): Workspace | null {
  if (isBuiltIn(tid)) return null;
  const list = ws.formTemplates ?? [];
  const at = list.findIndex((t) => t.id === tid);
  if (at < 0) return null;
  const t = list[at];
  const next = apply(t, op);
  if (!next || next === t) return null;
  const formTemplates = list.slice();
  formTemplates[at] = next;
  return { ...ws, formTemplates };
}

function apply(t: FormTemplate, op: OutlineOp): FormTemplate | null {
  if (op.kind === 'rename') {
    const n = clean(op.name, 60);
    return n && n !== t.name ? { ...t, name: n } : null;
  }
  if (op.kind === 'auto') {
    if (!!t.auto === op.on) return null;
    if (op.on) return { ...t, auto: true };
    // aus: die gezählten Nummern bleiben als eigene stehen – nichts springt
    const nums = outlineNumbers(t);
    const { auto: _a, ...rest } = t;
    void _a;
    return { ...rest, forms: t.forms.map((f) => (nums.has(f.id) ? { ...f, chapter: nums.get(f.id)! } : f)) };
  }
  const i = t.forms.findIndex((f) => f.id === op.form);
  if (i < 0) return null;
  const f = t.forms[i];
  const put = (g: FormDef): FormTemplate => {
    const forms = t.forms.slice();
    forms[i] = g;
    return { ...t, forms };
  };
  if (op.kind === 'move') {
    // Deckblatt bleibt vorn; nichts rückt vor das Deckblatt
    const first = t.forms[0]?.id === 'cover' ? 1 : 0;
    if (f.id === 'cover') return null;
    const to = Math.max(first, Math.min(t.forms.length - 1, i + Math.trunc(op.by)));
    if (to === i) return null;
    const forms = t.forms.slice();
    forms.splice(i, 1);
    forms.splice(to, 0, f);
    return { ...t, forms };
  }
  if (op.kind === 'indent') {
    if (f.id === 'cover') return null;
    const d = (f.depth ?? 0) + op.by;
    // höchstens eine Ebene tiefer als das sichtbare Blatt davor
    const prev = t.forms.slice(0, i).reverse().find((x) => !x.off && x.id !== 'cover');
    const max = prev ? Math.min(2, (prev.depth ?? 0) + 1) : 0;
    const nd = Math.max(0, Math.min(max, d));
    if (nd === (f.depth ?? 0)) return null;
    const { depth: _d, ...rest } = f;
    void _d;
    return put(nd ? { ...rest, depth: nd as 1 | 2 } : rest);
  }
  if (op.kind === 'off') {
    if (!!f.off === op.off) return null;
    const { off: _o, ...rest } = f;
    void _o;
    return put(op.off ? { ...rest, off: true } : rest);
  }
  // text
  const name = clean(op.name, 80);
  const sub = clean(op.sub, 160);
  const chapter = clean(op.chapter, 12);
  const g: FormDef = { ...f };
  if (name !== undefined && name) g.name = name;
  if (chapter !== undefined) g.chapter = chapter;
  if (sub !== undefined) {
    if (sub) g.sub = sub;
    else delete g.sub;
  }
  return g.name === f.name && g.chapter === f.chapter && g.sub === f.sub ? null : put(g);
}

/** F-253 Schritt 2 (V226): Aktionen des Fensters „Gliederung“ – über `{ type: 'form' }` im Reducer. */
export type OutlineAction =
  | { op: 'outline'; tid: string; edit: OutlineOp }
  | { op: 'copyTemplate'; pid: string; from: string; name: string; id: string; at: number }
  | { op: 'outlineUndo'; template: FormTemplate; pid?: string; prevTemplate?: string; at: number }
  | { op: 'importTemplate'; pid: string; template: FormTemplate; at: number };

export const isOutlineAction = (o: { op: string }): o is OutlineAction => o.op === 'outline' || o.op === 'copyTemplate' || o.op === 'outlineUndo' || o.op === 'importTemplate';

export function applyOutline(ws: Workspace, o: OutlineAction): Workspace {
  if (o.op === 'outline') return editOutline(ws, o.tid, o.edit) ?? ws;
  if (o.op === 'importTemplate') {
    // F-253 Schritt 4 B (V228): eingelesene Vorlage aufnehmen, das Projekt nutzt sie gleich
    const list = ws.formTemplates ?? [];
    if (list.length >= TEMPLATES_MAX || templatesOf(ws).some((t) => t.id === o.template.id)) return ws;
    return setTemplate({ ...ws, formTemplates: [...list, JSON.parse(JSON.stringify(o.template)) as FormTemplate] }, o.pid, o.template.id, o.at);
  }
  if (o.op === 'copyTemplate') {
    // Kopie anlegen und das Projekt gleich darauf umstellen – so wirkt jede weitere Änderung sofort auf dem Blatt
    const next = copyTemplate(ws, o.from, o.name, o.id);
    return next ? setTemplate(next, o.pid, o.id, o.at) : ws;
  }
  // Rückgängig: Vorlage wie vorher (fehlt sie, war es die Kopie – dann weg damit und das Projekt zurück)
  const list = ws.formTemplates ?? [];
  const at = list.findIndex((t) => t.id === o.template.id);
  if (o.prevTemplate !== undefined && o.pid) {
    const rest = list.filter((t) => t.id !== o.template.id);
    const back = { ...ws, formTemplates: rest.length ? rest : undefined };
    if (!rest.length) delete back.formTemplates;
    return setTemplate(back, o.pid, o.prevTemplate, o.at);
  }
  if (at < 0) return ws;
  const formTemplates = list.slice();
  formTemplates[at] = JSON.parse(JSON.stringify(o.template)) as FormTemplate;
  return { ...ws, formTemplates };
}

/** Format eines Blatts in Worten (Spalte „Format“ im Fenster „Gliederung“). */
export const formatOf = (f: FormDef): 'table' | 'fields' | 'record' | 'chart' | 'portfolio' | 'figure' => f.layout;

// ---------------------------------------------------------------- F-253 Schritt 4 B (V228, Doc V225 R6): Vorlage als Datei

/** Kennung im Kopf der Datei – daran erkennt E-Sources beim Einlesen eine Vorlage. */
export const TEMPLATE_FORMAT = 'e-sources-vorlage';

/** Vorlage als JSON-Datei (lesbar eingerückt). Auch mitgelieferte Vorlagen lassen sich sichern. */
export function templateFile(t: FormTemplate, now = Date.now()): string {
  const template: FormTemplate = JSON.parse(JSON.stringify({ id: t.id, name: t.name, ...(t.auto ? { auto: true } : {}), forms: t.forms })) as FormTemplate;
  return `${JSON.stringify({ format: TEMPLATE_FORMAT, version: 1, saved: new Date(now).toISOString(), template }, null, 2)}\n`;
}

/** Dateiname zum Sichern: „Vorlage – <Name>.json“ ohne Zeichen, die Dateisysteme nicht mögen. */
export const templateFileName = (t: FormTemplate): string => `Vorlage – ${t.name.replace(/[\\/:*?"<>|]+/g, '-').trim().slice(0, 60) || 'E-Sources'}.json`;

/** Freier Name für eine eingelesene Vorlage: gleicher Name, sonst „Name (2)“, „Name (3)“ … */
export function importName(ws: Workspace, base: string): string {
  const taken = new Set(templatesOf(ws).map((t) => t.name.toLowerCase()));
  const b = base.trim().slice(0, 54) || R.importedTemplate;
  if (!taken.has(b.toLowerCase())) return b;
  for (let i = 2; i < 100; i++) if (!taken.has(`${b} (${i})`.toLowerCase())) return `${b} (${i})`;
  return `${b} (${Date.now() % 1000})`;
}

export type TemplateReadError = 'json' | 'format' | 'full';
/**
 * Liest eine Vorlagen-Datei. Nimmt die eigene Datei ({ format, template }), eine nackte Vorlage ({ name, forms })
 * und eine Sicherung des ganzen Arbeitsbereichs ({ formTemplates: [...] } – dann die erste). Geprüft wird wie beim
 * Laden des Arbeitsbereichs (`parseFormTemplates`): unbekannte Blätter, Spalten und Felder fallen weg.
 * Die Vorlage bekommt immer eine neue Kennung – sie überschreibt nie eine vorhandene, auch keine mitgelieferte.
 */
export function readTemplateFile(ws: Workspace, text: string, id: string): { template: FormTemplate } | { error: TemplateReadError } {
  if ((ws.formTemplates?.length ?? 0) >= TEMPLATES_MAX) return { error: 'full' };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: 'json' };
  }
  const obj = data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
  const raw = obj?.template ?? (Array.isArray(obj?.formTemplates) ? (obj?.formTemplates as unknown[])[0] : obj);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { error: 'format' };
  const [t] = parseFormTemplates([{ ...(raw as Record<string, unknown>), id: '__import__' }]);
  if (!t) return { error: 'format' };
  return { template: { ...t, id, name: importName(ws, t.name) } };
}
