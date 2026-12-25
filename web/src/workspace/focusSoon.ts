/**
 * A515: Fokus auf ein Element, das erst mit dem nächsten Zeichnen entsteht (z. B. die Zeile eines gerade geladenen Pads).
 * Ein einzelnes `requestAnimationFrame` kommt nach einem `await` manchmal zu früh, dann blieb der Fokus auf dem Knopf.
 * Gibt nach `tries` Bildern auf.
 */
export function focusSoon(get: () => HTMLElement | null | undefined, tries = 30): void {
  requestAnimationFrame(() => {
    const el = get();
    if (el) el.focus();
    else if (tries > 1) focusSoon(get, tries - 1);
  });
}
