import { describe, expect, it } from 'vitest';
import * as Pf from './profile';
import * as Ps from './persons';
import * as Lv from './liveProject';
import * as Mb from './mailbox';
import * as NLo from './notes';
import { squareCrop } from './photo';
import { defaultWorkspace } from './workspace';
import { PRUEFLISTE } from './pruefliste';
import { ARRANGE_TEXT, NOTES_TREE_TEXT, KENN_TEXT } from './terms';

describe('V305 Kennzeichen: freie Farbe und Profilbild', () => {
  it('cleanHex nimmt nur #rrggbb', () => {
    expect(Pf.cleanHex('#AABBCC')).toBe('#aabbcc');
    expect(Pf.cleanHex('red')).toBeUndefined();
    expect(Pf.cleanHex('#abc')).toBeUndefined();
  });
  it('cleanPhoto nimmt nur kleine Bild-data-URLs', () => {
    expect(Pf.cleanPhoto('data:image/jpeg;base64,AAAA')).toBe('data:image/jpeg;base64,AAAA');
    expect(Pf.cleanPhoto('data:text/html;base64,AAAA')).toBeUndefined();
    expect(Pf.cleanPhoto('javascript:alert(1)')).toBeUndefined();
    expect(Pf.cleanPhoto('data:image/png;base64,' + 'A'.repeat(Pf.PHOTO_MAX))).toBeUndefined();
  });
  it('kennHex: freie Farbe vor Index', () => {
    expect(Pf.kennHex({ color: 1, hex: '#123456' })).toBe('#123456');
    expect(Pf.kennHex({ color: 1 })).toBe(Pf.PROFILE_COLORS[1].hex);
    expect(Pf.kennHex(undefined, 3)).toBe(Pf.PROFILE_COLORS[3].hex);
  });
  it('Schrift auf jeder Kennfarbe mit Kontrast ≥ 4,5 : 1 (feste Farben weiß)', () => {
    for (const c of Pf.PROFILE_COLORS) {
      expect(Pf.inkOn(c.hex)).toBe('#ffffff');
      expect(Pf.inkContrast(c.hex)).toBeGreaterThanOrEqual(4.5);
    }
    for (const h of ['#ffffff', '#ffff00', '#00ff00', '#000000', '#777777', '#ff8800']) expect(Pf.inkContrast(h)).toBeGreaterThanOrEqual(4.5);
    expect(Pf.inkOn('#ffff00')).toBe('#000000');
  });
  it('Profil behält Farbe und Bild, Unbrauchbares fällt weg', () => {
    const p = Pf.parseProfile({ name: 'E', color: 2, hex: '#0a0b0c', photo: 'data:image/jpeg;base64,QUJD' })!;
    expect(p.hex).toBe('#0a0b0c');
    expect(p.photo).toBe('data:image/jpeg;base64,QUJD');
    expect('hex' in (Pf.parseProfile({ hex: 'x', photo: 'y' }) ?? {})).toBe(false);
    let ws = Pf.setProfile(defaultWorkspace(), { name: 'Enrico', hex: '#0a0b0c', photo: 'data:image/jpeg;base64,QUJD' });
    expect(Ps.meOf(ws).hex).toBe('#0a0b0c');
    expect(Ps.meOf(ws).photo).toBe('data:image/jpeg;base64,QUJD');
    ws = Pf.setProfile(ws, { hex: undefined, photo: undefined });
    expect('hex' in (ws.profile ?? {})).toBe(false);
    expect(Ps.meOf(ws).photo).toBeUndefined();
  });
  it('Person: Bild und Farbe setzen und entfernen', () => {
    let ws = Ps.addPerson(defaultWorkspace(), 'Maik')!.ws;
    const id = Ps.personsOf(ws).find((p) => p.name === 'Maik')!.id;
    ws = Ps.editPerson(ws, id, { hex: '#123456', photo: 'data:image/png;base64,QQ==' });
    expect(Ps.personById(ws, id)?.hex).toBe('#123456');
    ws = Ps.editPerson(ws, id, { photo: undefined, color: 2, hex: undefined });
    expect('photo' in (Ps.personById(ws, id) ?? {})).toBe(false);
    expect('hex' in (Ps.personById(ws, id) ?? {})).toBe(false);
  });
  it('Claude zeigt „C“', () => expect(Ps.CLAUDE_INITIALS).toBe('C'));
  it('Zuschnitt mittig quadratisch', () => {
    expect(squareCrop(200, 100)).toEqual({ sx: 50, sy: 0, s: 100 });
    expect(squareCrop(90, 150)).toEqual({ sx: 0, sy: 30, s: 90 });
  });
  it('Texte da', () => expect(KENN_TEXT.ownSaid('#ffff00', 'schwarz', 19.3)).toContain('19,3'));
});

describe('V305 Briefkasten automatisch', () => {
  it('nur an-/von-Dateien', () => {
    expect(Mb.boxFileOk('an-Claude.json')).toBe(true);
    expect(Mb.boxFileOk('von-Hr-Meier-Geschäftsführer.json')).toBe(true);
    expect(Mb.boxFileOk('../x.json')).toBe(false);
    expect(Mb.boxFileOk('an-x.js')).toBe(false);
    expect(Mb.boxFileOk('an-a/b.json')).toBe(false);
  });
});

describe('V305 Online voll benutzbar', () => {
  it('eigene Änderungen bleiben, Claudes Angaben springen zurück', () => {
    let ws = Lv.refreshLiveProject(defaultWorkspace(), 5);
    const t = (ws.notes ?? []).find((n) => n.id.startsWith('es-n-f-'))!;
    Lv.setLiveLock(true);
    try {
      const mine = NLo.updateNote(ws, t.id, { due: '2026-12-24', title: 'anders' } as never, { now: 9 });
      const kept = Lv.keepLive(ws, mine);
      const n = (kept.notes ?? []).find((x) => x.id === t.id)!;
      expect(n.due).toBe('2026-12-24');
      expect(n.title).toBe(t.title);
      // gelöschte Claude-Notiz kommt zurück
      const gone = { ...ws, notes: (ws.notes ?? []).filter((x) => x.id !== t.id) };
      expect((Lv.keepLive(ws, gone).notes ?? []).some((x) => x.id === t.id)).toBe(true);
      // mit der nächsten Fassung bleibt das eigene Feld
      ws = Lv.refreshLiveProject(kept, 50);
      expect((ws.notes ?? []).find((x) => x.id === t.id)?.due).toBe('2026-12-24');
    } finally {
      Lv.setLiveLock(false);
    }
  });
});

describe('V305 Andock-Anzeige und Prüfliste', () => {
  it('Meldungen ohne Ziel', () => {
    expect(NOTES_TREE_TEXT.noDrop).toMatch(/Rand/);
    expect(NOTES_TREE_TEXT.noSwap.length).toBeGreaterThan(5);
    expect(ARRANGE_TEXT.noDrop).toMatch(/Kachel/);
  });
  it('Prüfpunkte 128–136', () => {
    const neu = PRUEFLISTE.slice(127, 136);
    expect(neu.map((p) => p.nr)).toEqual([128, 129, 130, 131, 132, 133, 134, 135, 136]);
    for (const p of neu) (expect(p.schritte.length).toBeGreaterThan(1), expect(p.erwartet.length).toBeGreaterThan(40));
  });
});
