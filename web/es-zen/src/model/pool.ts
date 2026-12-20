/**
 * A353 (F-282, N6/N7): Lebensmittel-Pool, Aktivitäten und Befinden – Auswahl für „+ Kachel“.
 * Zeile: Name | Einheit=Gramm bzw. ml je Einheit, … (übliche Portionen, gerundet – „etwa“). Die erste Einheit ist die der
 * Kachel; g bzw. ml kommt immer dazu. Nährwerte je 100 g/ml stehen getrennt in poolValues.json (Quelle: Schweizer
 * Nährwertdatenbank, BLV) und werden über den Namen zugeordnet; ohne Werte bleibt ein Lebensmittel nutzbar (N5).
 */
import type { Cat } from './units';
import { aliasHit, aliasStarts, fold } from './alias';

export interface PoolItem { id: string; name: string; cat: Cat; group: string; units: string[]; per: Record<string, number>; base?: 'g' | 'ml' }

const FOOD: Record<string, string> = {
  'Brot und Backwaren': `Brot|sch=45
Vollkornbrot|sch=50
Roggenbrot|sch=45
Weißbrot|sch=30
Dinkelbrot|sch=45
Mehrkornbrot|sch=45
Pumpernickel|sch=40
Knäckebrot|sch=10
Toast|sch=25
Vollkorntoast|sch=25
Zwieback|st=10
Brötchen|st=50
Vollkornbrötchen|st=60
Laugenbrezel|st=85
Laugenbrötchen|st=70
Baguette|st=60
Ciabatta|st=70
Fladenbrot|st=80
Croissant|st=60
Franzbrötchen|st=80
Rosinenbrötchen|st=70
Reiswaffel|st=8
Maiswaffel|st=8
Tortilla-Wrap|st=60`,
  'Müsli und Flocken': `Müsli|hv=40,por=60
Knuspermüsli|hv=40,por=60
Haferflocken|lo=10,por=50
Porridge|te=250
Cornflakes|hv=20,por=30
Dinkelflocken|lo=10,por=50
Leinsamen|lo=10
Chiasamen|lo=12
Weizenkleie|lo=5`,
  'Beilagen': `Kartoffeln, gekocht|st=80,por=200
Pellkartoffeln|st=80,por=200
Bratkartoffeln|por=200
Kartoffelbrei|por=200
Kartoffelklöße|st=100
Kroketten|st=20
Pommes frites|por=150
Süßkartoffel|st=200,por=200
Reis, gekocht|por=180
Vollkornreis, gekocht|por=180
Nudeln, gekocht|te=250,por=200
Vollkornnudeln, gekocht|te=250,por=200
Spätzle|por=200
Gnocchi|por=200
Couscous, gekocht|por=180
Bulgur, gekocht|por=180
Quinoa, gekocht|por=180
Hirse, gekocht|por=180
Polenta|por=200`,
  'Gemüse': `Gemüse|por=150
Tomate|st=80
Kirschtomaten|hv=80
Gurke|st=400,por=100
Paprika|st=150
Karotte|st=80
Brokkoli|por=150
Blumenkohl|por=150
Kohlrabi|st=200
Weißkohl|por=150
Rotkohl|por=150
Sauerkraut|por=150
Rosenkohl|por=150
Grünkohl|por=200
Wirsing|por=150
Chinakohl|por=100
Spinat|por=150
Mangold|por=150
Zucchini|st=200,por=150
Aubergine|por=150
Kürbis|por=200
Lauch|por=150
Zwiebel|st=80
Knoblauch|st=3
Champignons|por=100
Fenchel|st=200
Sellerie|por=100
Rote Bete|por=150
Radieschen|st=10
Rettich|por=100
Spargel|por=250
Mais|por=80
Erbsen|por=150
Grüne Bohnen|por=150
Avocado|st=160
Oliven|st=4
Artischocke|st=120
Pastinake|por=150
Kopfsalat|por=50
Eisbergsalat|por=50
Feldsalat|hv=15,por=50
Rucola|hv=15
Gemischter Salat|te=150
Gewürzgurke|st=40`,
  'Hülsenfrüchte und Pflanzliches': `Linsen, gekocht|por=180
Kichererbsen, gekocht|por=150
Kidneybohnen|por=150
Weiße Bohnen|por=150
Hummus|lo=20
Tofu|por=100
Räuchertofu|por=100
Tempeh|por=100
Seitan|por=100
Falafel|st=25
Vegetarisches Schnitzel|st=90
Vegetarische Frikadelle|st=75`,
  'Obst': `Obst|st=120
Apfel|st=150
Birne|st=150
Banane|st=120
Orange|st=160
Mandarine|st=60
Clementine|st=60
Grapefruit|st=250
Zitrone|st=80
Weintrauben|hv=100
Erdbeeren|hv=80,st=15
Himbeeren|hv=60
Heidelbeeren|hv=60
Brombeeren|hv=60
Johannisbeeren|hv=60
Kirschen|hv=80
Pflaume|st=40
Pfirsich|st=120
Nektarine|st=120
Aprikose|st=45
Kiwi|st=75
Ananas|sch=80,por=125
Mango|st=200
Papaya|por=150
Melone|por=150
Wassermelone|sch=200
Granatapfel|st=150
Feige|st=40
Dattel, getrocknet|st=8
Rosinen|lo=15
Aprikose, getrocknet|st=8
Pflaume, getrocknet|st=10
Apfelmus|por=125
Obstsalat|por=150`,
  'Milchprodukte und Ei': `Ei|st=55
Rührei|por=120
Spiegelei|st=55
Omelett|st=120
Joghurt|be=150,lo=20
Naturjoghurt 3,5 %|be=150,lo=20
Naturjoghurt, fettarm|be=150,lo=20
Fruchtjoghurt|be=150
Griechischer Joghurt|be=150,lo=25
Skyr|be=150,lo=25
Sojajoghurt|be=150
Magerquark|por=125,lo=30
Speisequark 20 %|por=125,lo=30
Speisequark 40 %|por=125,lo=30
Hüttenkäse|por=100,lo=25
Frischkäse|lo=20,por=30
Käse|sch=25
Gouda|sch=25
Emmentaler|sch=25
Edamer|sch=25
Bergkäse|sch=25
Butterkäse|sch=25
Camembert|por=30
Brie|por=30
Mozzarella|st=125
Feta|por=50
Parmesan|lo=10
Harzer Käse|por=50
Schmelzkäse|sch=20
Sahne|lo=10
Saure Sahne|lo=15
Crème fraîche|lo=15
Milchreis|be=200,te=250
Grießbrei|te=250
Pudding|be=125`,
  'Fleisch und Wurst': `Hähnchenbrust|st=150,por=150
Hähnchenschenkel|st=150
Putenbrust|por=150
Rindersteak|st=180
Rinderhack|por=125
Rindergulasch|te=250
Rinderbraten|sch=80
Schweineschnitzel|st=150
Schweinefilet|por=150
Schweinebraten|sch=80
Kotelett|st=150
Kassler|sch=100
Frikadelle|st=100
Lamm|por=150
Ente|por=150
Leber|por=125
Bratwurst|st=100
Wiener Würstchen|st=50
Currywurst|st=150
Schinken, gekocht|sch=30
Schinken, roh|sch=15
Salami|sch=10
Putenbrust-Aufschnitt|sch=15
Lyoner|sch=20
Leberwurst|lo=20
Mettwurst|lo=20
Speck|por=25`,
  'Fisch': `Lachs|por=150
Räucherlachs|sch=25
Kabeljau|por=150
Seelachs|por=150
Forelle|st=200
Thunfisch, Dose|do=130,por=65
Hering|st=80
Matjes|st=80
Makrele, geräuchert|por=100
Sardinen, Dose|do=90
Garnelen|por=100
Fischstäbchen|st=30
Rollmops|st=90`,
  'Gerichte': `Warme Mahlzeit|te=350
Suppe|te=300
Gemüsesuppe|te=300
Hühnersuppe|te=300
Tomatensuppe|te=300
Kartoffelsuppe|te=300
Linsensuppe|te=300
Erbsensuppe|te=300
Kürbissuppe|te=300
Eintopf|te=350
Labskaus|te=300
Chili con Carne|te=350
Spaghetti Bolognese|te=350
Lasagne|por=300
Pizza|st=350
Flammkuchen|st=300
Kartoffelsalat|por=200
Nudelsalat|por=200
Gemüseauflauf|por=300
Nudelauflauf|por=300
Curry mit Gemüse|te=350
Risotto|te=300
Quiche|st=150
Pfannkuchen|st=80
Kartoffelpuffer|st=70
Sushi|st=30
Döner|st=350
Burger|st=220
Belegtes Brötchen|st=120
Fischbrötchen|st=160`,
  'Aufstrich, Fett und Süßungsmittel': `Butter|lo=10
Margarine|lo=10
Olivenöl|lo=10
Rapsöl|lo=10
Honig|lo=20
Marmelade|lo=20
Nuss-Nougat-Creme|lo=20
Erdnussbutter|lo=20
Mandelmus|lo=20
Ahornsirup|lo=20
Zucker|lo=5
Mayonnaise|lo=15
Ketchup|lo=15
Senf|lo=10
Pesto|lo=15
Remoulade|lo=15
Tomatensoße|por=125
Bratensoße|por=60`,
  'Dips und Soßen': `Kräuterquark|lo=30
Guacamole|lo=25
Salsa|lo=20
Sour Cream|lo=20
Zaziki|lo=25
Aioli|lo=15
Käse-Dip|lo=20
Kräuterbutter|lo=10
Sojasoße|lo=10
Süßsaure Soße|lo=15
Grillsoße|lo=15
Salatdressing|lo=15`,
  'Nüsse und Kerne': `Nüsse|hv=25
Walnüsse|hv=25
Haselnüsse|hv=25
Mandeln|hv=25
Cashewkerne|hv=25
Erdnüsse|hv=25
Pistazien|hv=25
Paranüsse|st=4
Studentenfutter|hv=25
Sonnenblumenkerne|lo=10
Kürbiskerne|lo=10`,
  'Süßes und Snacks': `Schokolade|st=5,por=25
Zartbitterschokolade|st=5,por=25
Schokoriegel|st=45
Müsliriegel|st=25
Proteinriegel|st=45
Butterplätzchen|st=8
Keks|st=10
Lebkuchen|st=30
Spekulatius|st=8
Waffel|st=75
Kuchen|st=100
Apfelkuchen|st=120
Käsekuchen|st=120
Muffin|st=70
Berliner|st=70
Eis|por=75
Gummibärchen|hv=25
Bonbon|st=4
Kartoffelchips|hv=20
Salzstangen|hv=10
Popcorn|hv=10
Cracker|st=5`,
};
const DRINK: Record<string, string> = {
  'Wasser und Tee': `Wasser|gl=200,fl=500
Mineralwasser|gl=200,fl=500
Tee|ta=200
Kräutertee|ta=200
Grüner Tee|ta=200
Schwarzer Tee|ta=200
Ingwertee|ta=200
Brühe|ta=200`,
  'Kaffee': `Kaffee, schwarz|ta=150
Kaffee mit Milch|ta=180
Kaffee mit Hafermilch|ta=180
Espresso|ta=30
Cappuccino|ta=180
Milchkaffee|ta=250
Latte macchiato|gl=300
Kaffee, koffeinfrei|ta=150`,
  'Milch und Pflanzendrinks': `Milch 3,5 %|gl=200
Milch 1,5 %|gl=200
Laktosefreie Milch|gl=200
Buttermilch|gl=200,be=500
Kefir|gl=200
Ayran|be=250
Kakao|ta=200
Hafermilch|gl=200
Sojamilch|gl=200
Mandelmilch|gl=200
Reisdrink|gl=200
Protein-Drink|dr=300
Trinknahrung|fl=200`,
  'Saft und Limonade': `Saft|gl=200
Orangensaft|gl=200
Apfelsaft|gl=200
Apfelschorle|gl=200,fl=500
Traubensaft|gl=200
Tomatensaft|gl=200
Gemüsesaft|gl=200
Karottensaft|gl=200
Smoothie|gl=200,fl=250
Limonade|gl=200
Cola|gl=200,do=330
Cola, zuckerfrei|gl=200,do=330
Eistee|gl=200
Malzbier|fl=330
Energydrink|do=250`,
  'Bier und Wein': `Alkoholfreies Bier|fl=330,do=500
Bier|fl=330,gl=300
Wein|gl=150
Sekt|gl=100`,
};
/** A1/A2: je Aktivität nur die passenden Angaben */
const MOVE: Record<string, string> = {
  'Gehen und draußen': `Spazieren|min,km,steps
Gehen|km,min,steps
Wandern|km,min
Nordic Walking|km,min
Bergsteigen|min,km
Mit dem Hund gehen|min,km
Gartenarbeit|min
Holz machen|min
Reiten|min
Inlineskaten|min,km
Skateboard|min
Geocaching|min,km`,
  'Laufen und Rad': `Laufen|km,min
Joggen|km,min
Intervalltraining|min,km
Radfahren|km,min
E-Bike|km,min
Mountainbike|km,min
Rennrad|km,min
Triathlon|min,km`,
  'Kraft und Geräte': `Krafttraining|min
Kraftübungen|min
Kraftgeräte|min
Hanteltraining|min
Kettlebell|min
Liegestütze|min
Functional Training|min
CrossFit|min
Laufband|min,km
Ergometer|min,km
Crosstrainer|min,km
Rudergerät|min,km
Stepper|min
Treppensteigen|min
Seilspringen|min
Trampolin|min`,
  'Kurse und Beweglichkeit': `Dehnen|min
Yoga|min
Pilates|min
Faszientraining|min
Rückengymnastik|min
Krankengymnastik|min
Reha-Sport|min
Gymnastik|min
Aerobic|min
Zumba|min
Spinning|min,km
HIIT|min
Bauch, Beine, Po|min
Balance-Übungen|min
Qigong|min
Tai-Chi|min`,
  'Ballsport und Schläger': `Fußball|min
Handball|min
Basketball|min
Volleyball|min
Beachvolleyball|min
Hockey|min
Football|min
Rugby|min
Baseball|min
Tennis|min
Tischtennis|min
Badminton|min
Squash|min
Padel|min
Golf|min
Minigolf|min
Bowling|min
Kegeln|min
Boule|min
Frisbee|min`,
  'Wasser': `Schwimmen|min
Aquafitness|min
Rudern|min,km
Kanu oder Kajak|min,km
Stand-up-Paddling|min,km
Segeln|min
Surfen|min
Windsurfen|min
Kitesurfen|min
Tauchen|min
Schnorcheln|min`,
  'Kampfsport': `Boxen|min
Kickboxen|min
Judo|min
Karate|min
Taekwondo|min
Jiu-Jitsu|min
Aikido|min
Ringen|min
Selbstverteidigung|min
Fechten|min`,
  'Winter': `Skifahren|min
Langlauf|km,min
Snowboard|min
Schlittschuhlaufen|min
Eishockey|min
Schlittenfahren|min
Schneeschuhwandern|min,km`,
  'Tanzen, Klettern und mehr': `Tanzen|min
Ballett|min
Hip-Hop|min
Klettern|min
Bouldern|min
Turnen|min
Leichtathletik|min
Bogenschießen|min
Billard|min
Dart|min`,
  'Alltag in Bewegung': `Schritte am Tag|steps
Hausarbeit|min
Einkaufen zu Fuß|min,km
Mit Kindern toben|min
Heimwerken|min
Umzug oder Schleppen|min
Schwere Arbeit|min`,
  'Zur Ruhe kommen': `Meditation|min
Atemübung|min
Body-Scan|min
Progressive Muskelentspannung|min
Autogenes Training|min
Achtsamkeitsübung|min
Sauna|min
Entspannungsbad|min
Mittagsruhe|min
Musik hören|min
Lesen|min`,
};
/** M1: Befinden – ohne Wertung, Stärke etwas · deutlich · stark */
const MOOD: Record<string, string> = {
  'Ruhe und Kraft': 'ruhig|klar|zufrieden|zuversichtlich|dankbar|gelassen|entspannt|ausgeglichen|erleichtert|wach|voller Energie|motiviert|stolz|mutig',
  'Freude und Nähe': 'fröhlich|glücklich|verbunden|geborgen|geliebt|verliebt|neugierig|begeistert|berührt|hoffnungsvoll',
  'Müde und schwer': 'müde|erschöpft|antriebslos|leer|schwer|kraftlos|lustlos|gelangweilt',
  'Unruhe und Druck': 'angespannt|unruhig|überfordert|abgelenkt|gestresst|nervös|rastlos|grübelnd|unter Druck|überreizt',
  'Traurig und allein': 'traurig|einsam|enttäuscht|sehnsüchtig|verletzt|hilflos|hoffnungslos|niedergeschlagen',
  'Angst und Unsicherheit': 'ängstlich|besorgt|unsicher|misstrauisch|erschrocken|beschämt|schuldig',
  'Ärger': 'gereizt|wütend|genervt|frustriert|ungeduldig|eifersüchtig',
  'Körper': 'Kopfschmerzen|Bauchschmerzen|Rückenschmerzen|verspannt|übel|schwindelig|appetitlos|hungrig|satt|frierend|Herzklopfen',
};

const slug = (s: string) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const rows = (src: Record<string, string>, cat: Cat, base: 'g' | 'ml'): PoolItem[] =>
  Object.entries(src).flatMap(([group, text]) => text.split('\n').map((line) => {
    const [name, list] = line.split('|') as [string, string];
    const per = Object.fromEntries(list.split(',').map((p) => { const [u, g] = p.split('='); return [u!, Number(g)]; }));
    return { id: `${cat}-${slug(name)}`, name, cat, group, units: [...Object.keys(per), base], per, base };
  }));

export const POOL: PoolItem[] = [
  ...rows(FOOD, 'essen', 'g'),
  ...rows(DRINK, 'trinken', 'ml'),
  ...Object.entries(MOVE).flatMap(([group, text]) => text.split('\n').map((line): PoolItem => {
    const [name, units] = line.split('|') as [string, string];
    return { id: `bewegung-${slug(name)}`, name, cat: 'bewegung', group, units: units.split(','), per: {} };
  })),
  ...Object.entries(MOOD).flatMap(([group, text]) => text.split('|').map((name): PoolItem => ({ id: `befinden-${slug(name)}`, name, cat: 'befinden', group, units: ['stufe'], per: {} }))),
];
const BY_ID = new Map(POOL.map((p) => [p.id, p]));
export const poolById = (id: string | undefined): PoolItem | undefined => (id ? BY_ID.get(id) : undefined);

/** F11: kleine neutrale Auswahl fürs erste Öffnen – nichts ist vorab angehakt */
export const STARTERS = ['Brot', 'Müsli', 'Joghurt', 'Ei', 'Käse', 'Obst', 'Gemüse', 'Suppe', 'Warme Mahlzeit', 'Nüsse', 'Wasser', 'Tee', 'Kaffee, schwarz', 'Saft', 'Gehen', 'Spazieren', 'Radfahren', 'Dehnen', 'Meditation', 'ruhig', 'müde', 'angespannt']
  .map((n) => POOL.find((p) => p.name === n)!);

/** Vorschläge für „Dazu“, je nachdem was man eintippt – alles andere über die Suche */
const WITH: [RegExp, string][] = [
  [/^(Wasser und Tee|Kaffee)$/, 'Hafermilch|Milch 1,5 %|Milch 3,5 %|Sojamilch|Zucker|Honig'],
  [/^(Saft|Bier)/, 'Mineralwasser|Wasser|Limonade'],
  [/^Brot/, 'Butter|Margarine|Käse|Schinken, gekocht|Marmelade|Honig|Frischkäse'],
  [/^Müsli/, 'Milch 1,5 %|Hafermilch|Joghurt|Obst|Honig'],
  [/^Süßes/, 'Kräuterquark|Guacamole|Salsa|Sour Cream|Käse-Dip'],
  [/^Beilagen/, 'Bratensoße|Tomatensoße|Kräuterquark|Butter|Ketchup'],
  [/^(Gemüse|Hülsen)/, 'Salatdressing|Olivenöl|Kräuterquark|Hummus|Butter'],
  [/^(Obst|Milch)/, 'Honig|Müsli|Nüsse|Obst|Zucker'],
];
export function suggestAdds(ref: string | undefined, cat: Cat): PoolItem[] {
  const me = poolById(ref);
  const names = WITH.find(([re]) => re.test(me?.group ?? ''))?.[1] ?? (cat === 'trinken' ? 'Hafermilch|Milch 1,5 %|Mineralwasser|Wasser|Zucker' : 'Ketchup|Senf|Mayonnaise|Kräuterquark|Salsa|Butter');
  return names.split('|').map((n) => POOL.find((p) => p.name === n)!).filter((p) => p && p.id !== me?.id);
}

/** A369: übliche Zutaten für ein Gericht bzw. eine Mischung – was man als Kachel hat, steht davor */
const COOK = { essen: 'Kartoffeln, gekocht|Reis, gekocht|Nudeln, gekocht|Ei|Käse|Zwiebel|Tomate|Olivenöl|Butter', trinken: 'Hafermilch|Milch 1,5 %|Wasser|Banane|Haferflocken|Honig' };
export const suggestParts = (cat: Cat): PoolItem[] => (cat === 'trinken' ? COOK.trinken : COOK.essen).split('|').flatMap((n) => POOL.find((p) => p.name === n && p.base) ?? []);

/** Wörter aus allen Namen im Pool – für `aliasHit` */
let KNOWN: Set<string> | undefined;
const known = (w: string) => (KNOWN ??= new Set(POOL.flatMap((p) => fold(p.name).split(' ')))).has(w);
/**
 * Suche: alle Wörter müssen vorkommen – im Namen, in der Gruppe oder als anderes Wort für den Namen (A372: „Rotwein“ → Wein).
 * Treffer am Wortanfang zuerst, dann im Namen, dann über ein anderes Wort, dann über die Gruppe.
 */
/**
 * A422 (beim Prüfen: „250 g Mehl“ → „Braunhirse Mehl“, alle Sorten gleich gewertet und dann alphabetisch): Was ein Wort ohne weitere Angabe
 * im Handel meint, steht zuerst. Nur, wo es eindeutig ist; nur ein Vorschlag, der Name bleibt sichtbar. Weitere Einträge nur mit Begründung.
 * „Mehl“: Haushaltsmehl ist Weizenmehl Type 405.
 */
export const PLAIN: Record<string, string> = { mehl: 'Weizen Mehl, Type 405', /* A423: „Salz“ ohne Angabe ist Speise- oder Kochsalz (BLS „Speisesalz/Siedesalz/Tafelsalz“) */ salz: 'Speisesalz/Siedesalz/Tafelsalz', /* A424: „Ei“ ohne Angabe ist im Handel und in Rezepten das Hühnerei; Rezepte zählen roh (BLS „Hühnerei roh“, Richtgewicht 1 Stück) */ ei: 'Hühnerei roh' };
/** A424: Endungen, die nur wie ein kurzes Wort aussehen – „-frei“ (glutenfrei, eifrei), „Brei“, „allerlei“ sind keine Eier, „Schwein“ ist kein Wein */
const NOT_KIND = ['frei', 'brei', 'lei', 'schwein'];
/** A423: Wörter, nach denen im Namen keine Grundwörter mehr kommen */
const MODS = new Set(['mit', 'ohne', 'aus', 'und', 'in', 'im', 'auf', 'nach', 'von', 'vom', 'zum', 'zur', 'fur', 'für']);
export function searchPool<T extends { name: string; group: string }>(items: T[], query: string): T[] {
  const words = fold(query).split(' ').filter(Boolean);
  if (!words.length) return items;
  // A420: „Weizenmehl“ findet auch „Weizen Mehl, Type 405“ (BLS schreibt Wörter oft getrennt) – derselbe Text ohne Leerzeichen
  const has = (t: string, w: string) => { const f = fold(t); return f.includes(w) || f.replace(/[\s,]+/g, '').includes(w); };
  // A421: „Salz“ soll zuerst „Speisesalz/…/Tafelsalz“ finden, nicht „Salzstangen“ – ein Namensteil, der das Wort ist oder (ab 4 Buchstaben) darauf endet, ist eine Art davon (im Deutschen steht das Grundwort hinten)
  // A421: „Milch 3,5 %“ (beginnt mit dem Wort) vor „Buttermilch“ (Grundwort) – sonst rutschte die gewöhnliche Milch hinter jede Zusammensetzung
  // A422 (online „Salz“ → „Auberginen gedünstet (mit Fett und Salz)“ vor Speisesalz): Klammerzusätze zählen nicht als Grundwort
  // A423 (online „Salz“ → „Gemüsesaft aus Tomate, mit Salz“ zuerst): Grundwort ist nur, was vor dem ersten Komma und vor „mit“, „aus“, „und“ … steht – dahinter sind es Zutaten oder Zusätze
  // A424: bei Bindestrich-Wörtern ist der letzte Teil das Grundwort („Ei-Einlauf“ ist ein Einlauf, „Mate-Tee“ ein Tee)
  const parts = (i: T) => { const l = i.name.replace(/\([^)]*\)/g, ' ').split(',')[0]!.split(/[\s/()]+/).map((t) => fold(t.split('-').filter(Boolean).at(-1) ?? t)).filter(Boolean); const k = l.findIndex((x, j) => j > 0 && MODS.has(x)); return k > 0 ? l.slice(0, k) : l; };
  // A424 (Offen aus A423: „Ei“ → „Ei-Einlauf“, „Öl“ → Fisch in Öl zuerst): kurze Wörter (2–3 Buchstaben) zählen als Grundwort am Ende, wenn mindestens drei Buchstaben davor stehen („Rapsöl“, „Hühnerei“) – außer `NOT_KIND`
  const kind = (x: string, w: string) => x.endsWith(w) && (w.length >= 4 || x.length >= w.length + 3) && !NOT_KIND.some((n) => { const f = fold(n); return f.length > w.length && f.endsWith(w) && x.endsWith(f); });
  // A425 (beim Prüfen: „Ei“ → Feige, Grießbrei, Heidelbeeren, Schweinebraten, Seitan): kurze Wörter (2–3 Buchstaben) nur am Wortanfang oder als Grundwort am Ende (`kind`), nie mittendrin
  const short3 = (t: string, w: string) => fold(t).split(/[^\p{L}\d]+/u).filter(Boolean).some((x) => x.startsWith(w) || kind(x, w) || (x.endsWith(`${w}er`) && x.length >= w.length + 5)); // „Wachteleier“
  const hit = items.filter((i) => words.every((w) => (w.length <= 3 ? short3(i.name, w) /* nur der Name: die Gruppe „Milchprodukte und Ei“ zog sonst Grießbrei mit */ : has(`${i.name} ${i.group}`, w)) || aliasHit(i.name, w, known)));
  const head = (i: T) => { const w = words[0]!; return parts(i).some((x) => x === w) ? -1.5 : parts(i).some((x) => kind(x, w)) ? -1 : 0; };
  /** A422: bei gleichem Rang das kürzere Grundwort zuerst („Speisesalz“ vor „Nitritpökelsalz“) */
  const short = (i: T) => { const w = words[0]!; const l = parts(i).filter((x) => kind(x, w)).map((x) => x.length); return l.length ? Math.min(...l) : 99; };
  /** A424 (beim Prüfen: „2 Eigelb“ → „Hühnerei Eigelb, gebacken“): bei gleichem Rang die rohe Form zuerst – der Rechner zählt Rohgewicht */
  /** A424: „Milch fettarm …“ vor „H-Milch …“ – wer mit dem Wort beginnt, geht bei gleichem Rang vor */
  const lead = (i: T) => (fold(i.name).split(/[\s,]+/)[0] === words[0] ? 0 : 1);
  const raw = (i: T) => (/(^|[\s,])roh($|[\s,])/.test(fold(i.name)) && !/^[^\s,]*-/.test(i.name) ? 0 : 1); // nicht für „Eier-Frischteigwaren … roh“: das Grundwort steht hinter dem Bindestrich
  const rank = (i: T) => (words.length === 1 && !!PLAIN[words[0]!] && fold(PLAIN[words[0]!]!) === fold(i.name) ? -3 : fold(i.name) === words[0] || parts(i)[0] === words[0] ? -2 : head(i) < 0 ? head(i) : fold(i.name).startsWith(words[0]!) || fold(i.name).replace(/[\s,]+/g, '').startsWith(words[0]!) ? 0 : has(i.name, words[0]!) ? 1 : aliasStarts(i.name, words[0]!, known) ? 2 : aliasHit(i.name, words[0]!, known) ? 2.5 : 3);
  return hit.sort((a, b) => rank(a) - rank(b) || (rank(a) === -1 ? short(a) - short(b) : 0) || (rank(a) <= -1 ? lead(a) - lead(b) || raw(a) - raw(b) : 0) || a.name.localeCompare(b.name, 'de', { numeric: true })); // A421: „Type 405“ vor „Type 1050“
}
/** Über welches andere Wort ein Treffer kam („Rotwein“) – zum Anzeigen unter dem Namen. Nichts, wenn der Name selbst passt */
export function foundAs(name: string, query: string): string | undefined {
  const n = fold(name);
  for (const w of fold(query).split(' ').filter(Boolean)) if (!n.includes(w)) { const a = aliasHit(name, w, known); if (a) return a; }
  return undefined;
}
/** A421: Einzahl mitsuchen – „Eier“ → „Ei“, „Tomaten“ → „Tomate“, „Zwiebeln“ → „Zwiebel“; das Wort selbst zuerst. Nur Endungen abschneiden, nichts raten */
export function singulars(q: string): string[] {
  const w = q.trim(); const l = [w];
  for (const suf of ['er', 'en', 'n', 'e', 's']) if (w.length > suf.length + 1 && w.toLocaleLowerCase('de').endsWith(suf)) l.push(w.slice(0, -suf.length));
  return [...new Set(l)];
}

