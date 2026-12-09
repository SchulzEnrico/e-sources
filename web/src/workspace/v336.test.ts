import { describe, expect, it } from 'vitest';
import type { Feedback } from './types';
import * as Crm from './crm';
import { crmDemoWorkspace } from './crmDemo';
import { APP_VERSION } from './feedback';
import { EN } from './terms.en';
import { CRM_TEXT } from './terms';

// V336: Präsentation 17.12. – Kleinigkeiten nach dem Durchspielen in 1280 × 720 (Ersatzfotos):
// „Zurückmelden“ an jeder Stelle nach derselben Regel, Bestätigung an der Überschrift, Demo-Leiste über dem Cockpit,
// Einleitung passend zur Sicht, englische Texte für CRM_TEXT.

async function src(name: string): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/' + name, 'utf8'));
}

const NOW = new Date('2026-12-08T18:00:00Z');
const fb = (over: Partial<Feedback>): Feedback => ({ ...(crmDemoWorkspace(NOW).feedback ?? [])[0], ...over }) as Feedback;

describe('Zurückmelden – eine Regel für CRM-Sicht und Karte', () => {
  it('offen = erledigt/verworfen ohne Rückmeldung', () => {
    expect(Crm.isOpenLoop(fb({ state: 'done', reply: undefined }))).toBe(true);
    expect(Crm.isOpenLoop(fb({ state: 'dropped', reply: undefined }))).toBe(true);
    expect(Crm.isOpenLoop(fb({ state: 'new', reply: undefined }))).toBe(false);
    expect(Crm.isOpenLoop(fb({ state: 'done', reply: { text: 'x', at: '2026-12-08' } }))).toBe(false);
  });
  it('canReply: offene Schleife oder schon zurückgemeldet, nie an Projekt-Meldungen', () => {
    expect(Crm.canReply(fb({ state: 'done', reply: undefined, project: undefined }))).toBe(true);
    expect(Crm.canReply(fb({ state: 'replied', project: undefined }))).toBe(true);
    expect(Crm.canReply(fb({ state: 'new', reply: undefined, project: undefined }))).toBe(false);
    expect(Crm.canReply(fb({ state: 'done', reply: undefined, project: 'p1' }))).toBe(false);
  });
  it('openLoops nutzt dieselbe Regel (Demo: 3 offen)', () => {
    const w = crmDemoWorkspace(NOW);
    expect(Crm.openLoops(w).every(Crm.isOpenLoop)).toBe(true);
    expect(Crm.openLoops(w).length).toBe(3);
  });
  it('Karte: Zurückmelden hängt nicht mehr an „Bearbeitung“', async () => {
    const view = await src('components/CrmView.tsx');
    expect(view).toContain('const canReply = Crm.canReply(f);');
    expect(view).not.toMatch(/props\.triage/);
    expect(await src('components/FeedbackCard.tsx')).toContain('<CrmFields ws={ws} dispatch={dispatch} f={f} />');
  });
});

describe('Bestätigung am Ort, Fokus nie im Leeren', () => {
  it('„Zurückgemeldet“ mit Rückgängig an der Überschrift „Offene Schleifen“, Fokus auf Rückgängig, danach Überschrift', async () => {
    const view = await src('components/CrmView.tsx');
    expect(view).toMatch(/<Flash m=\{loopMsg\} focus \/>/);
    expect(view).toMatch(/op: 'unreply', id: f\.id, state/);
    expect(view).toMatch(/ref=\{loopsHead\} tabIndex=\{-1\}/);
    expect(view).toContain('autoFocus={props.focus}');
  });
});

describe('Demo-Leiste und Einleitung', () => {
  it('Demo-Leiste liegt über der Abdunklung des Cockpits', async () => {
    const css = (await src('App.css')).replace(/\/\*[\s\S]*?\*\//g, '');
    const bar = css.match(/\.demobar \{([^}]*)\}/)?.[1] ?? '';
    const back = Number(css.match(/\.overview-backdrop \{[^}]*z-index: (\d+)/)?.[1]);
    const over = Number(css.match(/\.overview \{[^}]*z-index: (\d+)/)?.[1]);
    expect(bar).toContain('position: relative');
    expect(Number(bar.match(/z-index: (\d+)/)?.[1])).toBeGreaterThan(Math.max(back, over));
  });
  it('in der CRM-Sicht steht deren Erklärung statt „Alle deine Meldungen …“', async () => {
    expect(await src('components/FeedbackCockpit.tsx')).toContain("view === 'crm' ? R.viewCrmHint : triage ? K.intro : K.introUser");
  });
});

describe('CRM_TEXT englisch', () => {
  it('steht vor dem Überlagern der englischen Wortliste', async () => {
    const t = await src('workspace/terms.ts');
    expect(t.indexOf('export const CRM_TEXT')).toBeGreaterThan(0);
    expect(t.indexOf('export const CRM_TEXT')).toBeLessThan(t.indexOf('overlay(SELF'));
  });
  it('jedes Feld hat ein englisches Gegenstück', () => {
    const en = (EN as unknown as Record<string, Record<string, unknown>>).CRM_TEXT;
    expect(Object.keys(CRM_TEXT).filter((k) => !(k in en))).toEqual([]);
    expect(typeof en.count === 'function' && (en.count as (n: number) => string)(1)).toBe('1 piece of feedback');
    expect((en.npsParts as (a: number, b: number, c: number, d: number) => string)(4, 2, 3, 9)).toBe('4 promoters · 2 passives · 3 detractors of 9');
  });
});

describe('V336 Prüfliste und Fassung', () => {
  it('Punkt 221', async () => {
    const Pl = await import('./pruefliste');
    expect(Pl.PRUEFLISTE.slice(220, 221).map((p) => p.nr)).toEqual([221]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(221);
  });
  it('APP_VERSION ≥ V336', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(336));
});
