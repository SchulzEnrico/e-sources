/**
 * A515 (NF-08): Wer an einer Ladestelle eine andere Datei von E-Sources wählt, erfährt, was es ist und wo sie hingehört –
 * statt nur „keine Slot-Datei“. Gilt für „Aus Datei laden …“, Slot, Pad, Layout und Board-Vorlage, seit A516 auch für
 * die Gliederung, Feedback und „Importieren …“ im Projekt.
 */
import { BACKUP_FORMAT } from './fullBackup';
import { FEEDBACK_FILE_FORMAT } from './feedback';
import { TEMPLATE_FORMAT as BOARD_FORMAT } from './boardTemplates';
import { TEMPLATE_FORMAT as OUTLINE_FORMAT } from './outline';
import { DESK_LAYOUT_FORMAT } from './deskLayoutFile';
import { LAYOUT_FORMAT } from './notesLayoutFile';
import { PAD_FORMAT } from './padFile';
import { SLOT_FORMAT } from './slotFile';
import { FILE_KIND_TEXT } from './terms';
import { FILE_FORMAT } from './transfer';

export type FileKind = keyof typeof FILE_KIND_TEXT;

/** Art einer Datei von E-Sources; null = keine davon. */
export function fileKind(text: string): FileKind | null {
  let d: unknown;
  try {
    d = JSON.parse(text);
  } catch {
    return null;
  }
  if (!d || typeof d !== 'object') return null;
  const { format, realm } = d as { format?: unknown; realm?: unknown };
  switch (format) {
    case SLOT_FORMAT: return 'slot';
    case PAD_FORMAT: return 'pad';
    case DESK_LAYOUT_FORMAT: return 'deskLayout';
    case LAYOUT_FORMAT: return realm === 'tasks' ? 'taskLayout' : 'noteLayout';
    case BOARD_FORMAT: return 'board';
    case OUTLINE_FORMAT: return 'outline';
    case FEEDBACK_FILE_FORMAT: return 'feedback';
    case FILE_FORMAT: case BACKUP_FORMAT: return 'desks';
    default: return null;
  }
}
/** Was die Datei ist und wo man sie lädt; null = unbekannt oder genau die erwartete Art `want`. */
export function wrongFile(text: string, want?: FileKind): string | null {
  const k = fileKind(text);
  return k && k !== want ? FILE_KIND_TEXT[k] : null;
}
