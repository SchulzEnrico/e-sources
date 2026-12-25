/**
 * A525 (NF-05): merkt sich Ergebnisse einer reinen Funktion Text → Text. Adressen zu zerlegen kostet je Aufruf wenig, die
 * Suche und jeder Tab-Wechsel fragten es aber für jedes Lesezeichen neu.
 * Sehr lange Texte (z. B. `data:`) werden nicht gemerkt; ist der Speicher voll, fällt der älteste Eintrag weg.
 */
export function memoText(f: (s: string) => string, max = 5000, longest = 2000): (s: string) => string {
  const seen = new Map<string, string>();
  return (s) => {
    const hit = seen.get(s);
    if (hit !== undefined) return hit;
    const out = f(s);
    if (typeof s === 'string' && s.length <= longest) {
      if (seen.size >= max) seen.delete(seen.keys().next().value as string);
      seen.set(s, out);
    }
    return out;
  };
}
