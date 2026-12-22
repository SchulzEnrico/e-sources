/** A471 (F-284): Versionsnummer in der Ansicht – eine Quelle für beide Apps, zählt mit dem Live-Projekt von selbst mit. */
import { describe, expect, it } from 'vitest';
import zen from '../../es-zen/src/App.tsx?raw';
import guest from '../../es-zen/src/ui/Guest.tsx?raw';
import logo from '../../es-zen/src/ui/Logo.tsx?raw';
import menu from '../../es-zen/src/ui/ProfileSheets.tsx?raw';
import app from '../App.tsx?raw';
import { APP_VERSION as inFeedback } from './feedback';
import { LIVE_STAND } from './liveProjectData';
import { buildTime } from './update';
import { APP_VERSION } from './version';

describe('A471 Versionsnummer in der Ansicht', () => {
  it('ist der Chat des letzten Laufs von tools/live_project.py', () => {
    expect(APP_VERSION).toMatch(/^[A-Z]\d+$/);
    expect(APP_VERSION).toBe(LIVE_STAND.chat);
    expect(inFeedback).toBe(APP_VERSION);
  });
  it('steht in beiden Apps als erste Zeile im Menü (A472), nicht im Kopf', () => {
    const ver = app.indexOf('className="menu__copy menu__ver"');
    expect(ver).toBeGreaterThan(app.indexOf('<Menu className="tb-gear"'));
    expect(ver).toBeLessThan(app.indexOf('hint={S.helpHint}'));
    expect(app).not.toMatch(/brand-ver|brand-mark/);
    expect(menu.indexOf('className="menu__ver"')).toBeGreaterThan(menu.indexOf('<Sheet title="Menü"'));
    expect(menu.indexOf('className="menu__ver"')).toBeLessThan(menu.indexOf('className="menu__top"'));
    for (const x of [zen, guest, logo]) expect(x).not.toMatch(/HeadLogo|HeadVer|APP_VERSION/);
  });
  it('Zeitpunkt des Bauens: UTC-Kennung wird Ortszeit, Unlesbares leer', () => {
    const d = new Date(Date.UTC(2026, 11, 22, 15, 19));
    const z = (n: number) => String(n).padStart(2, '0');
    expect(buildTime('20261222T151955')).toBe(`${z(d.getDate())}.${z(d.getMonth() + 1)}.${d.getFullYear()}, ${z(d.getHours())}:${z(d.getMinutes())}`);
    expect(buildTime('alt')).toBe('');
  });
});
