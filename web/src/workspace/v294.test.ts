import { describe, expect, it } from 'vitest';
import * as FB from './feedback';
import * as W from './workspace';
import { FEEDBACK_CARD_TEXT } from './terms';
import { EN } from './terms.en';

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

/** V294 (Regel „Pflicht sieht überall gleich aus“): Feedback-Karte (Stufe 2) markiert Pflichtfelder, „Noch offen“ nennt sie zuerst */
describe('V294 Pflicht an der Feedback-Karte', () => {
  it('isMust: Pflicht der Art plus Pflicht des Projekts, ausgeschaltete nie', () => {
    expect(FB.isMust('bug', 'expected')).toBe(true);
    expect(FB.isMust('bug', 'steps')).toBe(false);
    expect(FB.isMust('bug', 'steps', { required: ['steps'] })).toBe(true);
    expect(FB.isMust('bug', 'expected', { off: ['expected'] })).toBe(false);
    expect(FB.isMust('praise', 'what')).toBe(false);
  });
  it('missingOf: Pflichtfelder zuerst, danach die übrigen in Formular-Reihenfolge', () => {
    const r = FB.addFeedback(W.defaultWorkspace(), { kind: 'bug', title: 'Rad hakt' }, { id: 'f1' })!;
    const f = FB.feedbackById(r.ws, 'f1')!;
    expect(FB.missingOf(f)).toEqual(['what', 'expected', 'severity', 'steps', 'actual']);
    expect(FB.missingOf(f, { off: [], required: ['actual'] })).toEqual(['actual', 'what', 'expected', 'severity', 'steps']);
    const w = FB.missingOf({ ...f, kind: 'wish' });
    expect(w.slice(0, 2)).toEqual(['what', 'goals']);
  });
  it('Projekt-Pflicht rückt nach vorn', () => {
    const r = FB.addFeedback(W.defaultWorkspace(), { kind: 'wish', title: 'Feiertage' }, { id: 'f2' })!;
    const f = FB.feedbackById(r.ws, 'f2')!;
    const m = FB.missingOf(f, { off: [], required: ['affected'] });
    expect(m).toEqual(['affected', 'what', 'goals']);
  });
  it('Karte: Stern am Feld, aria-required, Pflicht-Sprung zuerst', async () => {
    const s = await src('components/FeedbackCard.tsx');
    expect(s).toContain('Fb.isMust(f.kind, k, form)');
    expect(s).toContain('aria-required={must(k) || undefined}');
    expect(s).toContain("mustLabel('severity', C.sevLabel)");
    expect(s).toContain('fbc__jump--must');
  });
  it('Texte (de/en)', () => {
    expect(FEEDBACK_CARD_TEXT.missingJumpMust('Erwartet')).toContain('Pflichtfeld „Erwartet“');
    expect((EN as any).FEEDBACK_CARD_TEXT.missingJumpMust('Expected')).toContain('mandatory field “Expected”');
  });
});

/** V294 („Stelle zeigen“ rückwärts): gemeldete Stelle an der Karte aufleuchten lassen */
describe('V294 Stelle an der Karte zeigen', () => {
  it('Karte: Knopf nur mit Stelle, Meldung am Ort, Fokus zurück auf den Knopf', async () => {
    const s = await src('components/FeedbackCard.tsx');
    expect(s).toContain('{spotName && (');
    expect(s).toContain('className="fbc__spotmsg" role="status"');
    expect(s).toContain(".querySelector<HTMLElement>('.fbc__spotbtn')?.focus()");
    expect(s).toContain('<SpotFlash el={flash} name={spotName} onDone={endFlash} />');
  });
  it('findSpot sucht wie das Zeigen (pick) und überspringt Feedback-Fenster; SpotFlash endet mit Esc/Enter/Klick/Zeit', async () => {
    const s = await src('components/FeedbackSpot.tsx');
    expect(s).toContain('export function findSpot(name: string)');
    expect(s).toContain("el.closest('.fbc, .fbq, .fbspot, .explain__strip')");
    expect(s).toContain("e.key === 'Escape' || e.key === 'Enter'");
    expect(s).toContain('window.setTimeout(props.onDone, 6000)');
  });
  it('Leuchten ohne Bewegung bei „weniger Bewegung“', async () => {
    const css = await src('App.css');
    expect(css).toContain('.explain__ring.fbspot__flash { animation: none; }');
  });
  it('Texte (de/en)', () => {
    expect(FEEDBACK_CARD_TEXT.spotGone('Rad')).toContain('nicht auf dem Bildschirm');
    expect((EN as any).FEEDBACK_CARD_TEXT.spotHere('Wheel')).toContain('Here is “Wheel”');
  });
});

/** V294 (Regel „Ein Schließen-Ereignis schließt nur, was noch zu ist“) */
describe('V294 verspätetes close', () => {
  it('Feedback-Formular schließt nicht, wenn es schon wieder offen ist', async () => {
    const s = await src('components/FeedbackQuick.tsx');
    expect(s).toContain('onClose={(e) => !pickingRef.current && !e.currentTarget.open && props.onClose()}');
  });
  it('kein Dialog, der zur Seite tritt, schließt über onClose ohne diese Prüfung', async () => {
    for (const f of ['components/FeedbackCard.tsx', 'components/InkDialog.tsx']) {
      const s = await src(f);
      if (s.includes('.close();') && /<dialog[^>]*\\n?[^>]*onClose=/.test(s)) expect(s).toContain('!e.currentTarget.open');
    }
  });
});

/** V294 (Regel „Pflicht sieht überall gleich aus“ – auch der Titel, auch der Einleitungssatz) */
describe('V294 Titel ist Pflicht und sagt es', () => {
  it('Titel trägt * und aria-required im Formular und in der Karte', async () => {
    const q = await src('components/FeedbackQuick.tsx');
    expect(q).toContain('{T.mustMark(T.titleLabel)}');
    const c = await src('components/FeedbackCard.tsx');
    expect(c).toContain('{T.mustMark(C.titleLabel)}');
    expect(c.split('aria-required="true"').length).toBeGreaterThan(1);
  });
  it('Einleitung der Karte widerspricht der Pflicht nicht mehr (de/en)', () => {
    expect(FEEDBACK_CARD_TEXT.intro).not.toContain('Alle Felder sind freiwillig');
    expect(FEEDBACK_CARD_TEXT.intro).toContain('Felder mit *');
    expect((EN as any).FEEDBACK_CARD_TEXT.intro).toContain('Fields marked *');
  });
});

/** V294 (Regel „Ein Fenster liegt auf der Fensterfarbe“, erweitert): kein <dialog> auf der Schattenfarbe --lo */
describe('V294 Fenster nie auf der Schattenfarbe', () => {
  it('Feedback-Karte liegt auf --bg und steht in der Retro-Liste', async () => {
    const css = (await src('App.css')).replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/dialog\.fbc \{[^}]*background: var\(--bg\)/);
    expect(css).toContain(':is(dialog.fbq, dialog.fbc, ');
  });
  it('keine Regel setzt eine Fläche ganz auf rgb(var(--lo)) (Schattenfarbe, Lesefläche)', async () => {
    const css = (await src('App.css')).replace(/\/\*[\s\S]*?\*\//g, '');
    const bad = [...css.matchAll(/([^{}]+)\{[^}]*background: rgb\(var\(--lo\)\)/g)].map((m) => m[1].trim());
    expect(bad).toEqual([]);
  });
  it('Karten im Feedback-Board wie die Karte: --bg, Retro --panel', async () => {
    const css = (await src('App.css')).replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/\.fbb__card \{[^}]*background: var\(--bg\)/);
    expect(css).toContain(':is(dialog.fbq, dialog.fbc, .fbb__card, dialog.inkdlg');
  });
});
