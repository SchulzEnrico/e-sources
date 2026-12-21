/** A446: erster Aufruf über einen QR-Code und Pflicht-Sternchen in der Arbeitskarte */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('A446 QR-Code beim allerersten Öffnen', () => {
  const app = readFileSync('src/App.tsx', 'utf8');
  it('vor dem Wechsel in den Project Desk entsteht kein leeres Notizblock-Pad', () => {
    const link = app.indexOf('toProject.current = notesMode;'), skip = app.indexOf('if (toProject.current) { toProject.current = false; return; }'), pad = app.indexOf("if (notesMode && notePads.length === 0 && !offPadsHere) dispatch({ type: 'padNew'");
    expect(link).toBeGreaterThan(0);
    expect(skip).toBeGreaterThan(link);
    expect(pad).toBeGreaterThan(skip);
  });
  it('das Sternchen der Arbeitskarte steht ohne Abstand am Wort', () => {
    expect(readFileSync('src/App.css', 'utf8')).toContain('.paper--form .pjf__sheet .pjf__req { margin-left: 0; }');
  });
});
