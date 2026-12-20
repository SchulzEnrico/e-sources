/** A412 (F-282, Lehre 246): Warnung vor dem Entfernen vom Home-Bildschirm, „Nächstes Gerät verbinden“ vor dem Gast-QR-Code */
import { describe, expect, it } from 'vitest';
import * as GD from './guide';
import sync from '../ui/SyncSheet.tsx?raw';
import menu from '../ui/ProfileSheets.tsx?raw';

describe('A412 Entfernen und neu hinzufügen', () => {
  it('Hilfe nennt Schlüssel, Kennwort und Sichern', () => {
    const e = GD.topicOf('st-reinstall') ?? GD.TOPICS.find((x) => x.id === 'st-reinstall');
    expect(e?.how).toMatch(/Schlüssel kopieren/);
    expect(e?.how).toMatch(/Kennwort/);
    expect(e?.how).toMatch(/Als Datei sichern/);
  });
  it('Abgleich-Fenster: Schlüssel und Warnung vor dem Gast-QR-Code', () => {
    const next = sync.indexOf('<h3>Nächstes Gerät verbinden</h3>');
    const key = sync.indexOf('Schlüssel kopieren<small');
    const warn = sync.indexOf('{REINSTALL_SYNC}');
    const qr = sync.indexOf('<GuestQr />}');
    expect(next).toBeGreaterThan(0);
    expect(key).toBeGreaterThan(next);
    expect(warn).toBeGreaterThan(key);
    expect(qr).toBeGreaterThan(warn);
  });
  it('ohne Abgleich: Menü rät vorher zum Sichern', () => {
    expect(menu).toMatch(/REINSTALL_OFF/);
  });
});

import app from '../App.tsx?raw';
import search from '../ui/Search.tsx?raw';
describe('A412 Suche: Zurück und Esc', () => {
  it('Treffer aus der Suche merkt sich die Herkunft', () => {
    expect(app).toMatch(/onPick=\{\(t\) => goTo\(t, 'find'\)\}/);
    expect(app).toMatch(/from\?: 'menu' \| 'help' \| 'find'/); // A431: auch aus dem Menü – Zurück nur, wenn es eine Herkunft gibt
  });
  it('Esc im Suchfeld löscht das Suchwort nicht', () => {
    expect(search).toMatch(/e\.key === 'Escape'\) \{ e\.preventDefault\(\); props\.onClose\(\); \}/); // A413: schließt danach selbst
  });
});
describe('A412 Kasten beim Befinden', () => {
  it('Fokus bleibt in der Tagesliste, Abschalten sagt wo es wieder angeht', () => {
    expect(app).toMatch(/onHide=\{\(\) => \{ setMoodSeen\(showMood\.id\); moodFocus\(\); \}\}/);
    expect(app).toMatch(/Wieder einschalten: Überblick › „Hinweise einstellen“/);
  });
});
