/**
 * A467 (F-200): Verbindung vom untersuchten Portal zum Untersuchen-Slot. Der Slot kann an einem anderen Ort stehen als die
 * Seite; das Portal meldet hier Rahmen, Adresse und Stand (`key` ändert sich bei Neuladen, anderem Tab und Aufwachen).
 */
import { useSyncExternalStore } from 'react';

export interface InspectSource {
  key: string;
  url?: string;
  frame: () => HTMLIFrameElement | null;
  /** A479: Entwicklerwerkzeuge einer fremden Seite in der Desktop-App */
  tools?: () => void;
  /** andere Adresse in diesem Portal öffnen (Umleitung für lokale Seiten) */
  navigate: (url: string) => void;
}
const map = new Map<string, InspectSource>();
const heard = new Set<() => void>();
const tell = () => heard.forEach((f) => f());

export function publishSource(id: string, src: InspectSource): void {
  map.set(id, src);
  tell();
}
export function dropSource(id: string): void {
  if (map.delete(id)) tell();
}
const listen = (f: () => void) => (heard.add(f), () => void heard.delete(f));
export const useInspectSource = (id: string): InspectSource | undefined => useSyncExternalStore(listen, () => map.get(id));
