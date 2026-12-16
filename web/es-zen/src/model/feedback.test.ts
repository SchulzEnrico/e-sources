import { describe, expect, it } from 'vitest';
import * as F from './feedback';

const opt = { id: 'a', at: '2026-12-16T16:20:00.000Z', place: 'Hauptseite · Trinken', env: 'ES-zen A353 · iPhone', steps: '1. Klick auf „Kachel“' };
const form = (o: Partial<F.FbForm>): F.FbForm => ({ ...F.EMPTY_FORM, title: 'T', ...o });
describe('A353 ES-zen: Feedback wie in E-Sources', () => {
  it('Pflichtfelder je Art', () => {
    expect(F.missing(form({ kind: 'bug', title: ' ' }))).toEqual(['title', 'what', 'expected', 'severity']); expect(F.missing(form({ kind: 'wish', what: 'x' }))).toEqual(['goals']);
    expect(F.missing(form({ kind: 'praise' }))).toEqual([]);
  });
  it('nur Felder der Art gehen mit; Schritte nur bei Fehler und mit Haken', () => {
    const f = F.makeFeedback(form({ kind: 'wish', what: 'a', goals: 'b', expected: 'alt', severity: 'blockiert' }), opt); expect([f.expected, f.severity, f.steps]).toEqual(['', '', '']);
    expect(F.makeFeedback(form({ kind: 'bug' }), opt).steps).toContain('Kachel'); expect(F.makeFeedback(form({ kind: 'bug', useSteps: false }), opt).steps).toBe('');
  });
  it('Ausgabe als Text', () => {
    const t = F.markdown([F.makeFeedback(form({ kind: 'bug', title: 'Rad springt', what: 'eins\nzwei', expected: 'ruhig', severity: 'behindert', spot: 'Menge' }), opt)]);
    expect(t).toContain('## 1. Fehler: Rad springt'); expect(t).toContain('**Was ist passiert?**\n\neins\nzwei'); expect(t).toContain('Stelle „Menge“'); expect(t).toContain('- Wie stark stört es? behindert');
  });
  it('Briefkasten: fremde Meldungen bleiben, eigene neu, gelöschte weg, unter 1 MB', () => {
    const m = (id: string, title = id, pics: string[] = []) => F.makeFeedback(form({ title, pics }), { ...opt, id });
    const r = F.boxFile({ meldungen: [m('fremd'), m('a', 'alt'), m('weg'), { kaputt: 1 }] }, [m('a', 'neu')], ['weg'], 'x'); expect(r.meldungen.map((x) => x.title).sort()).toEqual(['fremd', 'neu']);
    const big = 'data:image/jpeg;base64,' + 'A'.repeat(400_000); const s = F.boxFile(null, ['1', '2', '3'].map((i) => m(i, i, [big])), [], 'x'); expect(JSON.stringify(s).length).toBeLessThan(1_000_000); expect(s.meldungen).toHaveLength(3); expect(s.meldungen[2]!.pics).toHaveLength(1);
  });
  it('Gerät: iPhone, iPad mit Mac-Kennung, lokal/online', () => {
    const e = (ua: string, host = 'x.github.io') => F.envText({ ua, w: 390, h: 844, theme: 'dark', app: false, host });
    expect(e('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Version/18.0 Mobile/15E Safari/604')).toContain('iPhone'); expect(e('Mozilla/5.0 (Macintosh) Mobile/15E Safari')).toContain('iPad'); expect(e('Macintosh', 'localhost')).toContain('Mac · 390 × 844 · dunkel · lokal');
  });
});
