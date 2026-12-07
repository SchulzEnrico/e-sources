/**
 * V304 (Regel nach dem Datenverlust vom 06.12. 10:16): **Ein Ladefehler speichert nie.** Scheiterte das Lesen des
 * gespeicherten Arbeitsstands (Programmfehler, beschädigte Daten), fiel E-Sources bisher still auf einen leeren Stand
 * zurück, speicherte ihn und gab ihn an den Abgleich weiter – der echte Stand war überschrieben, auch auf den anderen
 * Geräten. Jetzt: der gespeicherte Text bleibt unangetastet (zusätzlich als Rettungskopie), dieses Fenster speichert
 * und gleicht nicht ab, bis es neu geladen ist, und meldet das sichtbar.
 */
let failed: { at: number; error: string } | null = null;
export const RESCUE_PREFIX = 'esource.workspace.rescue.';

export function markLoadFailed(error: unknown, raw: string | null, store: Pick<Storage, 'setItem'> | null = typeof localStorage === 'undefined' ? null : localStorage, now = Date.now()): void {
  failed = { at: now, error: error instanceof Error ? error.message : String(error) };
  if (raw && store) {
    try {
      store.setItem(`${RESCUE_PREFIX}${now}`, raw);
    } catch {
      /* kein Platz – das Original unter dem normalen Schlüssel bleibt ja ohnehin stehen */
    }
  }
}
export const loadFailed = (): { at: number; error: string } | null => failed;
/** Nur für Tests und für einen bewussten Import (der Stand ist dann wieder gewollt). */
export function clearLoadFailed(): void {
  failed = null;
}
