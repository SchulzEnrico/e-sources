/** A414 (beim Prüfen von A413 gefunden): Gruppe beim Hin- und Zurückschieben, Griff-Symbol mit vier Pfeilen, Symbol im Hinweistext in der Zeile */
import { describe, expect, it } from 'vitest';
import * as T from './training';
import train from '../ui/Train.tsx?raw';
import dragSort from '../ui/DragSort.tsx?raw';
import icons from '../../../src/workspace/icons.ts?raw';

const plan = (): T.Plan => ({ id: 'p', name: 'Plan', created: 1, ex: [
  { id: 'l', name: 'Liegestütz', count: 'wdh', group: 'Kraft' },
  { id: 'k', name: 'Kniebeuge', count: 'wdh', group: 'Kraft' },
  { id: 'u', name: 'Pull-ups', count: 'wdh', group: 'Kraft' },
  { id: 'r', name: 'Plank', count: 'sek', group: 'Rumpf' },
] });
const at = (p: T.Plan) => T.shownEx(p).map((e) => `${e.id}:${e.group ?? ''}`).join(' ');

describe('A414 Gruppe beim Verschieben', () => {
  it('Pfeil hoch und wieder runter: die Gruppe mit nur einer Übung bleibt erhalten', () => {
    const st = plan(); const home = T.homeGroup(st, 'r');
    const up = T.moveEx(st, 'r', 2, home);
    expect(at(up)).toBe('l:Kraft k:Kraft r:Kraft u:Kraft');
    const back = T.moveEx(up, 'r', 3, home);
    expect(at(back)).toBe(at(st));
  });
  it('ohne Erinnerung wie bisher: Wer über die Grenze geht, nimmt die Gruppe der Nachbarn', () => {
    const st = plan();
    expect(at(T.moveEx(st, 'u', 3, T.homeGroup(st, 'u')))).toBe('l:Kraft k:Kraft r:Rumpf u:Rumpf');
    expect(at(T.moveEx(st, 'r', 0, T.homeGroup(st, 'r')))).toBe('r:Kraft l:Kraft k:Kraft u:Kraft');
    expect(T.moveEx(st, 'r', 2).ex.find((e) => e.id === 'r')!.group).toBe('Kraft');
  });
  it('homeGroup: leer heißt ohne Gruppe, unbekannt heißt neu', () => {
    const st: T.Plan = { ...plan(), ex: [...plan().ex, { id: 'n', name: 'Neu', count: 'wdh' }] };
    expect(T.homeGroup(st, 'r')).toBe('Rumpf'); expect(T.homeGroup(st, 'n')).toBe(''); expect(T.homeGroup(st, 'x')).toBeUndefined();
  });
  it('Plan ändern und Training heute geben die gespeicherte Gruppe mit', () => {
    expect(train).toMatch(/T\.moveEx\(plan, id, to, T\.homeGroup\(stored, id\)\)/);
    expect(train).toMatch(/T\.moveEx\(l, id, to, T\.homeGroup\(plan, id\)\)/);
  });
});

describe('A414 Griff-Symbol', () => {
  it('Griff und Hinweis zeigen vier Pfeile (dragMove), nicht „verschieben nach“ (move)', () => {
    expect(icons).toMatch(/dragMove: \{/);
    expect(dragSort).toMatch(/<Icon name="dragMove"/);
    expect(train).not.toMatch(/<Icon name="move"/);
    expect(train.match(/<Icon name="dragMove"/g)?.length).toBe(2);
  });
  it('ein Symbol im Hinweistext steht in der Zeile', async () => {
    const fsName = 'node:fs'; const fs: any = await import(/* @vite-ignore */ fsName); // eslint-disable-line @typescript-eslint/no-explicit-any
    const css: string = fs.readFileSync(new URL('../zen.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.hint \.icon \{ display: inline-block;/);
    expect(css).toMatch(/\.today__take \{[^}]*display: inline-flex;/);
  });
});
