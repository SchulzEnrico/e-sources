/** A471 (F-284): Versionsnummer in der Ansicht – eine Quelle für beide Apps, zählt mit dem Live-Projekt von selbst mit. */
import { describe, expect, it } from 'vitest';
import zen from '../../es-zen/src/App.tsx?raw';
import guest from '../../es-zen/src/ui/Guest.tsx?raw';
import logo from '../../es-zen/src/ui/Logo.tsx?raw';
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
  it('steht im Kopf von E-Sources und in jedem Kopf von ES-zen', () => {
    expect(app).toContain('className="brand-ver"');
    expect(logo).toContain("from '../../../src/workspace/version'");
    for (const s of [zen, guest]) expect(s).not.toMatch(/<Logo /);
    expect(zen.match(/<HeadLogo /g)).toHaveLength(2);
    expect(guest.match(/<HeadLogo /g)).toHaveLength(2);
  });
  it('Zeitpunkt des Bauens: UTC-Kennung wird Ortszeit, Unlesbares leer', () => {
    const d = new Date(Date.UTC(2026, 11, 22, 15, 19));
    const z = (n: number) => String(n).padStart(2, '0');
    expect(buildTime('20261222T151955')).toBe(`${z(d.getDate())}.${z(d.getMonth() + 1)}.${d.getFullYear()}, ${z(d.getHours())}:${z(d.getMinutes())}`);
    expect(buildTime('alt')).toBe('');
  });
});
