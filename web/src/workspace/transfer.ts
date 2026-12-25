import { REST_TEXT as R } from './terms';
import { parseWorkspace, type SyncMeta } from './storage';
import type { Workspace } from './types';
import { PARTS, type PartId, type Selection, isAll, partialWorkspace } from './transferParts';
import { FIXED_TEXT } from './terms';
import { asGuest } from './guestMode';

/**
 * F-121: Abgleich zwischen Geräten per JSON-Datei, bis der Server (F-81) kommt.
 *
 * Regel: Die geladene Datei ersetzt die Arbeitsfläche des Geräts. Wurde auf diesem Gerät seit dem
 * letzten Export oder Import etwas geändert und ist dieser Stand neuer als die Datei, wird vorher
 * gefragt.
 */
export const FILE_FORMAT = 'e-sources-arbeitsflaeche';
/**
 * Version 12: Import/Export ohne Verlust (F-230, V118) – eigener Kalender am Projekt `calendar` und mitgeführte
 * Fremddaten `foreign` an Projekt, Vorgang und Person (aus MS Project/iTaskX bzw. Trello); eine ältere App würde
 * sie beim nächsten Speichern verlieren.
 * Version 11: Feedback (F-221, V102, FB11) in `feedback` und `feedbackPrefs`, Ordnung der Umschalt-Räder
 * (F-220 R5) in `wheels` – angeheftet, ausgeblendet, „Automatisch ordnen“; Entscheidungen (F-222, V103,
 * N11) in `decisions` – noch vor der Testphase im selben Format.
 * Version 10: Projekte planen (F-206 Schritt 10, V100, K1–K8) – Dauer `duration` und Planungsart `manual`
 * am Vorgang, Basisplan `baseline` und PSP-Ordnung `order` am Projekt.
 * Version 9: Personen mit Kennfarbe und Ressourcenkalender (F-206 Schritt 8, V94).
 * Version 8: Notizen-Layouts (F-210 Schritt 5, V91) – Pads mit Sheets und Baum je Bildschirm in
 * `deskNotes[desk].board`; ältere Apps würden sie verwerfen.
 * Version 7: Board-Vorlagen (F-206 Schritt 7, BL, V88) und Bedeutung der Kanban-Spalten (V86).
 * Version 6: Notes & Tasks v8 (F-206, V66) – Pads, Projekte, Personen, Anordnungsbeziehungen.
 * Version 5: Notizen und Ansichten (F-206, V62–V64) – ältere Apps kennen sie nicht und lehnen den
 * Stand ab, statt ihn ohne Notizen zu überschreiben (V65). Version 4: Areas mit Namen (F-128, V09).
 * Version 3 (Lesezeichen, V08), 2 (Panels mit Tabs, V07) und 1 werden beim Import umgewandelt.
 * Bei jeder Änderung am Datenmodell, die eine ältere App verlieren würde, hochzählen.
 */
export const FILE_VERSION = 20; // A522 (F-278): eigene Desks je Gerät `deskOwner`, `deskSets`, `devices`; V265 (F-116 Schritt 3): eigene Case-Vorlagen `caseTemplates`; V264 (F-116): Space am Desk `deskSpaces`, eigener Space an Pads/Sheets/Notizen/Dokumenten/Projekten (`space`), `Space.work`, Zeitplan `workPlan`, Stellung `afterWork` (geräteeigen); V222 (F-230 D): Abgleich – `foreign.esid`, `foreign.ms`, `foreign.sent`; V196 (F-90 Rest): eigene Timer-Regeln `timerRules`; V189 (F-248): Dokumente `docs`, Anhang `doc` statt `file`; V169 (F-240): Teil-Dateien mit `parts` (fehlt = ganzer Stand); V129: Regel-Baukasten
export const FILE_NAME = 'e-sources-arbeitsflaeche.json';

export interface TransferFile {
  format: typeof FILE_FORMAT;
  version: number;
  /** Zeitpunkt des Exports (ISO 8601). */
  savedAt: string;
  /** Grobe Gerätebezeichnung, z. B. „Mac“ oder „iPhone“. */
  device: string;
  workspace: Workspace;
  /** F-240 (V169): nur diese Teile – die Datei ergänzt beim Laden statt zu ersetzen; fehlt = ganzer Stand. */
  parts?: PartId[];
}

export function toTransferFile(ws: Workspace, device: string, now = new Date(), sel?: Selection): TransferFile {
  const file: TransferFile = { format: FILE_FORMAT, version: FILE_VERSION, savedAt: now.toISOString(), device, workspace: ws };
  if (!sel || isAll(sel)) return file;
  return { ...file, workspace: partialWorkspace(ws, sel), parts: PARTS.filter((p) => sel.parts.includes(p)) };
}

/** Dateiname: ganzer Stand wie bisher, Teil-Datei mit Zusatz (z. B. „e-sources-projekte.json“). */
export function transferFileName(parts?: PartId[]): string {
  if (!parts) return FILE_NAME;
  const word: Record<PartId, string> = { desks: 'desks', library: 'library', notes: 'notizen', projects: 'projekte', settings: 'einstellungen' };
  return `e-sources-${parts.map((p) => word[p]).join('-')}.json`;
}

/** `newer`: Stand aus einer neueren App-Version – nie überschreiben, erst neu laden. */
export type ReadResult = { ok: true; file: TransferFile } | { ok: false; error: string; newer?: true };

/** Liest den Inhalt einer exportierten Datei und prüft ihn. */
export function readTransferFile(text: string, now = new Date()): ReadResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: FIXED_TEXT.noJson };
  }
  if (!data || typeof data !== 'object') return { ok: false, error: FIXED_TEXT.noState };
  const d = data as Record<string, unknown>;
  if (d.format !== FILE_FORMAT) return { ok: false, error: R.backupNotOurs };
  if (typeof d.version !== 'number' || d.version > FILE_VERSION)
    return { ok: false, newer: true, error: R.newerFile };
  const savedAt = typeof d.savedAt === 'string' && !Number.isNaN(Date.parse(d.savedAt)) ? d.savedAt : null;
  if (!savedAt) return { ok: false, error: R.backupNoTime };
  const ws = parseWorkspace(d.workspace);
  if (!ws) return { ok: false, error: FIXED_TEXT.broken };
  const device = typeof d.device === 'string' ? d.device : FIXED_TEXT.unknownDevice;
  // F-185: Sources ohne Herkunft kommen „aus Import der Arbeitsfläche“ (vom Gerät der Datei)
  const at = new Date(now).toISOString();
  ws.bookmarks = ws.bookmarks.map((b) => (b.origin ? b : { ...b, origin: { via: 'workspace', at, from: device } }));
  const parts = Array.isArray(d.parts) ? PARTS.filter((p) => (d.parts as unknown[]).includes(p)) : undefined;
  if (parts && !parts.length) return { ok: false, error: FIXED_TEXT.nothingChosen };
  return { ok: true, file: { format: FILE_FORMAT, version: d.version, savedAt, device, workspace: ws, ...(parts ? { parts } : {}) } };
}

/** Regel F-121: Muss vor dem Import gefragt werden? */
export function needsConfirm(meta: SyncMeta, fileSavedAt: string): boolean {
  const fileTime = Date.parse(fileSavedAt);
  return meta.changedAt > meta.syncedAt && meta.changedAt > fileTime;
}

/** Grobe Gerätebezeichnung aus der Browserkennung. */
export function deviceLabel(ua: string, touch: boolean): string {
  // A482 (F-285): im Abgleich erkennbar, dass ein fremder Rechner gesendet hat
  return asGuest() ? `${deviceKind(ua, touch)} (Gast)` : deviceKind(ua, touch);
}
function deviceKind(ua: string, touch: boolean): string {
  // A480: App und Browser auf demselben Mac sind beim Abgleich zwei Geräte
  if (/Electron\//.test(ua)) return /Macintosh/.test(ua) ? 'Mac (Desktop-App)' : /Windows/.test(ua) ? 'Windows (Desktop-App)' : 'Desktop-App';
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && touch)) return 'iPad';
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'Android-Handy' : 'Android-Tablet';
  if (/Macintosh/.test(ua)) return 'Mac';
  if (/Windows/.test(ua)) return 'Windows-PC';
  if (/Linux/.test(ua)) return 'Linux-PC';
  return 'Gerät';
}
