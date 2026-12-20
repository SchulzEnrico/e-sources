#!/usr/bin/env python3
"""
A419 (Doc A418, F-282): Bundeslebensmittelschlüssel 4.0 → ES-zen.

Quelle: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0 — Deutsche Nährstoffdatenbank. Karlsruhe.
DOI 10.25826/Data20251217-134202-0, Lizenz CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/deed.de), Download https://blsdb.de/download.
Änderung durch ES-zen: Auswahl von Nährstoffen (Energie, die Werte der Nährwerttabelle, Vitamine, Mineralstoffe, Spurenelemente, Fettsäuren,
Zuckeralkohole, Stärke), einige in andere Einheiten umgerechnet (µg → mg), Werte unter der Nachweis- bzw. Bestimmungsgrenze und Spuren als 0.
Alle übrigen Zahlen unverändert, nichts gerundet.

Aufruf: python3 convert.py BLS_4_0_Daten_2025_DE.xlsx ../src/model/blsData.json
Prüfsumme der Excel-Datei vom 20.12.2026: 524bbefe25b691f5cb3de7a9f3e27fa2967aebfeabf217d99414ba7806e78c60
"""
import hashlib, json, re, sys
import openpyxl

SHA = '524bbefe25b691f5cb3de7a9f3e27fa2967aebfeabf217d99414ba7806e78c60'
# Werte der Nährwerttabelle, Reihenfolge wie NUTRIENTS in data.ts; dazu kJ vorn
CORE = ['ENERCJ', 'ENERCC', 'FAT', 'FASAT', 'CHO', 'SUGAR', 'FIBT', 'PROT625', 'NACL']
# Weitere Werte: BLS-Code → (Name wie in extras.ts EXTRA_GROUPS, Einheit dort, Faktor von der BLS-Einheit)
EXTRA = [
    ('VITA', 'Vitamin A', 'µg', 1), ('VITD', 'Vitamin D', 'µg', 1), ('VITE', 'Vitamin E', 'mg', 1), ('VITK', 'Vitamin K', 'µg', 1),
    ('VITC', 'Vitamin C', 'mg', 1), ('THIA', 'Vitamin B1 (Thiamin)', 'mg', 1), ('RIBF', 'Vitamin B2 (Riboflavin)', 'mg', 1), ('NIA', 'Niacin', 'mg', 1),
    ('VITB6', 'Vitamin B6', 'mg', 0.001), ('FOL', 'Folsäure', 'µg', 1), ('VITB12', 'Vitamin B12', 'µg', 1), ('BIOT', 'Biotin', 'µg', 1),
    ('PANTAC', 'Pantothensäure', 'mg', 1),
    ('K', 'Kalium', 'mg', 1), ('CA', 'Calcium', 'mg', 1), ('MG', 'Magnesium', 'mg', 1), ('P', 'Phosphor', 'mg', 1), ('NA', 'Natrium', 'mg', 1), ('CLD', 'Chlorid', 'mg', 1),
    ('FE', 'Eisen', 'mg', 1), ('ZN', 'Zink', 'mg', 1), ('ID', 'Jod', 'µg', 1), ('CU', 'Kupfer', 'mg', 0.001), ('MN', 'Mangan', 'mg', 0.001), ('CR', 'Chrom', 'µg', 1),
    ('MO', 'Molybdän', 'µg', 1), ('FD', 'Fluorid', 'mg', 0.001),
    ('FAMS', 'einfach ungesättigte Fettsäuren', 'g', 1), ('FAPU', 'mehrfach ungesättigte Fettsäuren', 'g', 1), ('FAPUN3', 'Omega-3-Fettsäuren', 'g', 1),
    ('POLYL', 'mehrwertige Alkohole', 'g', 1), ('STARCH', 'Stärke', 'g', 1),
]
# Hauptgruppe nach dem ersten Buchstaben des BLS-Codes (Benennung ES-zen, aus den Einträgen abgeleitet – die Dokumentation nennt keine Namen)
GROUPS = {
    'B': 'Brot und Brötchen', 'C': 'Getreide, Mehl, Flocken', 'D': 'Kuchen, Gebäck, Kekse', 'E': 'Eier, Teigwaren, Knödel', 'F': 'Obst',
    'G': 'Gemüse', 'H': 'Hülsenfrüchte, Nüsse, Samen, pflanzliche Alternativen', 'K': 'Kartoffeln und Pilze', 'M': 'Milch, Käse, Joghurt',
    'N': 'Getränke ohne Alkohol', 'P': 'Getränke mit Alkohol', 'Q': 'Fette und Öle', 'R': 'Würzen, Soßen, Backzutaten', 'S': 'Süßes, Zucker, Honig, Eis',
    'T': 'Fisch und Meeresfrüchte', 'U': 'Fleisch', 'V': 'Geflügel, Wild, Innereien', 'W': 'Wurst und Fleischwaren', 'X': 'Gerichte, Suppen, Salate',
    'Y': 'Gerichte, Suppen, Salate',
}
ZERO = {'<LOD', '<LOQ', '<LOD or <LOQ', 'TR'}  # unter Nachweis- bzw. Bestimmungsgrenze, Spuren

def num(x, f=1):
    if isinstance(x, (int, float)) and not isinstance(x, bool):
        v = x * f
        return int(v) if float(v).is_integer() else float(repr(v)) if f == 1 else round(v, 6)
    if isinstance(x, str) and x.strip() in ZERO: return 0
    return None  # „-“ oder leer: kein Wert

def main(src, out):
    sha = hashlib.sha256(open(src, 'rb').read()).hexdigest()
    if sha != SHA: print('Achtung: andere Fassung als am 20.12.2026 geprüft:', sha)
    ws = openpyxl.load_workbook(src, read_only=True).worksheets[0]
    rows = ws.iter_rows(values_only=True); head = next(rows)
    col = {}
    for i, h in enumerate(head):
        m = re.match(r'^(\S+) .*\[', h or '')
        if m: col[m.group(1)] = i
    items = []
    for r in rows:
        if not r or not r[0]: continue
        code, name = str(r[0]).strip(), str(r[1]).strip()
        if code[0] not in GROUPS: raise SystemExit(f'Unbekannte Gruppe {code}')
        items.append([code, name] + [num(r[col[k]]) for k in CORE] + [num(r[col[k]], f) for k, _, _, f in EXTRA])
    data = {
        'v': '4.0', 'sha': sha,
        'source': 'Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0 — Deutsche Nährstoffdatenbank. Karlsruhe. DOI 10.25826/Data20251217-134202-0. Lizenz CC BY 4.0. Änderungen: Auswahl von Nährstoffen, Einheiten umgerechnet, Werte unter der Nachweisgrenze als 0.',
        'groups': GROUPS, 'core': CORE, 'extra': [[n, u] for _, n, u, _ in EXTRA], 'items': items,
    }
    json.dump(data, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(items), 'Einträge →', out)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
