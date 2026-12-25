/** A522 (Enrico 25.12. 13:58): Geschlossene Tabs gehen beim nächsten Aufruf eines benannten Portals nicht wieder mit auf */
import { describe, expect, it } from 'vitest';
import { portalStore } from './a503.help';
import * as PS from './portalSets';
import { deviceLabel } from './transfer';
import type { PortalSet, Workspace } from './types';
import { reducer } from './useWorkspace';

const { setup, base, bm, reread } = portalStore;
const set = (w: Workspace): PortalSet => w.portalSets![0]!;
const urls = (w: Workspace) => PS.panelsOfSet(w, set(w).id).flatMap((p) => p.tabs.map((t) => t.url));
const jobs = () => {
  const b = base(); let w = reducer(b, { type: 'rename', id: b.panels[0]!.id, name: 'Jobsuche' }); const id = w.panels[0]!.id;
  w = reducer(w, { type: 'setUrl', id, url: 'https://a.de/' });
  for (const url of ['https://alt1.de/', 'https://alt2.de/']) w = reducer(w, { type: 'openBookmark', panel: id, url });
  return { w, id };
};
const tabOf = (w: Workspace, url: string) => w.panels.flatMap((p) => p.tabs.map((t) => ({ p: p.id, t }))).find((x) => x.t.url === url)!;
const close = (w: Workspace, url: string) => { const x = tabOf(w, url); return reducer(w, { type: 'closeTab', id: x.p, tab: x.t.id }); };

describe('A522 gemerkt ist, was zuletzt offen war', () => {
  it('Tab geschlossen, Portal geschlossen, wieder aufgerufen: nur was zuletzt offen war', () => {
    const { w, id } = jobs(); expect(set(w).seen).toHaveLength(3);
    let n = close(close(w, 'https://alt1.de/'), 'https://alt2.de/'); expect(set(n).seen).toEqual(['https://a.de/']);
    n = reducer(n, { type: 'remove', id }); expect(set(n).seen).toEqual(['https://a.de/']);
    n = reducer(n, { type: 'portalSetOpen', setup, id: set(n).id, max: 9 }); expect(urls(n)).toEqual(['https://a.de/']);
  });
  it('ganzes Portal schließen behält alle Seiten', () => { const { w, id } = jobs(); expect(set(reducer(w, { type: 'remove', id })).seen).toHaveLength(3); });
  it('wieder geöffnet wird die Seite wieder gemerkt', () => {
    const { w, id } = jobs(); const n = reducer(close(w, 'https://alt1.de/'), { type: 'openBookmark', panel: id, url: 'https://alt1.de/' }); expect(set(n).seen).toHaveLength(3); expect(set(n).off).toBeUndefined();
  });
  it('zugeordnete Lesezeichen bleiben zugeordnet', () => {
    let w = reducer(bm(base(), 2), { type: 'portalSet', edit: { k: 'new', id: 's', name: 'Jobsuche' } }); w = reducer(w, { type: 'portalSet', edit: { k: 'sources', id: 's', ids: ['b0', 'b1'] } });
    w = reducer(w, { type: 'portalSetOpen', setup, id: 's', max: 9 }); w = close(w, 'https://seite0.example/'); expect(set(w).sources).toEqual(['b0', 'b1']); expect(PS.planOpen(w, 's', '').missing).toEqual(['https://seite0.example/']);
  });
});
describe('A522 alte Listen einmal aufräumen', () => {
  const old = (w: Workspace, seen: string[]): Workspace => ({ ...w, portalSets: w.portalSets!.map(({ tidy: _t, ...s }) => ({ ...s, seen })) });
  const viele = ['https://alt9.de/', 'https://a.de/', 'https://alt1.de/', 'https://alt2.de/'];
  it('offenes Portal: Nur Offenes bleibt, beim zweiten Lesen ändert sich nichts', () => {
    const r = reread(old(jobs().w, viele)); expect(set(r).seen).toEqual(viele.slice(1)); expect(set(r).tidy).toBe(true); expect(reread(r).portalSets).toEqual(r.portalSets);
  });
  it('geschlossenes Portal: nichts geht verloren', () => { const { w, id } = jobs(); expect(set(reread(old(reducer(w, { type: 'remove', id }), viele))).seen).toEqual(viele); });
});
it('A522 Abgleich nennt Windows beim Namen', () => expect(deviceLabel('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Electron/45.8.2', false)).toBe('Windows (Desktop-App)'));
