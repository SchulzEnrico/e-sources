import { describe, expect, it } from 'vitest';
import { backdropClose, outsideBox } from './backdrop';

describe('Dialog schließt nur bei Klick daneben (V224)', () => {
  const box = { left: 100, top: 100, right: 500, bottom: 400 };
  const dlg = { getBoundingClientRect: () => box };
  const ev = (x: number, y: number, target: unknown = dlg, detail = 1) => ({ target, currentTarget: dlg, clientX: x, clientY: y, detail });

  it('Punkt außerhalb, Rand zählt als innen', () => {
    expect(outsideBox(box, 50, 200)).toBe(true);
    expect(outsideBox(box, 300, 450)).toBe(true);
    expect(outsideBox(box, 100, 100)).toBe(false);
    expect(outsideBox(box, 300, 250)).toBe(false);
  });
  it('Klick auf Innenrand oder Bildlaufleiste (Ziel = Dialog, aber im Rechteck) schließt nicht', () => {
    let n = 0;
    const p = backdropClose(() => n++);
    p.onPointerDown(ev(495, 200));
    p.onClick(ev(495, 200));
    expect(n).toBe(0);
  });
  it('Klick auf den Hintergrund schließt', () => {
    let n = 0;
    const p = backdropClose(() => n++);
    p.onPointerDown(ev(50, 50));
    p.onClick(ev(50, 50));
    expect(n).toBe(1);
  });
  it('innen gedrückt, außen losgelassen (Ziehen) schließt nicht', () => {
    let n = 0;
    const p = backdropClose(() => n++);
    p.onPointerDown(ev(300, 250, {}));
    p.onClick(ev(50, 50));
    expect(n).toBe(0);
  });
  it('Neuzeichnen zwischen Drücken und Klick (neue Props) schließt trotzdem', () => {
    let n = 0;
    backdropClose(() => n++).onPointerDown(ev(50, 50));
    backdropClose(() => n++).onClick(ev(50, 50));
    expect(n).toBe(1);
  });
  it('Klick auf ein Element im Dialog und Tastatur-Klick schließen nicht', () => {
    let n = 0;
    const p = backdropClose(() => n++);
    p.onPointerDown(ev(50, 50, {}));
    p.onClick(ev(50, 50, {}));
    p.onPointerDown(ev(50, 50));
    p.onClick(ev(50, 50, dlg, 0));
    expect(n).toBe(0);
  });
});
