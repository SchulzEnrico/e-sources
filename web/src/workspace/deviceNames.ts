/** A522 (G10): Vorschlag für den Namen dieses Geräts – in der Desktop-App der Name aus macOS oder Windows, im Browser die Art. */
import { cleanName } from './deviceDesks';
import { asGuest } from './guestMode';
import { deviceLabel } from './transfer';

export function shellDevice(w: unknown = typeof window === 'undefined' ? undefined : window): string {
  const n = (w as { esApp?: { geraet?: string } } | undefined)?.esApp?.geraet;
  return typeof n === 'string' ? cleanName(n) : '';
}
export const deviceKindName = (): string => (asGuest() ? 'Gast' : typeof navigator === 'undefined' ? 'Gerät' : deviceLabel(navigator.userAgent, navigator.maxTouchPoints > 1).replace(/ \(Desktop-App\)$/, ''));
