/**
 * A497 (F-51, F-52, F-116): Hat ein Desk nur ein Layout, ging dessen Name beim Neuladen verloren, samt Case und Standard-Layout.
 * F-289 (Enrico 24.12. 13:26): Liefer- und Rechnungsadresse in „Meine Angaben“.
 */
import { describe, expect, it } from 'vitest';
import { addressSet } from '../components/MyDetails';
import { layoutKey } from './cases';
import { addDeskWith, addLayout, deleteLayout, evenContent, findLayout, layoutsOf, renameLayout, rescueEmptyDesks } from './deskLayouts';
import { mergeWorkspaces, stampChanges } from './merge';
import { parseWorkspace } from './storage';
import type { PanelMeta, Workspace } from './types';
import { EMPTY_DETAILS } from './webPage';
import { defaultWorkspace } from './workspace';

const setup = { cls: 'l', orient: 'quer' } as never;
const laden = (ws: Workspace): Workspace => parseWorkspace(JSON.parse(JSON.stringify(ws)))!;
const P = (id: string): PanelMeta => ({ id, name: id, tabs: [{ id: 't' + id, url: `https://${id}.de/` }], activeTab: 't' + id });
const start: Workspace = { ...defaultWorkspace(), panels: [P('a'), P('b')] };
const namen = (ws: Workspace, win = '') => layoutsOf(ws, win).list.map((l) => l.name);
const um = (ws: Workspace, name: string, at: number) => stampChanges(ws, renameLayout(ws, '', layoutsOf(ws).active, name), at);
const portal = (ws: Workspace, id: string, at: number) => stampChanges(ws, { ...ws, panels: [...ws.panels, P(id)] }, at);
const beide = (a: Workspace, b: Workspace) => [
  laden(mergeWorkspaces(a, b, { hereNewer: false, syncedAt: 0, now: 1e6 }).ws),
  laden(mergeWorkspaces(b, a, { hereNewer: true, syncedAt: 0, now: 1e6 }).ws),
];
/** Zwei Layouts, das erste gelöscht: übrig bleibt eins mit eigener Kennung. */
const einzeln = (): Workspace => {
  const zwei = addLayout(start, '', setup, 'current', 'Messe');
  return deleteLayout(zwei, '', layoutsOf(zwei).list.find((l) => l.saved)!.id).ws;
};

describe('A497: ein einziges Layout behält Name und Kennung', () => {
  it('umbenannt und neu geladen', () => {
    expect(namen(laden(renameLayout(start, '', 'first', 'Messe')))).toEqual(['Messe']);
  });
  it('nach dem Löschen der anderen: Kennung bleibt, Case und Standard-Layout finden es wieder', () => {
    const ws = einzeln();
    const id = layoutsOf(ws).active;
    const neu = laden({ ...ws, layoutCases: undefined });
    expect(id).not.toBe('first');
    expect(layoutsOf(neu)).toEqual({ active: id, list: [{ id, name: 'Messe' }] });
    expect(findLayout(neu, '', id)?.name).toBe('Messe');
    expect(layoutKey('', layoutsOf(neu).active)).toBe(layoutKey('', id));
  });
  it('neuer Desk trägt den Namen des Standard-Layouts auch nach dem Laden', () => {
    const ws = addDeskWith(start, 'd2', { ...evenContent(start, setup), name: 'Recherche' });
    const mit = { ...ws, windows: [{ id: 'd2', name: 'Desk 2' }] };
    expect(namen(laden(mit), 'd2')).toEqual(['Recherche']);
  });
  it('leerer Zusatz-Desk: das nachgerückte Layout behält seine Kennung', () => {
    const { win: _w, ...c } = { win: 'd2', panels: [P('x')], layouts: {}, preferred: {}, areaNames: [] };
    const ws: Workspace = { ...start, windows: [{ id: 'd2', name: 'Desk 2' }], deskLayouts: { d2: { active: 'first', list: [{ id: 'first', name: 'Layout 1' }, { id: 'm', name: 'Messe', saved: c }] } } };
    expect(layoutsOf(rescueEmptyDesks(ws), 'd2')).toEqual({ active: 'm', list: [{ id: 'm', name: 'Messe' }] });
  });
  it('ohne Layout wird keins angelegt, Kaputtes fällt weg', () => {
    expect(laden(start).deskLayouts).toBeUndefined();
    expect(laden({ ...start, deskLayouts: { '': { active: 'weg', list: [{ id: 'first', name: 'Messe' }] } } }).deskLayouts).toBeUndefined();
  });
});

describe('A497: Abgleich', () => {
  it('hier umbenannt, dort danach ein Portal dazu: beides gilt', () => {
    for (const ws of beide(um(start, 'Messe', 100), portal(start, 'c', 900))) {
      expect(namen(ws)).toEqual(['Messe']);
      expect(ws.panels.map((p) => p.id)).toEqual(['a', 'b', 'c']);
    }
  });
  it('beide umbenannt: der spätere Name gilt', () => {
    for (const ws of beide(um(start, 'Messe', 100), um(start, 'Kunde', 200))) expect(namen(ws)).toEqual(['Kunde']);
    for (const ws of beide(portal(um(start, 'Messe', 100), 'c', 900), um(start, 'Kunde', 200))) expect(namen(ws)).toEqual(['Kunde']);
  });
  it('ein Gerät mit älterer Fassung kennt die Kennung nicht: kein zweites Layout, der Name bleibt', () => {
    const mac = einzeln();
    const { deskLayouts: _l, ...ohne } = mac;
    const iphone = stampChanges(ohne as Workspace, { ...(ohne as Workspace), panels: mac.panels.slice(1) }, 900);
    for (const ws of beide(mac, iphone)) {
      expect(layoutsOf(ws)).toEqual(layoutsOf(mac));
      expect(ws.panels.map((p) => p.id)).toEqual([mac.panels[1].id]);
    }
  });
  it('zweimal zusammenführen ändert nichts mehr', () => {
    const [ws] = beide(um(start, 'Messe', 100), portal(start, 'c', 900));
    expect(laden(mergeWorkspaces(ws, ws, { hereNewer: true, syncedAt: 0, now: 1e6 }).ws)).toEqual(ws);
  });
});

describe('A497: Liefer- und Rechnungsadresse', () => {
  const privat = { ...EMPTY_DETAILS, id: 'p', titel: 'Privat', anrede: 'Frau', vorname: 'Erika', nachname: 'Muster', firma: 'Muster GmbH', strasse: 'Weg', hausnummer: '1', plz: '12345', ort: 'Stadt', land: 'Deutschland', telefon: '030 1', email: 'e@example.org' };
  it('Person und Erreichbarkeit stehen schon da, Firma und Anschrift bleiben leer', () => {
    expect(addressSet([privat], 'Lieferadresse')).toEqual({ ...privat, id: '', titel: 'Lieferadresse', firma: '', strasse: '', hausnummer: '', plz: '', ort: '' });
  });
  it('eine zweite bekommt eine Nummer, damit man sie im Menü unterscheidet', () => {
    const eine = addressSet([privat], 'Lieferadresse');
    expect(addressSet([privat, eine], 'Lieferadresse').titel).toBe('Lieferadresse 2');
    expect(addressSet([privat, eine], 'Rechnungsadresse').titel).toBe('Rechnungsadresse');
  });
});
