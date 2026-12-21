/** A433 (F-282, Lehre 299): beim Prüfen von A432 gefunden – nach Profil anlegen/löschen, „Behalten“, „Abbrechen“ und dem Zurücknehmen
 * einer Einwilligung lag der Fokus auf `body`. Ein Netz für die ganze App (`focusKeep.ts`), dazu genaue Ziele. */
import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import main from '../main.tsx?raw';
import keep from '../ui/focusKeep.ts?raw';
import meds from '../ui/Meds.tsx?raw';
import prof from '../ui/ProfileSheets.tsx?raw';
import train from '../ui/Train.tsx?raw';
import { headOf } from '../ui/focusKeep';

/** kleinster Ersatz für ein Element (ohne jsdom) */
const el = (o: { on?: boolean; heads?: { h: string; shown?: boolean }[]; kids?: unknown[] }) => {
  const x = { isConnected: o.on ?? true, contains: (y: unknown) => (o.kids ?? []).includes(y),
    querySelectorAll: (sel: string) => (o.heads ?? []).filter((h) => sel.split(', ').includes(h.h)).map((h) => ({ ...h, getClientRects: () => (h.shown === false ? [] : [1]) })),
    querySelector: (sel: string) => { for (const s of sel.split(', ')) { const f = (o.heads ?? []).find((h) => h.h === s); if (f) return f; } return null; } };
  return x as unknown as Element;
};

describe('A433 Fokus-Netz', () => {
  it('nimmt die Überschrift der nächsten Umgebung, die es noch gibt', () => {
    const gone = el({ on: false, heads: [{ h: 'h3' }] }); const near = el({ heads: [{ h: 'h4' }] }); const root = el({ heads: [{ h: 'h2' }], kids: [near] });
    expect(headOf([gone, near, root], root)).toMatchObject({ h: 'h4' });
  });
  it('überspringt Versteckte und nimmt den Namen der App (h1) nur, wenn sonst nichts da ist', () => {
    const root = el({ heads: [{ h: 'h1' }, { h: 'h3', shown: false }, { h: 'h2' }] });
    expect(headOf([root], root)).toMatchObject({ h: 'h2' });
    const start = el({ heads: [{ h: 'h1' }] }); expect(headOf([start], start)).toMatchObject({ h: 'h1' });
  });
  it('bleibt im offenen Fenster: Umgebungen außerhalb zählen nicht', () => {
    const page = el({ heads: [{ h: 'h3' }] }); const dialog = el({ heads: [{ h: 'h2' }] });
    expect(headOf([page], dialog)).toMatchObject({ h: 'h2' });
  });
  it('läuft ab dem Start, greift nur bei wirklich verlorenem Fokus und lässt bewusstes Wegklicken in Ruhe', () => {
    expect(main).toMatch(/watchFocus\(\);/);
    expect(keep).toMatch(/if \(!last \|\| alive\(last\) \|\| !\(lost\(\) \|\| document\.activeElement === last\.el\)\) return/);
    expect(keep).toMatch(/lost\(\) && alive\(was\)\) last = null/);
    expect(keep).toMatch(/if \(keys\) to\.scrollIntoView/);
  });
});

describe('A433 genaue Ziele', () => {
  it('Profilwechsel: Menü-Knopf mit dem Namen, ohne Profil „Willkommen“ – nie beim ersten Öffnen', () => {
    expect(app).toMatch(/if \(wasId\.current === profile\?\.id\) return/);
    expect(app).toMatch(/if \(focusLost\(\)\) focusSoon\(profile \? '\.pad__head--main \[data-fb="Menü"\]' : '\.pad--start h1'\)/);
    expect(app).toMatch(/className="btn who" data-fb="Menü"/);
  });
  it('Gewohnheiten zurückgenommen oder abgelehnt', () => {
    expect(app).toMatch(/setWiped\(WIPED\[how\]\); focusSoon\('\.consent\[aria-label="Einwilligung für den Bereich Gewohnheiten"\] > h3'\)/);
    expect(app).toMatch(/onNo=\{\(\) => \{ setArea\('essen'\); focusSoon\(/);
  });
  it('Nachfragen beginnen beim harmlosen Knopf', () => {
    expect(meds).toMatch(/autoFocus onClick=\{\(\) => setAsk\(false\)\}>Abbrechen/);
    expect(train).toMatch(/autoFocus onClick=\{\(\) => setSure\(false\)\}>Nein</);
    expect(prof).toMatch(/setFile\(null\); focusSoon\('\[data-load\]'\); \}\}>Nicht laden/);
  });
});
