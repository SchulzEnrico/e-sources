/**
 * V303 (Regel Enrico 06.12.): Ein freies Textfeld, dessen Inhalt beim Neuladen nicht verloren geht.
 * `const d = useKeptDraft('comment:' + id)` → `d.value`, `d.set(v)`, `d.restored` (nach dem Neuladen wiederhergestellt →
 * Kennzeichen „Entwurf“ zeigen), `d.clear()` beim Speichern oder Verwerfen. Ohne Schlüssel verhält es sich wie useState.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import * as Dr from '../workspace/drafts';

/** Meldet allen Listen, dass sich Entwürfe geändert haben (Hinweis „Entwurf“ in Listenzeilen). */
export const DRAFTS_EVENT = 'esource:drafts';
const ping = () => {
  try {
    window.dispatchEvent(new Event(DRAFTS_EVENT));
  } catch {
    /* ohne Fenster (Tests) */
  }
};

export function useKeptDraft(key: string | null | undefined, initial = '') {
  const first = useRef<{ v: string; restored: boolean } | null>(null);
  if (!first.current) {
    const d = key ? Dr.draftOf(key) : undefined;
    first.current = d && d.v !== initial ? { v: d.v, restored: true } : { v: initial, restored: false };
  }
  const [value, setValue] = useState(first.current.v);
  const [restored, setRestored] = useState(first.current.restored);
  const keyRef = useRef(key);
  // Anderer Schlüssel (z. B. andere Notiz im selben Fenster): dessen Entwurf laden.
  useEffect(() => {
    if (keyRef.current === key) return;
    keyRef.current = key;
    const d = key ? Dr.draftOf(key) : undefined;
    setValue(d ? d.v : initial);
    setRestored(!!d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = useCallback(
    (v: string) => {
      setValue(v);
      if (key) (Dr.keepDraft(key, v === initial ? '' : v), ping());
    },
    [key, initial],
  );
  const clear = useCallback(() => {
    setValue(initial);
    setRestored(false);
    if (key) (Dr.dropDraft(key), ping());
  }, [key, initial]);
  return { value, set, restored, clear };
}

/** Zählt neu, sobald sich Entwürfe ändern – für den Hinweis „Entwurf“ in Listenzeilen. */
export function useDraftsVersion(): Dr.Drafts {
  const [all, setAll] = useState(() => Dr.readDrafts());
  useEffect(() => {
    const f = () => setAll(Dr.readDrafts());
    window.addEventListener(DRAFTS_EVENT, f);
    window.addEventListener('storage', f);
    return () => (window.removeEventListener(DRAFTS_EVENT, f), window.removeEventListener('storage', f));
  }, []);
  return all;
}
