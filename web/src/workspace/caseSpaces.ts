/**
 * A539 (F-290, Doc A531): Ein Case darf in mehreren Spaces liegen, z. B. Mail in „Firma“ und „Privat“. Er bleibt dabei ein einziger Case mit
 * einem Plan und einem Desk. `space` nennt den ersten, damit Geräte bis A538 ihn dort weiter finden, `more` die übrigen.
 * Eigene Datei nur mit Typen, damit `afterWork.ts` und `mergeParts.ts` sie ohne Kreis nutzen können.
 */
import type { Case, Workspace } from './types';

type Lies = Pick<Case, 'space' | 'more'>;
/** Alle Spaces des Case, der erste zuerst; leer = ohne Space */
export const spacesOfCase = (c: Lies): string[] => (c.space ? [c.space, ...(c.more ?? [])] : []);
/** Liegen zwei Cases im selben Space (oder beide in keinem)? Dort darf ein Name nur einmal vorkommen */
export const shareSpace = (a: Lies, b: Lies): boolean => { const x = spacesOfCase(a), y = spacesOfCase(b); return x.length ? x.some((s) => y.includes(s)) : !y.length; };
/** Felder für genau diese Spaces, ohne Doppel */
export function spaceFields(ids: readonly string[]): { space: string; more?: string[] } { const [space = '', ...more] = [...new Set(ids.filter(Boolean))]; return more.length ? { space, more } : { space }; }
/** Case mit genau diesen Spaces */
export function withSpaces(c: Case, ids: readonly string[]): Case { const { more: _m, ...rest } = c; return { ...rest, ...spaceFields(ids) }; } // eslint-disable-line @typescript-eslint/no-unused-vars
/**
 * Der Space, der fürs Ausruhen zählt: Ein Case ruht im Feierabend nur, wenn alle seine Spaces Arbeit sind, und bei der Arbeit (A542) nur,
 * wenn alle dann ruhen. Zuerst also einer, der nie ruht; sind sie gemischt, gilt keiner.
 */
export const restSpace = (ws: Workspace, c: Lies): string => {
  const all = spacesOfCase(c); const at = (id: string) => ws.spheres.find((s) => s.id === id);
  const never = all.find((id) => !at(id)?.work && !at(id)?.priv); if (never !== undefined) return never;
  return all.every((id) => at(id)?.work) || all.every((id) => at(id)?.priv) ? all[0] ?? '' : '';
};
