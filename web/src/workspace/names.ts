/** „Name“, „Name 2“ … – gleiche Namen von zwei Geräten bleiben unterscheidbar (F-278). */
export function freeName(name: string, taken: readonly { name: string }[]): string {
  const low = new Set(taken.map((x) => x.name.trim().toLowerCase()));
  let out = name;
  for (let i = 2; low.has(out.trim().toLowerCase()); i++) out = `${name} ${i}`;
  return out;
}
