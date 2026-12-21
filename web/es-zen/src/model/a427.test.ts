/** A427 (F-282): Kachel-Menü auch für Körper und Arbeit (Offen aus A426), Fokus aus der Zeile „aus dem Plan“ auf das Mittel */
import { describe, expect, it } from 'vitest';
import app from '../App.tsx?raw';
import oftenUi from '../ui/Often.tsx?raw';
import tileUi from '../ui/TileMenu.tsx?raw';
import bodyUi from '../ui/Body.tsx?raw';
import workUi from '../ui/Work.tsx?raw';
import medsUi from '../ui/Meds.tsx?raw';
import * as G from './guide';
import sheetUi from '../ui/Sheet.tsx?raw';

describe('A427 Kachel-Menü für feste Kacheln', () => {
  it('ein Baustein für langes Drücken, Rechtsklick und Kontextmenü-Taste', () => {
    expect(tileUi).toMatch(/export function useHold\(/);
    expect(tileUi).toMatch(/e\.key === 'ContextMenu' \|\| \(e\.shiftKey && e\.key === 'F10'\)/);
    expect(tileUi).toMatch(/const hold = useHold\(props\.onMenu, props\.onOpen\)/);
  });
  it('Körper- und Arbeits-Kacheln öffnen das Menü über useHold, Stecknadel bleibt', () => {
    expect(bodyUi).toMatch(/useHold\(props\.onMenu, props\.onOpen\)/);
    expect(bodyUi).toMatch(/O\.isPinned\(p, `v:\$\{k\}`\)/);
    expect(workUi).toMatch(/useHold\(props\.onMenu && \(\(\) => props\.onMenu!\('w:arbeit'\)\), props\.onWork\)/);
    expect(workUi).toMatch(/useHold\(props\.onMenu && \(\(\) => props\.onMenu!\('t:schlaf'\)\), props\.onSleep\)/);
    expect(app).toMatch(/onMenu=\{\(key\) => setOpen\(\{ kind: 'fixmenu', key \}\)\}/);
    expect(app).toMatch(/onMenu=\{\(k\) => setOpen\(\{ kind: 'fixmenu', key: `v:\$\{k\}` \}\)\}/);
  });
  it('FixedMenu: Eintragen, Anheften mit derselben Kennung wie „Oft genutzt“, kein Entfernen oder Verschieben', () => {
    const m = tileUi.slice(tileUi.indexOf('export function FixedMenu'), tileUi.indexOf('export function TileMenu'));
    expect(m).toMatch(/O\.togglePin\(x, props\.pinKey\)/);
    expect(m).toMatch(/place="Kachel-Menü"/);
    expect(m).not.toMatch(/removeTile|moveTile/);
    expect(app).toMatch(/<FixedMenu profile=\{profile\} pinKey=\{open\.key\}/);
  });
  it('Hilfe kennt Anheften und „Werte auswählen“ im Kachel-Menü, ohne Gedankenstrich', () => {
    for (const id of ['ka-pin', 'ka-body']) { const t = G.TOPICS.find((x) => x.id === id)!; expect(t).toBeTruthy(); expect(`${t.what} ${t.how ?? ''}`).not.toMatch(/ – /); }
  });
  it('Zeile „aus dem Plan“: Fokus in „Oft genutzt“ auf dieses Mittel (Kennung und Uhrzeit)', () => {
    expect(app).toMatch(/setOpen\(\{ kind: 'often', med: \{ id: r\.k\.med/);
    expect(app).toMatch(/med=\{open\.med\}/);
    expect(medsUi).toMatch(/data-medrow=\{r\.med\.id\} data-slot=\{r\.slot \?\? ''\}/);
    expect(oftenUi).toMatch(/\[data-medrow="\$\{CSS\.escape\(props\.med!\.id\)\}"\]/);
  });
  it('Enrico 19:26: kein Reiter am Rand mehr, Knopf oben auf „Eintragen“, Fenster unter dem Kopf der App', () => {
    expect(oftenUi).not.toMatch(/className="often-tab"/);
    expect(oftenUi).toMatch(/export function OftenButton/);
    expect(app).not.toMatch(/<OftenTab/);
    expect(app).toMatch(/<div className="arearow">\s*<ModeDial bare label="Was möchtest du eintragen\?"[^>]*>\s*<OftenButton/); // A434: neben dem Rad
    expect(sheetUi).toMatch(/querySelector\('\.pad__head--main'\)\?\.getBoundingClientRect\(\)\.bottom/);
    expect(sheetUi).toMatch(/setProperty\('--top'/);
    const t = G.TOPICS.find((x) => x.id === 'al-often')!;
    expect(t.at).toBe('.often-open'); expect(t.what).not.toMatch(/Reiter|rechten Rand/);
    expect(medsUi).not.toMatch(/am rechten Rand/);
  });
});
