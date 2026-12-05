import { describe, expect, it } from 'vitest';

/**
 * V279 (F-267, Regel „Was eine Aktion öffnet, ist sichtbar“, offen aus V278): Wer nach einer Aktion den Fokus in eine
 * Leiste setzt (Reiter, Kopf-, Werkzeug- oder Platzwahl-Leiste), nimmt `focusShown` – steckt das Ziel im Überlauf einer
 * knappen Leiste, klappt sie dafür auf; sonst ginge der Fokus ins Leere.
 */
const BAR = [/\.pad__tab/, /\[role="tab"\]/, /\[data-sheet=/, /\.pad__head`/, /\.tb-newwheel/, /\.tb-desk-switch/, /\.ppick__bar/, /\.devbar__inspect/, /\.dock__padtab/, /aria-selected="true"\]'\)/];

describe('V279 Fokus in Leisten nur über focusShown', () => {
  it('keine Stelle setzt Fokus in eine Leiste mit bloßem .focus()', async () => {
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName);
    const proc: any = (globalThis as any).process;
    const src = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
    const files = ['App.tsx', ...fs.readdirSync(`${src}/components`).filter((f: string) => f.endsWith('.tsx')).map((f: string) => `components/${f}`)];
    const bad: string[] = [];
    for (const f of files) {
      const lines: string[] = String(fs.readFileSync(`${src}/${f}`, 'utf8')).split('\n');
      lines.forEach((l, i) => {
        if (/\?\.focus\(/.test(l) && !l.includes('focusShown(') && !l.includes('revealFocus(') && BAR.some((r) => r.test(l))) bad.push(`${f}:${i + 1}`);
      });
    }
    expect(bad).toEqual([]);
  });
  it('focusShown klappt nur auf, wenn das Ziel verborgen ist (sichtbarer aktiver Reiter bleibt, wie er ist)', async () => {
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName);
    const proc: any = (globalThis as any).process;
    const ovf: string = fs.readFileSync(String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src/components/Overflow.tsx', 'utf8');
    expect(/export function focusShown\([^)]*\)[^{]*\{\s*revealFocus\(el \?\? null, opts, true\);/.test(ovf)).toBe(true);
    expect(ovf.includes('if (seen() && (onlyHidden || !ovfBarsOf(el).length)) return el.focus(opts);')).toBe(true);
  });
});
