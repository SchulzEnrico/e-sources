// V351 (Bestellung P03 14:35, Freigabe P04 16:45): Folien + Countdown in der Präsentationsfassung.
import { describe, expect, it } from 'vitest';
import * as F from '../../praesentation/src/workspace/folien';

// Bildersatz wie in Folienbilder_fuer_Anwendung (Stand P05 16.12. 17:20): 12 Folien, 53 Bilder mit Reserve
const STEPS: Record<number, number> = { 1: 1, 2: 1, 3: 4, 4: 4, 5: 5, 6: 8, 7: 5, 8: 5, 9: 5, 10: 4, 11: 4, 12: 1 };
function files(): Record<string, string> {
  const o: Record<string, string> = {};
  for (const [no, n] of Object.entries(STEPS)) {
    const nn = String(no).padStart(2, '0');
    if (n === 1) o[`../assets/folien/Folie_${nn}.png`] = `/a/Folie_${nn}.png`;
    else for (let k = n - 1; k >= 0; k--) o[`../assets/folien/Folie_${nn}_${k}.png`] = `/a/Folie_${nn}_${k}.png`;
  }
  for (let r = 6; r >= 1; r--) o[`../assets/folien/Reserve_R${r}.png`] = `/a/R${r}.png`;
  o['../assets/folien/Notiz.png'] = '/a/x.png';
  return o;
}
const deck = F.buildDeck(files());

describe('V351 Folienplan aus den Dateinamen', () => {
  it('12 Folien in Reihenfolge, Schritte sortiert, 6 Reservefolien, Fremdes ignoriert', () => {
    expect(deck.slides.map((s) => s.no)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(deck.slides.map((s) => s.steps.length)).toEqual(Object.values(STEPS));
    expect(deck.slides[2].steps[0]).toBe('/a/Folie_03_0.png');
    expect(deck.slides[2].steps[3]).toBe('/a/Folie_03_3.png');
    expect(deck.reserves.map((r) => r.no)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(deck.slides.reduce((a, s) => a + s.steps.length, 0) + deck.reserves.length).toBe(53);
  });
  it('gehashte Adressen von Vite stören nicht', () => {
    const d = F.buildDeck({ '/x/Folie_02_1.png?url': 'b', '/x/Folie_02_0.png': 'a' });
    expect(d.slides[0].steps).toEqual(['a', 'b']);
  });
});

describe('V351 weiter / zurück / Live-Sprünge', () => {
  it('Schritt für Schritt, dann nächste Folie', () => {
    let p: F.Pos = { i: 2, step: 0 };
    for (let k = 1; k < 4; k++) {
      p = F.next(deck, p).pos;
      expect(p).toEqual({ i: 2, step: k });
    }
    expect(F.next(deck, p)).toEqual({ pos: { i: 3, step: 0 }, live: false });
  });
  it('zurück: einen Schritt, vor Schritt 0 die vorige Folie fertig aufgebaut', () => {
    expect(F.prev(deck, { i: 3, step: 2 })).toEqual({ i: 3, step: 1 });
    expect(F.prev(deck, { i: 3, step: 0 })).toEqual({ i: 2, step: 3 });
    expect(F.prev(deck, { i: 0, step: 0 })).toEqual({ i: 0, step: 0 });
  });
  it('Folie 5 (Live A) → Live-Anwendung, zurück auf Folie 6; Folie 9 (Live B–D) → zurück auf Folie 10', () => {
    const last5 = { i: 4, step: 4 };
    expect(F.next(deck, { i: 4, step: 3 }).live).toBe(false);
    expect(F.next(deck, last5).live).toBe(true);
    expect(F.backFromLive(deck, last5)).toEqual({ i: 5, step: 0 });
    expect(deck.slides[F.backFromLive(deck, { i: 8, step: 4 }).i].no).toBe(10);
    expect(F.next(deck, { i: 8, step: 4 }).live).toBe(true);
  });
  it('allgemein: Rücksprung = Folie nach der, von der man kam; auf der letzten bleibt man', () => {
    expect(F.backFromLive(deck, { i: 1, step: 0 })).toEqual({ i: 2, step: 0 });
    expect(F.backFromLive(deck, { i: 11, step: 0 })).toEqual({ i: 11, step: 0 });
    expect(F.next(deck, { i: 11, step: 0 })).toEqual({ pos: { i: 11, step: 0 }, live: false });
  });
  it('Pos1/Ende und kaputte Stände', () => {
    expect(F.gotoSlide(deck, 1)).toEqual({ i: 0, step: 0 });
    expect(F.gotoSlide(deck, 6, true)).toEqual({ i: 5, step: 7 });
    expect(F.parseFolien('{"pos":{"i":99,"step":99},"live":true,"from":{"i":4,"step":5}}', deck)).toEqual({ pos: { i: 11, step: 0 }, live: true, from: { i: 4, step: 4 } }); // gemerkter alter Schritt 5 → letzter vorhandener Schritt
    expect(F.parseFolien('kaputt', deck)).toEqual(F.FOLIEN_START);
  });
});

describe('V351 Countdown', () => {
  it('30:00, läuft nach Uhrzeit, Pause und Weiter', () => {
    let t = F.TIMER_IDLE;
    expect(F.clock(F.remaining(t, 0))).toBe('30:00');
    t = F.toggle(t, 1000);
    expect(F.clock(F.remaining(t, 1000 + 90_000))).toBe('28:30');
    t = F.toggle(t, 1000 + 90_000); // Pause
    expect(F.running(t)).toBe(false);
    expect(F.clock(F.remaining(t, 999_999))).toBe('28:30');
    t = F.toggle(t, 2_000_000); // Weiter
    expect(F.clock(F.remaining(t, 2_000_000 + 30_000))).toBe('28:00');
  });
  it('übersteht Neuladen (Speicherstand), kaputter Speicher = Ausgangsstand', () => {
    const t = F.toggle(F.TIMER_IDLE, 5000);
    expect(F.parseTimer(JSON.stringify(t))).toEqual(t);
    expect(F.parseTimer('kaputt')).toEqual(F.TIMER_IDLE);
    expect(F.parseTimer(null)).toEqual(F.TIMER_IDLE);
  });
  it('nach 0:00 Minuszeit; Ampel grün > 5:00, gelb 5:00–2:00, rot darunter', () => {
    expect(F.clock(-45_000)).toBe('−0:45');
    expect(F.clock(-200)).toBe('0:00');
    expect(F.timerTone(6 * 60_000)).toBe('ok');
    expect(F.timerTone(5 * 60_000)).toBe('mid');
    expect(F.timerTone(2 * 60_000)).toBe('mid');
    expect(F.timerTone(119_000)).toBe('bad');
    expect(F.timerTone(-1)).toBe('bad');
  });
  it('eigener Speicher, nicht der Speicher der Demo', () => {
    expect(F.TIMER_KEY).toBe('esource.praes.timer.v1');
    expect(F.FOLIEN_KEY).not.toBe('esource.praes.crm.v2');
    expect(F.SOLL[5]).toBe('7–11');
    expect(F.SOLL[9]).toBe('17–24');
  });
});

// A352 (Enrico 13.12.): Timer zählt vorwärts wie der Spickzettel; Soll-Anzeige sagt die Regel „Extra-Satz / Extra-Satz weglassen“
describe('A352 Timer vorwärts', () => {
  it('zeigt die vergangene Zeit, läuft über 30:00 hinaus weiter', () => {
    let t = F.TIMER_IDLE;
    expect(F.clockUp(F.used(t, 0))).toBe('0:00');
    t = F.toggle(t, 1000);
    expect(F.clockUp(F.used(t, 1000 + 90_000))).toBe('1:30');
    expect(F.clockUp(F.used(t, 1000 + 999))).toBe('0:00');
    expect(F.clockUp(F.used(t, 1000 + 31 * 60_000 + 15_000))).toBe('31:15');
    expect(F.clockUp(-5)).toBe('0:00');
  });
  it('Ampel grün bis 25:00, gelb bis 28:00, rot danach', () => {
    expect(F.elapsedTone(0)).toBe('ok');
    expect(F.elapsedTone(25 * 60_000 - 1)).toBe('ok');
    expect(F.elapsedTone(25 * 60_000)).toBe('mid');
    expect(F.elapsedTone(28 * 60_000 - 1)).toBe('mid');
    expect(F.elapsedTone(28 * 60_000)).toBe('bad');
    expect(F.elapsedTone(40 * 60_000)).toBe('bad');
  });
  it('Regel vom Spickzettel: vor dem Soll → Extra-Satz, im Soll → im Plan, danach → Extra-Satz weglassen', () => {
    expect(F.sollRange('11–13')).toEqual([11, 13]);
    expect(F.pace(F.SOLL[6], 9)).toBe('vor');
    expect(F.pace(F.SOLL[6], 11)).toBe('im');
    expect(F.pace(F.SOLL[6], 12)).toBe('im');
    expect(F.pace(F.SOLL[6], 13)).toBe('hinter');
    expect(F.pace(F.SOLL[1], 0)).toBe('im');
    expect(F.PACE_TEXT.vor.lang).toBe('→ Extra-Satz');
    expect(F.PACE_TEXT.im.lang).toBe('im Plan');
    expect(F.PACE_TEXT.hinter.lang).toBe('→ Extra-Satz weglassen');
    expect(F.pace('kaputt', 3)).toBeNull();
    for (const no of Object.keys(F.SOLL)) expect(F.sollRange(F.SOLL[Number(no)])).not.toBeNull();
  });
});
