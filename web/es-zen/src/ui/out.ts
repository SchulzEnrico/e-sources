/**
 * A376 (Doc A376 G6): Dateien verlassen ES-zen nur hierüber. Als Gast ab Werk gesperrt – eine Datei bliebe im Ordner
 * „Downloads“ des fremden Geräts liegen. Ausnahme nur nach Rückfrage je Datei (`OutAskHost` in Guest.tsx).
 */
import { shareOrDownload as raw } from '../../../src/workspace/fileOut';
import { isGuest } from '../model/keep';

let ask: ((name: string) => Promise<boolean>) | null = null;
export const setOutAsk = (f: ((name: string) => Promise<boolean>) | null) => { ask = f; };
/** Wie `shareOrDownload` aus E-Sources; als Gast ohne Zustimmung 'shared' (dann meldet niemand „gesichert“) */
export async function shareOrDownload(blob: Blob, name: string, mime = blob.type): Promise<'shared' | 'saved'> {
  if (isGuest() && !(await (ask ? ask(name) : Promise.resolve(false)))) return 'shared';
  return raw(blob, name, mime);
}
