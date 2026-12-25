/**
 * A525 (F-291): Was die Library beim Öffnen von App.tsx braucht. App.tsx setzt es bei jedem Zeichnen, damit Cockpit und Portal-Library
 * dieselben Wege nutzen und nichts durch alle Ebenen gereicht wird.
 */
import type { Bookmark } from './types';

export interface LibOps {
  /** Portale dieses Desks für „Öffnen in …“ */
  targets: () => { id: string; name: string; full: boolean }[];
  /** Öffnen: ohne `to` dort, wo die Seite schon offen ist, sonst im aktiven Portal. `stay` = Cockpit bleibt offen. */
  open: (items: readonly Bookmark[], to: string | null, stay: boolean) => void;
  /** im Browser bzw. in einem eigenen Fenster */
  outside: (b: Bookmark) => void;
}
export const libOps: { current: LibOps | null } = { current: null };
