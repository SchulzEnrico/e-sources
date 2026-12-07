/**
 * V271 (Enrico 05.12.: Testphase ab 07.12. – „mit der ich direkt arbeiten kann“): Erinnerung an eine Sicherung.
 * Ohne automatischen Abgleich liegen die Daten nur in diesem Browser. Gibt es Änderungen, die älter als
 * BACKUP_DAYS Tage und noch nicht gesichert sind, zeigt die Kopfleiste ganz rechts den Knopf „Sichern“.
 */
import type { SyncMeta } from './storage';

export const BACKUP_DAYS = 3;
const DAY = 24 * 60 * 60 * 1000;

/** Tage seit der letzten Sicherung, wenn eine fällig ist; sonst null. */
export function backupDue(meta: SyncMeta, now: number, syncOn: boolean): number | null {
  if (syncOn || meta.changedAt <= meta.syncedAt) return null;
  const since = meta.syncedAt || meta.changedAt;
  const days = Math.floor((now - since) / DAY);
  return days >= BACKUP_DAYS ? days : null;
}
