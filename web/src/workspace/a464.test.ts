/** A464: beim Online-Prüfen von A463 gefunden – Fokus nach dem Umschalten von ES-zen, doppeltes Enter, Rückfrage, Pad zu schmal */
import { describe, expect, it } from 'vitest';
import { ZEN_SHEET, docSheet } from './docs';
import { PAD_MIN, padMinW } from './pads';
const raw = (m: Record<string, unknown>) => Object.values(m)[0] as string;
const app = raw(import.meta.glob('../App.tsx', { query: '?raw', import: 'default', eager: true }));
const float = raw(import.meta.glob('../components/ZenFloat.tsx', { query: '?raw', import: 'default', eager: true }));
const cut = (s: string, a: string, b: string) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));

describe('A464 ES-zen umschalten (F-283)', () => {
  it('ein Pad mit ES-zen ist mindestens so breit wie die App', () => {
    expect(padMinW(ZEN_SHEET)).toBeGreaterThanOrEqual(334);
    for (const s of ['v1', docSheet('d1'), '', undefined]) expect(padMinW(s)).toBe(PAD_MIN.w);
  });
  it('das schwebende Fenster legt den Fokus nie auf das X', () => {
    expect(cut(float, 'const toHead = ', ';')).toContain("'.zenwin__grip'");
    expect(float).not.toContain("'.zenwin__x'");
  });
  it('Tab, Stack und neuer Slot bekommen den Fokus auf den Reiter', () => {
    expect(cut(app, 'const zenShow = ', '\n  };')).toContain('focusZenTab(id);');
    expect(cut(app, 'const zenAt = ', '\n  };')).toContain('focusZenTab(id);');
  });
  it('das Fenster schließt sich erst, wenn der neue Slot steht', () => {
    expect(cut(app, "if (pick.zone !== 'full') {\n      if (deskModeNow", '\n    }')).toMatch(/done: \(\) => \(zenMoved\(float\), focusZenTab\(\)\)/);
    const body = cut(app, 'const newSlot = (side', '\n  };');
    expect(body.match(/zen\?\.done\(\);/g)).toHaveLength(2);
    expect(body.indexOf('noRoom')).toBeLessThan(body.indexOf('zen?.done();'));
  });
});

describe('A464 Entwickler-Modus: ein Knopf für ein und aus (Enrico 22.12. 12:02, 12:03)', () => {
  const frame = raw(import.meta.glob('../components/PanelFrame.tsx', { query: '?raw', import: 'default', eager: true }));
  const bar = raw(import.meta.glob('../components/DevBar.tsx', { query: '?raw', import: 'default', eager: true }));
  it('der Knopf bleibt im Kopf stehen, auch im schmalen Portal', () => {
    expect(frame).not.toMatch(/!p\.panel\.dev && \(\s*<button/);
    const btn = cut(frame, 'className="win__devbtn"', '</button>');
    expect(btn).toContain("data-ovf-keep={p.panel.dev ? '' : undefined}");
    expect(btn).toContain('aria-pressed={!!p.panel.dev}');
  });
  it('in der Leiste gibt es kein „Beenden“ mehr', () => {
    expect(bar).not.toContain('onEnd');
  });
});

describe('A464 Untersuchen ohne Seite (Enrico 22.12. 12:04)', () => {
  it('der Knopf nennt den Grund, der Slot sagt, was zu tun ist', () => {
    const bar = raw(import.meta.glob('../components/DevBar.tsx', { query: '?raw', import: 'default', eager: true }));
    const insp = raw(import.meta.glob('../components/Inspector.tsx', { query: '?raw', import: 'default', eager: true }));
    expect(bar).toContain('aria-disabled={noPage || undefined}');
    expect(cut(insp, 'if (!props.url)', 'if (!doc)')).toContain('T.toAddress');
    expect(cut(app, "e.code === 'KeyI'", "inspect: on ? 'elements'")).toContain('INSPECT_TEXT.btnNone');
  });
});
