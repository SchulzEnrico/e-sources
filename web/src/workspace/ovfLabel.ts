/**
 * V172 (Enrico 20:05, iPhone: „In der Mobilansicht müssen da unbedingt die Bedeutungen der Icons hinter“): Wort neben dem
 * Symbol in senkrecht aufgeklappten Leisten – der Name aus aria-label bzw. Tooltip, ohne Zusätze wie „ – 3 neu“,
 * „ · Begriff“, „ (Alt+G)“ oder „: Erklärung“.
 */
export function shortLabel(raw: string | null | undefined): string {
  const s = (raw ?? '').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  return s.split(/ – | · | \(|: /)[0].trim();
}
