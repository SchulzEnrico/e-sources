/** A508: F-108 verknüpfte Portale – Links aus Portal A öffnen sich in Portal B */
import { describe, expect, it } from 'vitest';
import { portalStore } from './a503.help';
import { cloneContent } from './deskLayouts';
import { linkChoices, linkTarget, moveLinkTo, plainLink, setLinkTo } from './linkTo';
import { slotToFile } from './slotFile';
import type { PanelMeta, Workspace } from './types';
import { editSet, openSet } from './portalSets';
import { type Action, reducer } from './useWorkspace';

const { setup, base, reread, merge } = portalStore;
const raw = (g: Record<string, unknown>) => Object.values(g)[0] as string;
const app = raw(import.meta.glob('../App.tsx', { query: '?raw', import: 'default', eager: true }));
const frame = raw(import.meta.glob('../components/PanelFrame.tsx', { query: '?raw', import: 'default', eager: true }));

const panel = (id: string, name: string, more: Partial<PanelMeta> = {}): PanelMeta => ({ id, name, tabs: [{ id: `${id}-t` }], activeTab: `${id}-t`, ...more });
const ws = (...panels: PanelMeta[]): Workspace => ({ ...base(), panels });
const three = () => ws(panel('a', 'Liste'), panel('b', 'Inhalt'), panel('c', 'Mail', { win: 'w2' }));

describe('A508 F-108: Ziel wählen', () => {
  it('bietet nur Portale desselben Desks an und setzt das Häkchen', () => {
    const w = reducer(three(), { type: 'panelLink', id: 'a', to: 'b' });
    expect(linkChoices(w, 'a')).toEqual([{ id: 'b', name: 'Inhalt', checked: true }]);
    expect(linkTarget(w, 'a')?.id).toBe('b');
    expect(linkTarget(w, 'b')).toBeUndefined();
  });
  it('lehnt sich selbst, fremde Desks und Unbekanntes ab, Lösen nimmt das Feld weg', () => {
    const w = three();
    for (const to of ['a', 'c', 'x']) expect(setLinkTo(w, 'a', to)).toBe(w);
    expect(setLinkTo(w, 'a')).toBe(w);
    expect('linkTo' in setLinkTo(setLinkTo(w, 'a', 'b'), 'a').panels[0]!).toBe(false);
  });
  it('Ziel zu oder auf anderem Desk: Links bleiben hier, mit dem Ziel kommt die Verknüpfung zurück', () => {
    const w = setLinkTo(three(), 'a', 'b');
    const gone = { ...w, panels: w.panels.filter((p) => p.id !== 'b') };
    expect(linkTarget(gone, 'a')).toBeUndefined();
    expect(linkTarget({ ...gone, panels: [...gone.panels, w.panels[1]!] }, 'a')?.id).toBe('b');
    expect(linkTarget({ ...w, panels: w.panels.map((p) => (p.id === 'b' ? { ...p, win: 'w2' } : p)) }, 'a')).toBeUndefined();
  });
});

describe('A508 F-108: Speichern und Kopieren', () => {
  it('überlebt Speichern und Abgleich', () => {
    const b = base();
    const own = setLinkTo(b, b.panels[0]!.id, b.panels[1]!.id);
    expect(linkTarget(reread(own), b.panels[0]!.id)?.id).toBe(b.panels[1]!.id);
    expect(linkTarget(merge(b, own, own), b.panels[0]!.id)?.id).toBe(b.panels[1]!.id);
  });
  it('Kopie eines Layouts zeigt auf ihre eigenen Portale', () => {
    const w = setLinkTo(three(), 'a', 'b');
    const c = cloneContent({ panels: w.panels.slice(0, 2), layouts: {}, preferred: {}, areaNames: [] });
    expect(c.panels[0]!.id).not.toBe('a');
    expect(c.panels[0]!.linkTo).toBe(c.panels[1]!.id);
    expect(moveLinkTo(panel('a', 'x'), () => 'y')).not.toHaveProperty('linkTo');
  });
  it('steht nicht in der Datei eines Slots', () => {
    const w = setLinkTo(three(), 'a', 'b');
    expect(JSON.stringify(slotToFile(w, ['a'], 'a', 'Test'))).not.toContain('linkTo');
  });
});

describe('A508 F-108: benannte Portale (F-290)', () => {
  const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
  /** zwei benannte Portale, „Jobsuche“ schickt Links nach „Anzeige“ */
  const linked = () => {
    const w = base(); const [a, b] = w.panels.map((p) => p.id) as [string, string];
    const n = run(w, { type: 'rename', id: a, name: 'Jobsuche' }, { type: 'rename', id: b, name: 'Anzeige' }, { type: 'panelLink', id: a, to: b });
    return { w: n, a, b, sa: n.panels.find((p) => p.id === a)!.set!, sb: n.panels.find((p) => p.id === b)!.set! };
  };
  const target = (w: Workspace, set: string) => linkTarget(w, w.panels.find((p) => p.set === set)!.id);
  it('geschlossen und neu aufgerufen: die Verknüpfung ist auf beiden Seiten wieder da', () => {
    const { w, a, b, sa, sb } = linked();
    expect(linkTarget(w, a)?.id).toBe(b);
    for (const [gone, set] of [[b, sb], [a, sa]] as const) {
      const shut = run(w, { type: 'remove', id: gone, setup });
      expect(shut.panels.some((p) => p.id === gone)).toBe(false);
      const again = reread(openSet(reread(shut), setup, set, 9));
      expect(again.panels.some((p) => p.id === gone)).toBe(false);
      expect(target(again, sa)?.set).toBe(sb);
    }
  });
  it('zuerst verknüpft, dann benannt: gilt ebenso; gelöst bleibt gelöst', () => {
    const w = base(); const [a, b] = w.panels.map((p) => p.id) as [string, string];
    const n = run(w, { type: 'panelLink', id: a, to: b }, { type: 'rename', id: b, name: 'Anzeige' }, { type: 'rename', id: a, name: 'Jobsuche' });
    expect(n.portalSets?.find((s) => s.name === 'Jobsuche')?.linkTo).toBe(`set:${n.panels.find((p) => p.id === b)!.set}`);
    const off = run(n, { type: 'panelLink', id: a });
    expect(off.portalSets?.some((s) => s.linkTo)).toBe(false);
    expect(linkTarget(off, a)).toBeUndefined();
  });
  it('aus der Übersicht gelöscht: das offene Portal bleibt das Ziel', () => {
    const { w, a, b, sb } = linked();
    expect(linkTarget(editSet(w, { k: 'delete', id: sb }), a)?.id).toBe(b);
  });
});

describe('A508 F-108: welcher Klick umgeleitet wird', () => {
  const click = (href: string, more: object = {}, a: object = {}) => ({ button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, target: { closest: () => ({ href, target: '_blank', isContentEditable: false, ...a }) } as unknown as EventTarget, ...more });
  const here = 'https://es.example';
  it('Webseiten mit neuem Fenster, sonst nichts', () => {
    expect(plainLink(click('https://a.example/x'), here)).toBe('https://a.example/x');
    expect(plainLink(click('mailto:x@a.example'), here)).toBeNull();
    expect(plainLink(click('blob:https://es.example/1'), here)).toBeNull();
    expect(plainLink(click(`${here}/demo`), here)).toBeNull();
    expect(plainLink(click('https://a.example/x', {}, { target: '' }), here)).toBeNull();
    expect(plainLink({ ...click(''), target: { closest: () => null } as unknown as EventTarget }, here)).toBeNull();
  });
  it('Strg/⌘ gehört dem Browser, im Notiztext öffnet es den Link', () => {
    expect(plainLink(click('https://a.example/x', { metaKey: true }), here)).toBeNull();
    expect(plainLink(click('https://a.example/x', { ctrlKey: true }, { isContentEditable: true }), here)).toBe('https://a.example/x');
    expect(plainLink(click('https://a.example/x', {}, { isContentEditable: true }), here)).toBeNull();
    expect(plainLink(click('https://a.example/x', { button: 1 }), here)).toBeNull();
  });
});

describe('A508 F-108: Einbau', () => {
  it('Webseiten der Desktop-App fragen zuerst die Verknüpfung, Ziehen auf die Tab-Leiste nicht', () => {
    expect(frame.match(/onTab=\{pageLink\}/g)).toHaveLength(2);
    expect(frame).toContain('p.onOpenNewTab(link);');
    expect(app).toContain('if (from && openLinked(from, url)) return;');
  });
});
