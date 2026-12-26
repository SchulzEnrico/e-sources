/**
 * A535 (am Mac gesehen): Der Tooltip eines Tabs zeigte die ganze Adresse. Nach einer Anmeldung stehen darin Einmal-Codes und Sitzungskennungen,
 * und die lange Zeile lief aus dem Rahmen. Der Tooltip nennt deshalb nur Seite und Pfad, „…“ steht für den Rest. Die Adresszeile bleibt vollständig.
 */
export const TIP_MAX = 80;
export function tipUrl(url: string): string {
  const cut = url.search(/[?#]/); const base = cut < 0 ? url : url.slice(0, cut);
  return base.length > TIP_MAX ? `${base.slice(0, TIP_MAX - 1)}…` : cut >= 0 && cut < url.length - 1 ? `${base} …` : base;
}
