/** A434 (F-282, Lehre 300): beim Prüfen von A433 gefunden – „Übung ersetzen“ ließ den Fokus auf `body` (gleicher Knopf in einer
 * zugeklappten Zeile), „Nicht laden“ im Menü traf den Knopf der Seite dahinter, Zurück im selben Fenster führte nur auf den Titel. */
import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import books from '../ui/Books.tsx?raw';
import keep from '../ui/focusKeep.ts?raw';
import soon from '../ui/focusSoon.ts?raw';
import good from '../ui/Good.tsx?raw';
import mind from '../ui/Mind.tsx?raw';
import often from '../ui/Often.tsx?raw';
import prof from '../ui/ProfileSheets.tsx?raw';
import screen from '../ui/Screen.tsx?raw';
import sheet from '../ui/Sheet.tsx?raw';
import train from '../ui/Train.tsx?raw';
import { usable } from '../ui/focusKeep';

const node = (o: { off?: boolean; rects?: number; closed?: boolean; summary?: boolean }) => {
  const details = { parentElement: null };
  return { matches: () => !!o.off, getClientRects: () => Array(o.rects ?? 1), closest: (s: string) => (s === 'summary' ? (o.summary ? { parentElement: details } : null) : o.closed ? details : null) } as unknown as HTMLElement;
};

describe('A434 Fokus-Netz', () => {
  it('nimmt nie einen Knopf, der keinen Fokus annimmt', () => {
    expect(usable(node({}))).toBe(true);
    expect(usable(node({ off: true }))).toBe(false);
    expect(usable(node({ rects: 0 }))).toBe(false);
    expect(usable(node({ closed: true }))).toBe(false); // im zugeklappten Bereich
    expect(usable(node({ closed: true, summary: true }))).toBe(true); // der Griff zum Aufklappen selbst
  });
  it('springt nicht in eine fremde Listenzeile, nimmt die Überschrift davor und prüft, ob der Fokus ankam', () => {
    expect(keep).toMatch(/\.some\(\(x\) => x\.matches\('li'\)\)/);
    expect(keep).toMatch(/near && !row && root/);
    expect(keep).toMatch(/const over = heads\.find/);
    expect(keep).toMatch(/if \(lost\(\) && head && head !== to\)/);
  });
  it('sucht genaue Ziele zuerst im offenen Fenster', () => {
    expect(soon).toMatch(/\.at\(-1\)\?\.querySelector<HTMLElement>\(sel\) \?\? document\.querySelector/);
    expect(soon).toMatch(/if \(document\.activeElement === t\) return/);
  });
});

describe('A434 Zurück auf den Knopf, aus dem man kam', () => {
  it('Ansichten im selben Fenster: beide Fragebögen-Fenster', () => {
    expect(sheet).toMatch(/trail\.current\.push\(\{ view: was, label \}\)/);
    expect(screen).toMatch(/view=\{res \? \(res\.old \? 'alt' : 'ergebnis'\) : at \? 'bogen' : 'liste'\}/);
    expect(screen).toMatch(/<h3 tabIndex=\{-1\} data-view-start>/);
    expect(screen).not.toMatch(/ref=\{\(e\) => e\?\.focus/); // holte den Fokus bei jedem Neuzeichnen
    expect(mind).toMatch(/view=\{ask\}/); expect(mind).toMatch(/view="liste"/);
  });
  it('Workbook: Überblick und Ändern', () => {
    expect(books.match(/rememberFocus\(\);/g)).toHaveLength(2);
    expect(books).toMatch(/const close = \(\) => \{ forgetFocus\(\); set\(null\); \}/);
  });
  it('Erfahrung ändern: ins Textfeld und zurück auf die Zeile', () => {
    expect(good).toMatch(/focusSoon\(`textarea\[id="\$\{uid\}-x"\]`\)/);
    expect(good).toMatch(/focusSoon\(`\[data-exp="\$\{editing\.id\}"\]`\)/);
  });
  it('Übung ersetzen und entfernen: neue Übung oder Nachbarin', () => {
    expect(train).toMatch(/focusSoon\(`\[id="ex-\$\{nu\.id\}"\] summary`\)/);
    expect(train).toMatch(/shown\[i \+ 1\] \?\? shown\[i - 1\]/);
  });
});

describe('A434 Meldungen höchstens 2 Sekunden', () => {
  it('Gewohnheiten gelöscht: nur „GitHub nicht erreichbar“ bleibt stehen', () => {
    expect(app).toMatch(/if \(how !== 'later'\) wipeT\.current = window\.setTimeout\(\(\) => setWiped\(''\), 2000\)/);
  });
  it('Datei geladen: reine Bestätigung verschwindet, ein Hinweis bleibt', () => {
    expect(prof).toMatch(/if \(!no && !med\) msgT\.current = window\.setTimeout\(\(\) => setMsg\(''\), 2000\)/);
    expect(prof).toMatch(/setFile\(null\); focusSoon\('\[data-load\]'\); const no/);
  });
});

describe('A434 Enrico 21.12. 07:09: Knöpfe', () => {
  it('„Oft genutzt“ klein neben dem Bereichs-Rad, ohne Untertext', () => {
    expect(often).toMatch(/className="often-open"/); expect(often).toMatch(/<span>Oft genutzt<\/span>/);
    expect(app).toMatch(/className="arearow"/);
  });
});
