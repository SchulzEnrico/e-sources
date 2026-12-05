import { describe, expect, it } from 'vitest';
import { dropFor, dropTaken } from './dropClaim';
import { DOC_DRAG } from './docs';
import * as No from './notes';
import * as Pd from './pads';
import { defaultWorkspace } from './workspace';
import { DOC_TEXT, FIXED_TEXT, LIB_TEXT, NOTE_TEXT, PORTAL_HEAD_TEXT, REST_TEXT } from './terms';

/** V278 (Prüfliste 20): Ein Ablegen gehört dem innersten Ziel – das Pad nahm ein in der Notiz abgelegtes Dokument zusätzlich als Reiter. */
describe('V278 Ein Ablegen gehört dem innersten Ziel', () => {
  it('genommen, wenn das React-Ereignis oder das native Ereignis verhindert ist', () => {
    expect(dropTaken({ defaultPrevented: false })).toBe(false);
    expect(dropTaken({ defaultPrevented: true })).toBe(true);
    expect(dropTaken({ defaultPrevented: false, nativeEvent: { defaultPrevented: true } })).toBe(true);
  });
  it('ein Ziel nimmt nur die eigene Art an', () => {
    expect(dropFor({ defaultPrevented: false }, [DOC_DRAG, 'text/plain'], DOC_DRAG)).toBe(true);
    expect(dropFor({ defaultPrevented: false }, ['text/plain'], DOC_DRAG)).toBe(false);
  });
  it('äußeres Ziel (Pad) übergeht, was die Notiz schon nahm', () => {
    expect(dropFor({ defaultPrevented: false, nativeEvent: { defaultPrevented: true } }, [DOC_DRAG], DOC_DRAG)).toBe(false);
  });
});

/** V278 (Fokus-Weg Portal-Kopf › „Notizen zu dieser Seite“ › vorhandene Notiz): Ansehen verändert nichts. */
describe('V278 Ansehen verändert nichts', () => {
  const setup = () => {
    let ws = defaultWorkspace();
    ws = No.createNote(ws, { title: 'Recherche' }, { id: 'n1' }).ws;
    ws = No.createView(ws, 'block', 'Eigener Block', { id: 'b1' }).ws;
    const pl = No.placeNote(ws, 'n1', { view: 'b1' });
    if (pl.ok) ws = pl.ws;
    ws = No.createView(ws, 'block', 'Anderer Block', { id: 'b2' }).ws;
    ws = Pd.createPad(ws, '', ['b2'], { id: 'p1' }).ws;
    return ws;
  };
  it('offenes Pad mit fremdem Block: der eigene Notizblock kommt als Reiter, der fremde bleibt unverändert', () => {
    const ws = setup();
    const r = Pd.openNoteInPad(ws, '', 'n1');
    expect(r.result).toBe('opened');
    if (r.result !== 'missing') {
      expect(r.sheet).toBe('b1');
      expect(r.pad).toBe('p1');
      expect(No.idsIn(No.viewById(r.ws, 'b2')!).includes('n1')).toBe(false);
    }
  });
  it('Notiz in keinem Notizblock (z. B. neu): wird wie bisher im sichtbaren Block eingetragen', () => {
    let ws = setup();
    ws = No.createNote(ws, { title: 'Lose' }, { id: 'n2' }).ws;
    const r = Pd.openNoteInPad(ws, '', 'n2');
    if (r.result !== 'missing') expect(No.idsIn(No.viewById(r.ws, 'b2')!).includes('n2')).toBe(true);
  });
});

/** V278 (Enricos Rückmeldung „ich habe kein Word. Nur Pages“): Knöpfe sagen, was passiert; dieselbe Notiz heißt überall gleich. */
describe('V278 Texte ohne fremdes Programm, einheitliche Namen', () => {
  it('„Original herunterladen“ für jede Dateiart, Hinweis nennt Pages und Numbers', () => {
    for (const k of ['word', 'excel', 'pdf']) expect(DOC_TEXT.download(k)).toBe('Original herunterladen');
    expect(/Pages/.test(DOC_TEXT.downloadHint) && /Numbers/.test(DOC_TEXT.downloadHint)).toBe(true);
    expect(/Excel/.test(DOC_TEXT.inExcel)).toBe(false);
  });
  it('Notiz ohne Titel heißt überall „Neue Notiz“', () => {
    for (const t of [PORTAL_HEAD_TEXT.untitled, LIB_TEXT.untitled, FIXED_TEXT.untitled, REST_TEXT.untitled]) expect(t).toBe(NOTE_TEXT.untitled);
  });
});
