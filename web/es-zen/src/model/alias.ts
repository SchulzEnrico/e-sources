/**
 * A372 (F-282): Andere Wörter für dasselbe – „Rotwein“ findet „Wein“, „Möhre“ findet „Karotte“.
 * Links steht, was im Namen gesucht wird, rechts die anderen Wörter dafür (Sorten, Gegend, andere Schreibweise).
 * Ein „=“ hinten heißt: nur als ganzes Wort im Namen („Wein“ soll nicht „Weintrauben“ finden).
 * Sonst reicht der Teil im Namen („Kartoffel“ findet „Pellkartoffeln“ und „Kartoffelbrei“).
 * Nur feste Paare, nichts wird geraten. Mengen, Werte und Einordnung hängen nie an einem anderen Wort.
 */
const ALIASES: Record<string, string> = {
  // Getränke
  'Wein=': 'Rotwein Weißwein Rosé Roséwein Weinschorle Glühwein Riesling Merlot Grauburgunder Weißburgunder Spätburgunder Chardonnay Dornfelder Lambrusco Rioja',
  'Sekt=': 'Prosecco Champagner Schaumwein Crémant Cava Spumante',
  'Bier=': 'Pils Pilsener Pilsner Weizen Weizenbier Weißbier Hefeweizen Radler Alster Lager Kölsch Altbier Helles Export Bockbier Schwarzbier Craftbeer',
  'Mineralwasser': 'Sprudel Sprudelwasser Selters Tafelwasser',
  'Cola': 'Coke',
  'Kakao': 'Trinkschokolade Schokomilch',
  'Kaffee': 'Filterkaffee Bohnenkaffee',
  'Milchkaffee': 'Kaffeelatte',
  'Brühe': 'Bouillon Fond Kraftbrühe',
  'Limonade': 'Brause',
    // Gemüse und Obst
  'Karotte': 'Möhre Möhren Mohrrübe Mohrrüben Rübli',
  'Tomate': 'Paradeiser',
  'Aubergine': 'Melanzani',
  'Zucchini': 'Zucchetti',
  'Blumenkohl': 'Karfiol',
  'Rosenkohl': 'Kohlsprossen',
  'Rotkohl': 'Blaukraut Rotkraut',
  'Weißkohl': 'Weißkraut',
  'Rote Bete': 'Randen Rote-Rüben',
  'Lauch': 'Porree',
  'Rucola': 'Rauke',
  'Feldsalat': 'Rapunzel Nüsslisalat Vogerlsalat',
  'Champignons': 'Pilze Champignon',
  'Mais=': 'Kukuruz',
  'Aprikose': 'Marille Marillen',
  'Pflaume': 'Zwetschge Zwetschgen Zwetschke Zwetsche Zwetschen',
  'Johannisbeeren': 'Ribisel',
  'Heidelbeeren': 'Blaubeeren',
  'Orange': 'Apfelsine Apfelsinen',
  // Beilagen und Gerichte
  'Kartoffel': 'Erdapfel Erdäpfel Grumbeere',
  'Kartoffelbrei': 'Püree Kartoffelpüree Stampf Stampfkartoffeln',
  'Kartoffelklöße': 'Knödel Kartoffelknödel Klöße',
  'Kartoffelpuffer': 'Reibekuchen Reiberdatschi Rösti',
  'Pommes frites': 'Fritten',
  'Nudeln': 'Pasta Penne Makkaroni Fusilli Tagliatelle Spaghetti',
  'Porridge': 'Haferbrei Oatmeal',
  'Pfannkuchen': 'Eierkuchen Palatschinken Crêpe Crêpes Plinsen',
  'Döner': 'Kebab Dürüm',
  'Frikadelle': 'Bulette Buletten Fleischpflanzerl Fleischküchle Klops Hacksteak',
  // Brot
  'Brötchen': 'Semmel Semmeln Schrippe Schrippen Weck Wecken Weckle Rundstück',
  'Brot=': 'Stulle Bemme',
  // Milch, Fleisch, Fisch
  'Joghurt': 'Jogurt Yoghurt Yogurt',
  'Quark': 'Topfen',
  'Sahne': 'Rahm Schlagsahne Schlagobers Obers',
  'Hüttenkäse': 'Cottage',
  'Hähnchen': 'Huhn Hühnchen Poulet Geflügel Chicken',
  'Rinderhack': 'Hackfleisch Gehacktes Faschiertes',
  'Speck': 'Bacon',
  'Schinken': 'Prosciutto',
  'Wiener Würstchen': 'Frankfurter Wienerle Würstel',
  'Garnelen': 'Shrimps Krabben Gambas Scampi',
  // Aufstrich, Soßen, Süßes
  'Marmelade': 'Konfitüre Gelee',
  'Nuss-Nougat-Creme': 'Nougatcreme Schokocreme Schokoaufstrich',
  'Erdnussbutter': 'Erdnusscreme',
  'Zaziki': 'Tzatziki',
  'Berliner': 'Krapfen Kreppel',
  'Eis=': 'Eiscreme Speiseeis Glace Softeis',
  'Gummibärchen': 'Fruchtgummi',
  // Bewegung
  'Radfahren': 'Fahrrad Fahrradfahren Radeln',
  'Krafttraining': 'Fitnessstudio Gym Fitness Muckibude',
  'Spazieren': 'Spaziergang Spazierengehen',
  'Schwimmen': 'Bahnen',
};

/** Wie die Suche Wörter vergleicht: klein, ohne Akzente, ä → ae, ß → ss */
export const fold = (s: string): string =>
  s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/sauce/g, 'sosse') // „Tomatensauce“ findet „Tomatensoße“
    .replace(/[^a-z0-9]+/g, ' ').trim();

interface Alias { word: string; target: string; whole: boolean }
const LIST: Alias[] = Object.entries(ALIASES).flatMap(([t, words]) => {
  const whole = t.endsWith('=');
  const target = fold(whole ? t.slice(0, -1) : t);
  return words.split(' ').map((w) => ({ word: fold(w.replace(/-/g, ' ')).replace(/ /g, ''), target, whole }));
});

/** Ein anderes Wort zählt erst ab 4 Buchstaben – sonst fände „rot“ schon den Wein */
const MIN = 4;

/**
 * Passt das getippte Wort (`w`, schon gefaltet) über ein anderes Wort zum Namen?
 * Gibt das andere Wort in seiner Schreibweise zurück („Rotwein“), sonst nichts.
 * `known`: Ist das Getippte selbst schon ein Wort aus der Liste („Bohnen“, „Apfel“, „schwarz“), zählt ein anderes Wort nur,
 * wenn es genau gleich ist – sonst fände „Bohnen“ den Kaffee über „Bohnenkaffee“.
 */
export function aliasHit(name: string, w: string, known?: (w: string) => boolean): string | undefined {
  const a = find(name, w, known);
  return a ? wordOf(a.word) : undefined;
}
/** Beginnt der Name mit dem, wofür das andere Wort steht? Dann steht er vorn („Semmel“: Brötchen vor Belegtes Brötchen) */
export const aliasStarts = (name: string, w: string, known?: (w: string) => boolean): boolean => {
  const a = find(name, w, known);
  return !!a && fold(name).replace(/ /g, '').startsWith(a.target.replace(/ /g, ''));
};
function find(name: string, w: string, known?: (w: string) => boolean): Alias | undefined {
  if (w.length < MIN) return undefined;
  const n = fold(name);
  const words = n.split(' ');
  const exact = known?.(w) ?? false;
  return LIST.find((x) => (exact ? x.word === w : x.word.startsWith(w)) && (x.whole ? words.includes(x.target) : n.replace(/ /g, '').includes(x.target.replace(/ /g, ''))));
}

const SPELLED = new Map(Object.values(ALIASES).flatMap((s) => s.split(' ')).map((w) => [fold(w.replace(/-/g, ' ')).replace(/ /g, ''), w.replace(/-/g, ' ')]));
const wordOf = (folded: string) => SPELLED.get(folded) ?? folded;

/** Alle Paare – für den Test, dass jedes Ziel wirklich im Pool steht */
export const ALIAS_TARGETS = Object.keys(ALIASES).map((t) => ({ target: t.replace(/=$/, ''), whole: t.endsWith('=') }));
