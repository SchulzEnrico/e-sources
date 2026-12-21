/** A448 (F-282): Sätze mit einem Tag am Ende – nie zwei Punkte hintereinander */
import { describe, expect, it } from 'vitest';
import { exCurve } from './exCurve';
import type { Session } from './training';

const ses = (id: string, day: string): Session => ({ id, day, plan: 'a', planName: 'A', done: [{ ex: 'x', name: 'Dehnen', count: 'ok', v: [1] }], created: 1 });
const say = (...days: string[]) => exCurve({ train: { sessions: days.map((d, i) => ses(`${i}`, d)) } }, 'x', 'Dehnen').none!;

describe('A448 nur abgehakte Übung', () => {
  it('ein Training, mehrere, mehrere am selben Tag, über den Jahreswechsel', () => {
    expect(say('2026-12-21')).toBe('„Dehnen“ wird nur abgehakt: ein Training (21.12.). Eine Kurve gibt es bei Wiederholungen oder Sekunden.');
    expect(say('2026-12-18', '2026-12-21')).toBe('„Dehnen“ wird nur abgehakt: 2 Trainings (18.12. bis 21.12.). Eine Kurve gibt es bei Wiederholungen oder Sekunden.');
    expect(say('2026-12-21', '2026-12-21')).toContain('2 Trainings (21.12.). Eine');
    expect(say('2025-12-30', '2026-01-02')).toContain('2 Trainings (30.12.2025 bis 2.1.2026). Eine');
  });
});
