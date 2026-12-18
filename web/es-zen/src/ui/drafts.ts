import { keep } from '../model/keep';
/** A353 (F-282): Angefangene Notizen überstehen Schließen und Neuladen, bis der Eintrag gespeichert ist („nichts geht verloren“). */
const KEY = 'esource.zen.draft.v1';
const load = (): Record<string, string> => { try { return JSON.parse(keep.get(KEY) ?? '{}') as Record<string, string>; } catch { return {}; } };
const store = (d: Record<string, string>) => { try { if (Object.keys(d).length) keep.set(KEY, JSON.stringify(d)); else keep.remove(KEY); } catch { /* kein Platz – der Text steht noch im Feld */ } };
export const draft = (k: string): string | undefined => load()[k];
export const setDraft = (k: string, t: string): void => { const d = load(); d[k] = t; store(d); };
export const clearDraft = (k: string): void => { const d = load(); delete d[k]; store(d); };
/** Entwürfe eines gelöschten Profils mit entfernen */
export const clearProfileDrafts = (pid: string, entries: string[]): void => {
  const gone = new Set(entries.map((e) => `e:${e}`));
  store(Object.fromEntries(Object.entries(load()).filter(([k]) => !k.startsWith(`n:${pid}:`) && !gone.has(k))));
};
