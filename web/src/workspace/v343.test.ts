import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import * as W from './workspace';
import { parseWorkspace } from './storage';
import { liveStale, refreshLiveProject } from './liveProject';
import { LIVE_STAND } from './liveProjectData';
import { parseProjects } from './noteObjects';
import { APP_VERSION } from './feedback';
import * as P from './pruefliste';

// V343 (Enrico 08.12.2026 08:38): „Der Cursor springt immer auf die Position vor dem gerade geschriebenen Buchstaben
// zurück. Auch funktioniert das Ablegen ins Dock nicht richtig und das Anlegen einer Notiz zur Webseite.“
// Ursache: Beim Einlesen eines Stands ging `live` am Live-Projekt verloren – jeder Tab frischte es nach jedem Empfang
// neu auf, zwei offene Tabs schrieben sich endlos gegenseitig den Stand zu und überschrieben die Eingaben.

const roundTrip = (ws: Workspace): Workspace => parseWorkspace(JSON.parse(JSON.stringify(ws)))!;

describe('V343 Live-Projekt übersteht das Einlesen', () => {
  it('nach dem Auffrischen ist das Live-Projekt aktuell', () => {
    const ws = refreshLiveProject(W.defaultWorkspace(), 1);
    expect(liveStale(ws)).toBe(false);
  });
  it('die Fassung bleibt beim Einlesen (anderer Tab, Laden) erhalten', () => {
    const ws = roundTrip(refreshLiveProject(W.defaultWorkspace(), 1));
    expect(ws.projects?.find((p) => p.id === 'pj-es')?.live).toBe(LIVE_STAND.chat);
    expect(liveStale(ws)).toBe(false);
  });
  it('zweimal hin und her: kein neues Auffrischen nötig', () => {
    const ws = roundTrip(roundTrip(refreshLiveProject(W.defaultWorkspace(), 1)));
    expect(liveStale(ws)).toBe(false);
  });
  it('unsinnige Fassungen fallen weg', () => {
    const p = parseProjects([{ id: 'a', name: 'A', live: '<b>' }, { id: 'b', name: 'B', live: 42 }, { id: 'c', name: 'C', live: 'V12' }, { id: 'd', name: 'D', live: 'A395' }, { id: 'e', name: 'E', live: 'X1' }], new Set()); // A396: auch Chats „A…“
    expect(p.map((x) => x.live)).toEqual([undefined, undefined, 'V12', 'A395', undefined]);
  });
  it('ohne Live-Projekt ist es veraltet (wird einmal angelegt)', () => {
    expect(liveStale(W.defaultWorkspace())).toBe(true);
  });
});

describe('V343 Prüfliste und Fassung', () => {
  it('Punkt 225', () => {
    expect(P.PRUEFLISTE.slice(224, 225).map((p) => p.nr)).toEqual([225]);
    expect(P.PRUEFLISTE.length).toBeGreaterThanOrEqual(225);
  });
  it('APP_VERSION ≥ V343', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(343));
});
