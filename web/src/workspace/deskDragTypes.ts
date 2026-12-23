import type { ScreenSetup } from './screen';
import type { TabAt } from './tabDrag';
import type { Zone } from './tree';

/** A484 (F-286): Was gezogen wird. `whole` = ganzer Slot, sonst ein einzelnes Portal aus einem Stack. */
export interface DragWhat {
  id: string;
  ids: string[];
  whole: boolean;
  name: string;
  from: ScreenSetup;
  /** A485: Pad oder nur ein Sheet daraus. Größe und Griffstelle in Pixeln. */
  pad?: { id: string; sheet?: string; w: number; h: number; gx: number; gy: number };
  /** A485: Tab. `fixed` = sein Portal darf den Platz nicht verlassen (feste Main Stage, Gast). */
  tab?: { panel: string; id: string; fixed?: boolean };
}
/** Stelle im Ziel-Desk. `ok` = hier lässt es sich ablegen. */
export interface Hit {
  target: string;
  zone: Zone;
  ok: boolean;
  /** A485: Stelle für einen Tab. */
  tab?: TabAt;
}
