/** Wer den Untersuchen-Slot öffnen darf: nur E-Sources selbst (online und beim Entwickeln). */
export const HOME = ['https://schulzenrico.github.io', 'http://localhost:2910'];

/**
 * Ursprung von E-Sources, wenn diese Seite direkt in einem Portal liegt, sonst null. Rahmen in Rahmen und jede Seite
 * außerhalb von E-Sources bleiben unberührt. `ancestorOrigins` füllt der Browser, die Seite kann es nicht fälschen.
 */
export function homeOf(origins: ArrayLike<string>, home: readonly string[] = HOME): string | null {
  return origins.length === 1 && home.includes(origins[0]) ? origins[0] : null;
}
