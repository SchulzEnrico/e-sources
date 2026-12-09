import { describe, expect, it } from 'vitest';
import { EXPLAIN, HERE_SEL, explainSteps, textOf } from './explain';
import { EXPLAIN_TEXT } from './terms';
import { helpById } from './help';
import { TOURS } from './tour';

// V234 (F-256, Doc „V234 – F-256 Erklär-Modus“, EM1–EM6)
describe('F-256 Erklär-Modus (V234)', () => {
  it('jeder Katalog-Eintrag hat Texte, jeder Text einen Eintrag; Ids einmalig', () => {
    const ids = EXPLAIN.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter((id) => !textOf(id))).toEqual([]);
    expect(Object.keys(EXPLAIN_TEXT.items).filter((id) => !ids.includes(id))).toEqual([]);
  });
  it('„Wirkt auf“: so viele Ziele wie Texte; Hilfe und Tour gibt es', () => {
    for (const e of EXPLAIN) {
      expect([e.id, (e.affects ?? []).length]).toEqual([e.id, (textOf(e.id)?.affects ?? []).length]);
      if (e.help) expect([e.id, !!helpById(e.help)]).toEqual([e.id, true]);
      if (e.tour) expect([e.id, !!TOURS[e.tour]]).toEqual([e.id, true]);
    }
  });
  it('Mini-Tour Projekt-Filter: Was ist das · Was tut es · 2 × Worauf wirkt es · Mehr dazu (Hilfe öffnen)', () => {
    const steps = explainSteps(EXPLAIN.find((e) => e.id === 'projectFilter')!);
    expect(steps.map((s) => s.id)).toEqual(['what', 'does', 'affects0', 'affects1', 'more']);
    expect(steps[0].target).toBe(HERE_SEL);
    expect(steps[0].title).toContain('Projekt-Filter');
    expect(steps[2].target).toBe('.toolbar .search-tab');
    expect(steps[4].action).toBe(EXPLAIN_TEXT.openHelp);
  });
  it('Tasten stehen im Schritt „Was tut es?“', () => {
    const steps = explainSteps(EXPLAIN.find((e) => e.id === 'clock')!);
    expect(steps[1].text).toContain('Alt/⌥+D');
  });
  it('ohne Eintrag: ein Schritt mit dem Tooltip, ohne Tooltip die Bitte um Feedback', () => {
    expect(explainSteps(null, { name: 'Knopf', hint: 'Macht etwas' })[0].text).toContain('Macht etwas');
    expect(explainSteps(null)[0].text).toBe(EXPLAIN_TEXT.unknownNone);
  });
});

// V234 (Enrico 14:23): Einführungstour zeigt den Erklär-Modus; F-257 fester Kasten im leeren Tab
describe('V234 Einführungstour und leerer Tab', () => {
  it('die erste Tour endet mit „Erklären durch Anklicken“ samt „Jetzt ausprobieren“', async () => {
    const { PORTAL_SHOW_TEXT } = await import('./terms');
    const last = TOURS.start[TOURS.start.length - 1];
    expect(last.id).toBe('explain');
    expect(last.text).toContain('Zahnrad › Touren');
    expect(last.action).toBe('Jetzt ausprobieren');
    // V347 (F-281): fünfte Stellung „Ordner“
    expect(Object.keys(PORTAL_SHOW_TEXT.pickLabel)).toEqual(['page', 'notes', 'project', 'doc', 'folder']);
  });
  it('leerer Tab hat Katalog-Einträge für alle vier Plätze', () => {
    for (const id of ['tabKind', 'tabPick', 'tabView', 'tabGo']) expect([id, !!EXPLAIN.find((e) => e.id === id)]).toEqual([id, true]);
  });
});

// V243: Katalog Bereich für Bereich – Kanban-Board und Profil-Dialog
describe('Erklär-Katalog V243: Kanban-Board und Profil', () => {
  it('Kanban: 18 Einträge mit Hilfe; Knöpfe unten im Board haben eigene Klassen', () => {
    const kb = EXPLAIN.filter((e) => e.id.startsWith('kb'));
    expect(kb).toHaveLength(18);
    for (const e of kb) expect([e.id, !!e.help]).toEqual([e.id, true]);
    expect(['kbArchive', 'kbTags', 'kbCovers', 'kbFields', 'kbRules'].map((id) => EXPLAIN.find((e) => e.id === id)!.sel)).toEqual(['.kb__arch', '.kb__tags', '.kb__covers', '.kb__fields', '.kb__rules']);
  });
  it('Profil: 10 Einträge, Räder über data-w unterschieden, Vorschau als Ziel', () => {
    const pr = EXPLAIN.filter((e) => /^pr[A-Z]/.test(e.id));
    expect(pr).toHaveLength(10);
    expect(EXPLAIN.find((e) => e.id === 'prMode')!.sel).toBe('.welcome__wheel[data-w="mode"]');
    const steps = explainSteps(EXPLAIN.find((e) => e.id === 'prMode')!);
    expect(steps.map((s) => s.id)).toEqual(['what', 'does', 'affects0', 'more']);
    expect(steps[2].target).toBe('.welcome__preview');
  });
});

// V244: Katalog weiter – Sheets, To-do-Liste, Eisenhower-Matrix, Kartenfenster, Notiz
describe('Erklär-Katalog V244: Sheets, To-do, Matrix, Kartenfenster, Notiz', () => {
  const ids = (re: RegExp) => EXPLAIN.filter((e) => re.test(e.id));
  it('Anzahl je Bereich; jeder Eintrag hat eine Hilfe', () => {
    expect([ids(/^sh[A-Z]/).length, ids(/^td[A-Z]/).length, ids(/^mx[A-Z]/).length, ids(/^cw[A-Z]/).length, ids(/^nt[A-Z]/).length]).toEqual([3, 8, 12, 10, 25]); // V296: ntLater
    for (const e of ids(/^(sh|td|mx|cw|nt)[A-Z]/)) expect([e.id, !!e.help]).toEqual([e.id, true]);
  });
  it('Matrix-Karten gewinnen nicht das Kanban: Kanban-Karte schließt .mcard aus', () => {
    expect(EXPLAIN.find((e) => e.id === 'kbCard')!.sel).toBe('.kcard:not(.mcard)');
    expect(EXPLAIN.find((e) => e.id === 'mxCard')!.sel).toBe('.mcard');
    expect(['mxDue', 'mxDelegate', 'mxArchive'].map((id) => EXPLAIN.find((e) => e.id === id)!.sel)).toEqual(['.mcard__act--due', '.mcard__act--delegate', '.mcard__act--archive']);
  });
  it('Räder im Sheet-Kopf über das Ende der Id unterschieden; Filter wirkt auf das Sheet', () => {
    expect(['shWho', 'shShow', 'tdOrder'].map((id) => EXPLAIN.find((e) => e.id === id)!.sel)).toEqual(['.sheet__wheel[id$="-who"]', '.sheet__wheel[id$="-show"]', '.sheet__wheel[id$="-order"]']);
    const steps = explainSteps(EXPLAIN.find((e) => e.id === 'shFind')!);
    expect(steps.map((s) => s.id)).toEqual(['what', 'does', 'affects0', 'more']);
    expect(steps[1].text).toContain('Esc');
  });
  it('Notiz-Leiste: jedes Feld hat eine eigene Klasse', () => {
    expect(['ntState', 'ntImp', 'ntUrg', 'ntStart', 'ntDue', 'ntTime'].map((id) => EXPLAIN.find((e) => e.id === id)!.sel)).toEqual(['.note__opt--state', '.note__opt--imp', '.note__opt--urg', '.note__opt--start', '.note__opt--due', '.note__opt--time']);
  });
});

// V244: Dialog „Design anpassen“ und Fußleiste
describe('Erklär-Katalog V244: Design-Dialog', () => {
  it('13 Einträge im Design-Dialog, 2 in der Fußleiste; Tour „Design“ verlinkt', () => {
    expect(EXPLAIN.filter((e) => /^dg[A-Z]/.test(e.id))).toHaveLength(13);
    expect(EXPLAIN.filter((e) => /^dlg[A-Z]/.test(e.id))).toHaveLength(2);
    expect(EXPLAIN.find((e) => e.id === 'dgTour')!.tour).toBe('design');
    const steps = explainSteps(EXPLAIN.find((e) => e.id === 'dgWidth')!);
    expect(steps[2].target).toBe('main');
  });
});
