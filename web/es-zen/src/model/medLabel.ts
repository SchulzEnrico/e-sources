/**
 * A380 (F-282, Doc A379 Teil B, MD1–MD7): Medikamente, Supplements und Homöopathie erkennen – reine Logik, kein Browser.
 * B1: Text vom Foto der Packung oder des Beipackzettels (Texterkennung auf dem Gerät, das Foto wird nicht gespeichert).
 *     Übernommen wird nur, was klar dasteht; „Wofür“ wörtlich aus Abschnitt 1 bzw. „Anwendungsgebiete“. Lieber leer als falsch.
 * B2: PZN (Pharmazentralnummer) mit Prüfziffer – aus dem Text, aus dem DataMatrix-Inhalt oder aus einer NTIN (4150 …).
 *     Nachsehen nur auf Antippen im Browser beim BfArM (AMIce, öffentlicher Teil); ES-zen selbst schickt nichts dorthin.
 * Schutzregel (Doc A362, A374): ES-zen erklärt oder bewertet nie selbst, wofür ein Mittel ist.
 */
export const AMICE_URL = 'https://portal.bfarm.de/amguifree/';
export const ASK_THERE = 'ES-zen erklärt nicht selbst, wofür ein Mittel ist. Fragen dazu: Praxis oder Apotheke.';
export type FuerSrc = 'packung' | 'beipack' | 'praxis' | 'selbst';
export const FUER_SRC: { id: FuerSrc; name: string; long: string }[] = [
  { id: 'packung', name: 'Packung', long: 'laut Packung' }, { id: 'beipack', name: 'Beipackzettel', long: 'laut Beipackzettel' },
  { id: 'praxis', name: 'Praxis', long: 'laut Praxis' }, { id: 'selbst', name: 'Eigene Angabe', long: 'eigene Angabe' },
];
export const fuerLong = (src: FuerSrc): string => FUER_SRC.find((x) => x.id === src)?.long ?? '';

/** PZN-8: Ziffern 1–7 mal 1–7, Summe mod 11 = 8. Ziffer (10 gibt es nicht). Alte PZN-7 bekommen eine 0 davor (gleiche Prüfziffer). */
export function cleanPzn(text: string): string | null {
  const d = text.replace(/^\s*PZN\s*[-:]?\s*/i, '').replace(/[\s-]/g, '');
  if (!/^\d{7,8}$/.test(d)) return null;
  const p = d.length === 7 ? `0${d}` : d;
  const sum = [...p.slice(0, 7)].reduce((a, c, i) => a + Number(c) * (i + 1), 0) % 11;
  return sum !== 10 && sum === Number(p[7]) ? p : null;
}
/** PZN aus dem Inhalt eines Codes: DataMatrix (PPN „9N11…“ oder GS1 mit NTIN), Code 39 („-12345678“), NTIN als EAN-13 (4150 …) */
export function pznFromCode(raw: string): string | null {
  const t = raw.replace(/[\u001d\u001e\u0004]/g, '|');
  const tries = [/9N11(\d{8})/.exec(t)?.[1], /(?:^|\|)01\d?4150(\d{8})\d/.exec(t)?.[1] ?? /^0?4150(\d{8})\d$/.exec(t.trim())?.[1], /^-?(\d{7,8})$/.exec(t.trim())?.[1], /PZN\s*[-:]?\s*(\d{7,8})/i.exec(t)?.[1]];
  for (const x of tries) { const p = x ? cleanPzn(x) : null; if (p) return p; }
  return null;
}
/** Ist dieser Strichcode (EAN-13) die NTIN einer PZN? Dann ist es ein Arzneimittel. */
export const pznOfEan = (ean: string): string | null => (/^4150\d{9}$/.test(ean) ? cleanPzn(ean.slice(4, 12)) : null);

export interface MedRead {
  name?: string; strength?: string; form?: string; wirk?: string; herst?: string; pzn?: string;
  fuer?: { text: string; src: FuerSrc };
  /** Art laut Text: homöopathisch oder Nahrungsergänzung – nur Vorschlag */
  kind?: 'homoe' | 'erg' | 'pflanz';
}

const FORMS = ['Filmtabletten', 'Brausetabletten', 'Lutschtabletten', 'Kautabletten', 'Schmelztabletten', 'Retardtabletten', 'Tabletten', 'Hartkapseln', 'Weichkapseln', 'Kapseln', 'Dragées', 'Dragees', 'Globuli', 'Dilution', 'Tropfen', 'Lösung', 'Saft', 'Sirup', 'Suspension', 'Nasenspray', 'Spray', 'Salbe', 'Creme', 'Gel', 'Zäpfchen', 'Pflaster', 'Pulver', 'Granulat', 'Injektionslösung', 'Augentropfen', 'Inhalat'];
const STRENGTH = /\b(\d+(?:[.,]\d+)?\s?(?:mg|µg|mcg|g|ml|I\.?\s?E\.?|IE)(?:\s?\/\s?\d*(?:[.,]\d+)?\s?(?:ml|g|Hub|Tablette))?)(?![a-zäöü])/i;
const POTENCY = /\b(D|C|LM|Q)\s?(\d{1,4})\b/;
const lines = (t: string) => t.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
const clip = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
/** OCR macht aus „ü“ gern „u“ usw. – für das Suchen nach Überschriften */
const loose = (t: string) => t.toLowerCase().replace(/[äàá]/g, 'a').replace(/[öó]/g, 'o').replace(/[üú]/g, 'u').replace(/ß/g, 'ss');

/** Abschnitt 1 („Was ist … und wofür wird es angewendet?“) bis Abschnitt 2, sonst „Anwendungsgebiete:“ bis zur nächsten Überschrift */
function fuerOf(all: string[]): MedRead['fuer'] | undefined {
  const homoe = all.find((l) => /ohne Angabe einer therapeutischen Indikation/i.test(l));
  if (homoe) return { text: clip(homoe.replace(/^.*?(Registriertes)/i, '$1'), 300), src: 'packung' };
  const s1 = all.findIndex((l) => /^1[.)]?\s.*wof[uü]r\s+(wird|werden)/i.test(l) || /^1[.)]?\s*was\s+(ist|sind)\b.*angewendet/i.test(loose(l)));
  if (s1 >= 0) {
    let end = all.findIndex((l, i) => i > s1 && /^2[.)]?\s*(was|wann|bevor)/i.test(l));
    if (end < 0) end = Math.min(all.length, s1 + 12);
    const body = all.slice(s1 + 1, end).join(' ').trim();
    if (body.length >= 12) return { text: clip(body, 600), src: 'beipack' };
  }
  const a = all.findIndex((l) => /^anwendungsgebiete?\s*:?/i.test(loose(l)));
  if (a >= 0) {
    const first = all[a]!.replace(/^Anwendungsgebiete?\s*:?\s*/i, '');
    const rest: string[] = [];
    for (const l of all.slice(a + 1, a + 8)) { if (/^(gegenanzeigen|dosierung|warnhinweise?|nebenwirkungen|zusammensetzung|wirkstoff|hinweise?|enthalt|aufbewahr|art der anwendung)\b/i.test(loose(l))) break; rest.push(l); }
    const body = [first, ...rest].join(' ').trim();
    if (body.length >= 8) return { text: clip(body, 600), src: 'packung' };
  }
  return undefined;
}

/** Text vom Foto → Felder. Nur, was klar dasteht. */
export function readMedLabel(texts: string | string[]): MedRead {
  const all = (Array.isArray(texts) ? texts : [texts]).flatMap(lines);
  const flat = all.join('\n');
  const out: MedRead = {};
  // PZN steht mit „PZN“ davor auf Packung und Beipackzettel
  for (const m of flat.matchAll(/PZN\s*[-:]?\s*([\d\s-]{7,10})/gi)) { const p = cleanPzn(m[1]!); if (p) { out.pzn = p; break; } }
  if (/hom[öo]opath/i.test(flat)) out.kind = 'homoe';
  else if (/nahrungserg[äa]nzung/i.test(flat)) out.kind = 'erg';
  else if (/pflanzliches arzneimittel/i.test(flat)) out.kind = 'pflanz'; // A410: steht so auf der Packung („(traditionelles) pflanzliches Arzneimittel“)
  // Name: Zeile nach „Gebrauchsinformation: Information für …“
  const gi = all.findIndex((l) => /^gebrauchsinformation\b/i.test(l) || /^information f[uü]r (den |die )?(anwender|patient)/i.test(l));
  let nameLine = gi >= 0 ? all.slice(gi + 1, gi + 3).find((l) => !/^information f[uü]r/i.test(l) && /[a-zäöü]/i.test(l) && l.length <= 90) : undefined;
  if (!nameLine) nameLine = all.find((l) => FORMS.some((f) => new RegExp(`\\b${f}\\b`, 'i').test(l)) && STRENGTH.test(l) && l.length <= 70);
  if (nameLine) {
    const form = FORMS.find((f) => new RegExp(`\\b${f}\\b`, 'i').test(nameLine!));
    const st = STRENGTH.exec(nameLine)?.[1] ?? (out.kind === 'homoe' ? POTENCY.exec(nameLine)?.[0] : undefined);
    let name = nameLine;
    if (form) name = name.replace(new RegExp(`\\b${form}\\b.*$`, 'i'), '');
    if (st) name = name.replace(st, '');
    name = name.replace(/[,;:–-]\s*$/, '').replace(/\s+/g, ' ').trim();
    if (name.length >= 2) out.name = name;
    if (st) out.strength = st.replace(/\s+/g, ' ');
    if (form) out.form = form;
  }
  const wirk = all.map((l) => /^wirkstoff(?:e)?\s*:\s*(.{3,})$/i.exec(l)?.[1]).find(Boolean);
  if (wirk) out.wirk = clip(wirk.replace(/\.$/, ''), 120);
  const pu = all.findIndex((l) => /^pharmazeutischer unternehmer/i.test(l) || /^zulassungsinhaber/i.test(l));
  const herst = pu >= 0 ? (all[pu]!.split(/:\s*/)[1]?.trim() || all[pu + 1]) : undefined;
  if (herst && herst.length >= 3 && herst.length <= 80 && !/^\d/.test(herst)) out.herst = herst;
  const fuer = fuerOf(all);
  if (fuer) out.fuer = fuer;
  return out;
}
