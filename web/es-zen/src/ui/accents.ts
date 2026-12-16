import { ACCENTS as ALL } from '../../../src/workspace/look';
/** Akzentfarben aus E-Sources – ohne die, die zu einem der alten Systemdesigns gehören */
export const ACCENTS = ALL.filter((a) => !a.theme);
export const colorNameOf = (hex: string): string => ACCENTS.find((a) => a.hex === hex)?.name ?? `Eigene Farbe ${hex}`;
