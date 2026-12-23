import type { ScreenSetup } from './screen';
import type { Zone } from './tree';

/** A484 (F-286): Was gezogen wird. `whole` = ganzer Slot, sonst ein einzelnes Portal aus einem Stack. */
export interface DragWhat {
  id: string;
  ids: string[];
  whole: boolean;
  name: string;
  from: ScreenSetup;
}
/** Stelle im Ziel-Desk. `ok` = hier lässt es sich ablegen. */
export interface Hit {
  target: string;
  zone: Zone;
  ok: boolean;
}
