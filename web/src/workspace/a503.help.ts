/** Hilfen nur für a503.test.ts */
import { mergeWorkspaces } from './merge';
import type { ScreenSetup } from './screen';
import { parseWorkspace } from './storage';
import type { Workspace } from './types';
import { defaultWorkspace } from './workspace';

const setup: ScreenSetup = { cls: 'monitor', orientation: 'landscape', lines: 2 };
const plain = (): Workspace => { const w = defaultWorkspace(); return { ...w, areaNames: [], panels: w.panels.slice(0, 2).map((p, i) => ({ id: p.id, name: `Portal ${i + 1}`, tabs: p.tabs.slice(0, 1).map((t) => ({ id: t.id })), activeTab: p.tabs[0]!.id })) }; };
export const portalStore = {
  setup,
  base: plain,
  bm: (w: Workspace, n: number): Workspace => ({ ...w, bookmarks: Array.from({ length: n }, (_, i) => ({ id: `b${i}`, title: `Seite ${i}`, url: `https://seite${i}.example/`, category: '', tags: [], panels: [] })) }),
  reread: (w: Workspace): Workspace => parseWorkspace(JSON.parse(JSON.stringify(w)))!,
  merge: (_w: Workspace, a: Workspace, b: Workspace): Workspace => mergeWorkspaces(a, b, { hereNewer: false, syncedAt: 0 }).ws,
};
