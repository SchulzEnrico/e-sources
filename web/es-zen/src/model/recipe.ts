/**
 * A420 (Enrico 20.12. 15:42 „Rezepte müssen auch abfotografiert und dadurch eingelesen werden können“, nach Vorschlag freigegeben):
 * „Rezept übernehmen“ im Rechner. Liest Text (eingefügt oder vom Foto auf dem Gerät erkannt) und macht daraus einen **Vorschlag** – nichts
 * wird geraten: Eine Zeile zählt nur als Zutat, wenn sie mit einer Menge beginnt („200 g Mehl“, „2 Eigelb“, „1 EL Öl“, „½ TL Salz“).
 * Alles andere vor der Zubereitung steht in `left` und wird in der Vorschau genannt. Die Portionen nur aus „Portionen: 4“, „für 4 Personen“,
 * „4 Portionen“ oder „ergibt 4 Stück“. Was nach „Zubereitung“ (oder „Anleitung“, „So geht’s“) steht, wird die Zubereitung.
 * Welche Zutat gemeint ist, sucht erst die Vorschau (eigene › Liste › BLS) und zeigt sie zum Prüfen – übernommen wird nur mit „Übernehmen“.
 */
export interface RecipeLine { /** die Zeile, wie sie dastand */ raw: string; amount: number; /** g, ml, st, el, tl, pr */ unit: string; /** Name ohne Menge und Einheit */ name: string }
export interface RecipeDraft { title?: string; makes?: number; lines: RecipeLine[]; /** nicht als Zutat lesbar – nur genannt */ left: string[]; steps: string }

const FRAC: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };
const UNIT_WORDS: [RegExp, string, number][] = [
  [/^(kg|kilo(gramm)?)$/i, 'g', 1000], [/^(g|gr\.?|gramm)$/i, 'g', 1], [/^(l|liter)$/i, 'ml', 1000], [/^(ml|milliliter)$/i, 'ml', 1], [/^(cl)$/i, 'ml', 10],
  [/^(el|essl(ö|oe)ffel|essl\.)$/i, 'el', 1], [/^(tl|teel(ö|oe)ffel|teel\.)$/i, 'tl', 1], [/^(prisen?|pr\.)$/i, 'pr', 1], [/^(st(ü|ue)ck|stk\.?)$/i, 'st', 1],
];
const STEP_HEAD = /^(zubereitung|anleitung|so geht'?s|so geht’s|zubereitungsschritte|und so geht'?s)\s*:?\s*/i;
const ING_HEAD = /^(zutaten|einkaufsliste)\b.*$/i;
const MAKES = [/(?:portionen|personen|stück)\s*:\s*(\d{1,3})/i, /f(?:ü|ue)r\s+(\d{1,3})\s+(?:portionen|personen|pers\.)/i, /^(\d{1,3})\s+(?:portionen|personen)\b/i, /ergibt\s+(?:ca\.\s+|etwa\s+)?(\d{1,3})\s+(?:stück|portionen)/i];

/** „1,5“ → 1.5, „1/2“ → 0.5, „1 ½“ → 1.5, „½“ → 0.5; sonst null */
export function readAmount(s: string): number | null {
  const t = s.trim().replace(',', '.');
  const m = /^(\d+(?:\.\d+)?)?\s*([½¼¾⅓⅔⅛])?$/.exec(t);
  if (m && (m[1] || m[2])) return (m[1] ? Number(m[1]) : 0) + (m[2] ? FRAC[m[2]]! : 0);
  const f = /^(\d+)\s*\/\s*(\d+)$/.exec(t); if (f && Number(f[2]) > 0) return Number(f[1]) / Number(f[2]);
  return null;
}
const NUM = String.raw`(\d+(?:[.,]\d+)?(?:\s*[½¼¾⅓⅔⅛])?|[½¼¾⅓⅔⅛]|\d+\s*\/\s*\d+)`;
const LINE = new RegExp(String.raw`^[-•*·–]?\s*${NUM}\s*(?:-\s*${NUM}\s*)?([A-Za-zÄÖÜäöüß.]+)?\s+(.+)$`);

/** Eine Zeile als Zutat – nur mit Menge am Anfang. Spannen („2-3 EL“) bleiben unsicher, nie ein Mittelwert. */
export function readLine(raw: string): RecipeLine | null {
  const line = raw.trim().replace(/\s+/g, ' '); const m = LINE.exec(line); if (!m) return null;
  if (m[2]) return null; // Spanne – lieber nennen als raten
  const amount = readAmount(m[1]!); if (amount == null || amount <= 0 || amount > 100000) return null;
  let unit = 'st'; let k = 1; let name = m[4]!.trim();
  const u = m[3] ? UNIT_WORDS.find(([re]) => re.test(m[3]!)) : undefined;
  if (u) { unit = u[1]; k = u[2]; } else if (m[3]) name = `${m[3]} ${name}`.trim();
  name = name.replace(/^(gramm|g)\s+/i, '').replace(/\s*\(.*?\)\s*/g, ' ').replace(/[,;]\s*$/, '').trim();
  if (!name || /^\d/.test(name)) return null;
  return { raw: line, amount: Math.round(amount * k * 1000) / 1000, unit, name };
}

export function readRecipe(text: string): RecipeDraft {
  const rows = text.split(/\r?\n/).map((l) => l.trim());
  const lines: RecipeLine[] = []; const left: string[] = []; const steps: string[] = []; let makes: number | undefined; let title: string | undefined; let inSteps = false;
  for (const r of rows) {
    if (!r) { if (inSteps && steps.length && steps.at(-1) !== '') steps.push(''); continue; }
    if (!inSteps && STEP_HEAD.test(r)) { inSteps = true; const rest = r.replace(STEP_HEAD, '').trim(); if (rest) steps.push(rest); continue; }
    if (inSteps) { steps.push(r); continue; }
    if (makes === undefined) { const mm = MAKES.map((re) => re.exec(r)).find(Boolean); if (mm) { const n = Number(mm[1]); if (n > 0 && n <= 200) makes = n; continue; } }
    if (ING_HEAD.test(r)) continue;
    const l = readLine(r);
    if (l) { lines.push(l); continue; }
    // Erste Zeile ohne Zahl vor allen Zutaten: wahrscheinlich der Titel – die Vorschau zeigt ihn zum Prüfen
    if (title === undefined && !lines.length && !left.length && !/\d/.test(r) && r.length <= 80) { title = r.replace(/[:.]$/, ''); continue; }
    left.push(r);
  }
  while (steps.at(-1) === '') steps.pop();
  return { ...(title ? { title } : {}), ...(makes ? { makes } : {}), lines, left, steps: steps.join('\n') };
}
