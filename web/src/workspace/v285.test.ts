import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as No from './notes';
import * as Sh from './sheets';

const read = async (rel: string): Promise<string> => {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  return String(fs.readFileSync(String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src/' + rel, 'utf8'));
};

/** V285 (allgemeine Regel „Meldungen am Ort“): wo steht die Meldung zu einem Eintrag? */
describe('V285 Meldung am Ort des Eintrags', () => {
  it('Eintrag noch da → gleich darunter', () => {
    expect(Sh.noticeSpot(['a', 'b', 'c'], { id: 'b', at: 1 })).toEqual({ kind: 'after', at: 1 });
  });
  it('Eintrag fort → an seiner alten Stelle, vor dem Nachrücker', () => {
    expect(Sh.noticeSpot(['a', 'c'], { id: 'b', at: 1 })).toEqual({ kind: 'before', at: 1 });
  });
  it('letzter Eintrag fort → am Ende; ohne Stelle → wie bisher', () => {
    expect(Sh.noticeSpot(['a'], { id: 'b', at: 1 })).toEqual({ kind: 'end' });
    expect(Sh.noticeSpot(['a'], null)).toEqual({ kind: 'none' });
  });
  it('To-do, Kanban und Matrix setzen „Verschieben nach …“ unter den Eintrag und die Meldung an die Stelle', async () => {
    for (const f of ['components/SheetViews.tsx', 'components/KanbanSheet.tsx', 'components/MatrixSheet.tsx']) {
      const s = await read(f);
      expect(s).toContain('Sh.noticeSpot(');
      expect(s).toMatch(/__moverow/);
      expect(s).toMatch(/__msgrow/);
    }
  });
  it('Rückgängig in einer Meldungszeile sucht den Fokus ab der Liste (die Zeile verschwindet)', async () => {
    expect(await read('components/SheetViews.tsx')).toContain("closest(':not(li)')");
  });
});

/** V285 (Enrico: „Ich will, dass das Aufgaben in E-Sources werden“): mehrere Zeilen einfügen → je Zeile eine Aufgabe. */
describe('V285 Zeilen einfügen', () => {
  it('Liste mit Zeichen und leeren Zeilen', () => {
    expect(Sh.pasteItems('- Brot\n\n* Milch\n1. Eier\n- [ ] Käse').map((i) => i.title)).toEqual(['Brot', 'Milch', 'Eier', 'Käse']);
  });
  it('eine Zeile fügt normal ein', () => {
    expect(Sh.pasteItems('nur eine Zeile')).toEqual([]);
  });
  it('Tabellenzeilen aus dem Doc: Nummer in den Titel, übrige Spalten mit Spaltenkopf in den Text, leere fallen weg', () => {
    const t = 'Nr\tWas tun\tErwartet\tBefund Enrico\n62\tPad öffnen\tLeiste einzeilig\t\n63\tV drücken\tLeiste unter dem Eintrag\t';
    expect(Sh.pasteItems(t)).toEqual([
      { title: '62. Pad öffnen', body: 'Erwartet: Leiste einzeilig' },
      { title: '63. V drücken', body: 'Erwartet: Leiste unter dem Eintrag' },
    ]);
  });
  it('Tabelle als HTML (Doc, Word, Excel): jede Zeile eine Aufgabe, nicht jede Zelle', () => {
    const h = '<table><tr><th><p>Nr</p></th><th><p>Was tun</p></th><th><p>Erwartet</p></th><th><p>Befund Enrico</p></th></tr>'
      + '<tr><td><p>1</p></td><td><p>Seite neu laden</p></td><td><p>Tour &amp; Hilfe</p></td><td><p></p></td></tr>'
      + '<tr><td>2</td><td>Tab öffnen</td><td>Seite öffnet</td><td></td></tr></table>';
    expect(Sh.pasteItems(Sh.tableText(h))).toEqual([
      { title: '1. Seite neu laden', body: 'Erwartet: Tour & Hilfe' },
      { title: '2. Tab öffnen', body: 'Erwartet: Seite öffnet' },
    ]);
    expect(Sh.tableText('<p>keine Tabelle</p>')).toBe('');
  });
  it('Markdown-Tabelle mit Trennzeile', () => {
    const t = '| Nr | Was tun | Erwartet |\n| --- | --- | --- |\n| 1 | Laden | Tour |\n| 2 | Tab | Seite |';
    expect(Sh.pasteItems(t).map((i) => i.title)).toEqual(['1. Laden', '2. Tab']);
  });
  it('Aufgabe mit Text: Überschrift plus Absatz', () => {
    const v = No.createView(W.defaultWorkspace(), 'todo', 'Prüfliste', { id: 'pl' });
    const r = Sh.addTask(v.ws, 'pl', 'Prüfen', { id: 't1', body: 'Erwartet: alles gut' })!;
    expect(No.noteById(r.ws, 't1')?.text).toBe('# Prüfen\n\nErwartet: alles gut');
    const k = No.createView(r.ws, 'kanban', 'Board', { id: 'kb' });
    const c = Sh.addTask(k.ws, 'kb', 'Karte', { id: 't2' })!;
    expect(No.noteById(c.ws, 't2')?.text).toBe('# Karte');
  });
  it('To-do-Liste und Kanban nehmen Einfügen an, Meldung mit Rückgängig', async () => {
    expect(await read('components/SheetViews.tsx')).toContain('onPaste={pasteMany}');
    expect(await read('components/KanbanSheet.tsx')).toContain('onPaste={(e) => pasteCards(e, c)}');
  });
});

/** V285 (Enrico 18:13 „Die Schrift in den Stacks usw. kann größer“): lesbare Mindestgröße. */
describe('V285 Lesbare Mindestgröße', () => {
  it('Stack-Namen 13 px, Beischriften 12 px, Chips in der schmalen Leiste schrumpfen nicht', async () => {
    const css = await read('App.css');
    expect(css).toContain('--fs-name: 13px; --fs-aside: 12px;');
    expect(css).toContain('.stack__item, .stack__input { font-size: var(--fs-name); }');
    // V330: Der Streifen „Alle Aufgaben“ zeigt keine Liste mehr (Prüfung in v330.test.ts)
  });
});

/** V285 (F-269, Enrico 18:27 „mach das mal direkt auf, damit ich das in Tasks immer gleich sehe“). */
import * as Pl from './pruefliste';
describe('V285 Prüfliste als To-do-Liste', () => {
  const list = [
    { nr: 1, titel: 'Starttour', schritte: ['Seite neu laden', 'Warten'], erwartet: 'Tour erscheint' },
    { nr: 2, titel: 'Tab', schritte: ['„+“ klicken'], erwartet: 'Seite öffnet' },
  ];
  it('legt die Liste mit Stern an: Titel mit Nummer, Schritte nummeriert, „Erwartet“ darunter', () => {
    const r = Pl.seedPruefliste(W.defaultWorkspace(), { view: false, nrs: [] }, list);
    const v = No.viewById(r.ws, Pl.PRUEFLISTE_VIEW)!;
    expect(v.name).toBe('Prüfliste Testphase');
    expect(v.star).toBe(true);
    expect(v.ids).toEqual(['pruef-1', 'pruef-2']);
    expect(No.noteById(r.ws, 'pruef-1')?.text).toBe('# 1. Starttour\n\n1. Seite neu laden\n2. Warten\n\n**Erwartet:** Tour erscheint');
    expect(No.titleOf(No.noteById(r.ws, 'pruef-1')!)).toBe('1. Starttour');
    expect(r.seen).toEqual({ view: true, nrs: [1, 2], rev: Pl.PRUEF_REV });
  });
  it('ergänzt nur neue Punkte; ein gelöschter Punkt kommt nicht wieder – eine fehlende Liste schon (V304)', () => {
    const a = Pl.seedPruefliste(W.defaultWorkspace(), { view: false, nrs: [] }, list.slice(0, 1));
    const b = Pl.seedPruefliste(a.ws, a.seen, list);
    expect(b.added).toBe(1);
    expect(No.viewById(b.ws, Pl.PRUEFLISTE_VIEW)!.ids).toEqual(['pruef-1', 'pruef-2']);
    // V329: „gelöscht“ heißt Lösch-Vermerk am Stand – ohne Vermerk kommt ein fehlender Punkt wieder
    expect(Pl.seedPruefliste({ ...b.ws, notes: (b.ws.notes ?? []).filter((n) => n.id !== 'pruef-1') }, b.seen, list).added).toBe(1);
    const gone = Pl.markPruefGone(b.ws, { ...b.ws, notes: (b.ws.notes ?? []).filter((n) => n.id !== 'pruef-1') });
    expect(Pl.seedPruefliste(gone, Pl.unionPruefSeen(b.seen, gone.pruef)!, list).added).toBe(0);
    const noView = { ...b.ws, noteViews: (b.ws.noteViews ?? []).filter((v) => v.id !== Pl.PRUEFLISTE_VIEW) };
    // V304 (Enrico 10:20): fehlt die Liste, kommt sie mit ihren Punkten wieder – vorhandene bleiben, fehlende neu
    expect(No.viewById(Pl.seedPruefliste(noView, b.seen, list).ws, Pl.PRUEFLISTE_VIEW)!.ids).toEqual(['pruef-1', 'pruef-2']);
    const empty = { ...noView, notes: [] };
    const back = Pl.seedPruefliste(empty, b.seen, list);
    expect(No.viewById(back.ws, Pl.PRUEFLISTE_VIEW)!.ids).toEqual(['pruef-1', 'pruef-2']);
    expect(back.added).toBe(2);
  });
  it('alte Fassung (ohne Schritte) zieht nach – aber nur, wenn Enrico sie nicht verändert hat', () => {
    const a = Pl.seedPruefliste(W.defaultWorkspace(), { view: false, nrs: [] }, list);
    const old = { ...a.ws, notes: (a.ws.notes ?? []).map((n) => (n.id === 'pruef-1' ? { ...n, text: '# 1. Seite neu laden\n\nErwartet: Tour erscheint' } : n.id === 'pruef-2' ? { ...n, text: '# 2. Tab\n\nErwartet: Seite öffnet\n\nBei mir: ok' } : n)) };
    const r = Pl.seedPruefliste(old, { view: true, nrs: [1, 2] }, list);
    expect(No.noteById(r.ws, 'pruef-1')?.text).toContain('1. Seite neu laden\n2. Warten');
    expect(No.noteById(r.ws, 'pruef-2')?.text).toContain('Bei mir: ok');
  });
  it('die mitgelieferte Liste: eindeutige, aufsteigende Nummern, jeder Punkt mit Schritten', () => {
    const nrs = Pl.PRUEFLISTE.map((p) => p.nr);
    expect(new Set(nrs).size).toBe(nrs.length);
    expect([...nrs].sort((x, y) => x - y)).toEqual(nrs);
    expect(nrs.length).toBeGreaterThanOrEqual(68);
    expect(Pl.PRUEFLISTE.every((p) => p.schritte.length > 0 && p.erwartet && p.titel)).toBe(true);
  });
});
