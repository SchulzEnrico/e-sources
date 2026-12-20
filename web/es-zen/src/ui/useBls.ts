/** A419: BLS bei Bedarf laden und neu zeichnen, sobald die Daten da sind */
import { useEffect, useState } from 'react';
import { blsReady, loadBls, onBls } from '../model/bls';

export function useBls(want: boolean): boolean {
  const [, tick] = useState(0);
  useEffect(() => onBls(() => tick((x) => x + 1)), []);
  useEffect(() => { if (want && !blsReady()) void loadBls().catch(() => undefined); }, [want]);
  return blsReady();
}
