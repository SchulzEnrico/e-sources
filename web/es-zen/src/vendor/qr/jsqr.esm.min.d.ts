export interface QRCode { data: string; version: number }
export interface Options { inversionAttempts?: 'dontInvert' | 'onlyInvert' | 'attemptBoth' | 'invertFirst' }
declare function jsQR(data: Uint8ClampedArray, width: number, height: number, o?: Options): QRCode | null;
export default jsQR;
