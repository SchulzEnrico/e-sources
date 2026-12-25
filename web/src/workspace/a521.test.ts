/** A521 (F-185): Library nach Herkunft filtern */
import { describe, expect, it } from 'vitest';
import cockpit from '../components/SourceCockpit.tsx?raw';
import frame from '../components/PanelFrame.tsx?raw';
import library from '../components/Bookmarks.tsx?raw';
import { originGroups, originKey } from './bookmarks';
import type { Bookmark, BookmarkOrigin } from './types';

const b = (id: string, origin?: BookmarkOrigin): Bookmark => ({ id, title: id, url: `https://${id}.de/`, category: '', tags: [], panels: [], ...(origin ? { origin } : {}) });
const imp = (from: string, at: string, folder?: string): BookmarkOrigin => ({ via: 'import', from, at, ...(folder ? { folder } : {}) });

describe('A521 Herkunft als Filter', () => {
  const list = [
    b('alt'), b('hand1', { via: 'hand', at: '2026-12-01T10:00:00' }), b('hand2', { via: 'hand', at: '2026-12-20T10:00:00' }),
    b('i1', imp('chrome.html', '2026-11-22T16:55:00', 'Arbeit')), b('i2', imp('chrome.html', '2026-11-22T16:55:01', 'Privat')),
    b('i3', imp('chrome.html', '2026-12-24T09:00:00')), b('i4', imp('safari.html', '2026-11-22T17:00:00')),
  ];
  it('ein Import zählt je Datei und Tag, Ordner trennen ihn nicht', () => {
    expect(originKey(list[3]!.origin)).toBe(originKey(list[4]!.origin));
    expect(new Set([3, 5, 6].map((i) => originKey(list[i]!.origin))).size).toBe(3);
  });
  it('Importe stehen zuerst, neueste oben, Unbekanntes zuletzt', () => {
    expect(originGroups(list).map((g) => [g.name, g.count])).toEqual([
      ['24.12.2026, aus Lesezeichen-Import „chrome.html“', 1], ['22.11.2026, aus Lesezeichen-Import „safari.html“', 1], ['22.11.2026, aus Lesezeichen-Import „chrome.html“', 2],
      ['Von Hand gespeichert', 2], ['Herkunft unbekannt', 1],
    ]);
  });
  it('ohne Dateinamen und mit kaputtem Datum bleibt der Name lesbar', () => {
    expect(originGroups([b('x', { via: 'import', at: 'nie' })])).toEqual([{ key: 'import||', name: 'Aus Lesezeichen-Import', count: 1 }]);
    expect(originGroups([])).toEqual([]);
  });
  it('Portal-Library und Cockpit nutzen denselben Baustein', () => {
    for (const src of [cockpit, library]) { expect(src).toContain('useOrigin('); expect(src).toContain('{origin.field}'); expect(src).toContain('|| origin.on)'); }
  });
  it('„Neues Portal auf …“ in den Portal-Optionen kommt aus den Texten und ist damit auch englisch', () => {
    expect(frame).not.toContain('>Neues Portal auf');
  });
});
