/**
 * F-205: Begrüßung wählbar – Standard (Tageszeit), Regionalgruß, bekannter Spruch, Zufall aus eigener
 * Auswahl oder eigener Text mit {Name}. Liste freigegeben im Claude Doc „Begrüßungen zur Auswahl“
 * (Enrico, 23.11.2026): 18 Regionalgrüße, 10 internationale, 20 Sprüche (Original / mit Name / deutsch).
 * Grüße mit Tageszeit fallen außerhalb ihrer Zeit auf den Standard zurück. Nur Spruchtext – kein Logo,
 * keine Stimme der Vorlage (Marken).
 */
import { GREET_TEXT, WELCOME_DESC_TEXT as WD } from './terms';

/** Stunden [von, bis) – z. B. [11, 14] = 11:00 bis 13:59. */
export type Hours = [number, number];

export interface Greet {
  id: string;
  /** Gruß wie in der Liste, z. B. „Moin“ */
  label: string;
  /** Anzeige mit Platzhalter {Name} */
  text: string;
  /** Region bzw. Sprache (V243: Text aus WELCOME_DESC_TEXT.where) */
  where: string;
  hours?: Hours;
}

export interface Quote {
  id: string;
  /** Original */
  orig: string;
  /** Original mit Name */
  name: string;
  /** deutsche Fassung */
  de: string;
  /** Herkunft */
  from: string;
  /** „Passt zu“ – nur Hinweis */
  fits: string;
  hours?: Hours;
}

const DAY: Hours = [6, 18];
const MORNING: Hours = [5, 11];

export const REGIONAL: Greet[] = [
  { id: 'moin', label: 'Moin', text: 'Moin, {Name}!', where: WD.where.moin },
  { id: 'moinmoin', label: 'Moin moin', text: 'Moin moin, {Name}!', where: WD.where.moinmoin },
  { id: 'moinsen', label: 'Moinsen', text: 'Moinsen, {Name}!', where: WD.where.moinsen },
  { id: 'servus', label: 'Servus', text: 'Servus, {Name}!', where: WD.where.servus },
  { id: 'gruessgott', label: 'Grüß Gott', text: 'Grüß Gott, {Name}!', where: WD.where.gruessgott },
  { id: 'griassdi', label: 'Griaß di', text: 'Griaß di, {Name}!', where: WD.where.griassdi },
  { id: 'habedere', label: 'Habedere', text: 'Habedere, {Name}!', where: WD.where.habedere },
  { id: 'grueezi', label: 'Grüezi', text: 'Grüezi, {Name}!', where: WD.where.grueezi },
  { id: 'hoi', label: 'Hoi', text: 'Hoi {Name}!', where: WD.where.hoi },
  { id: 'salue', label: 'Salü', text: 'Salü {Name}!', where: WD.where.salue },
  { id: 'gude', label: 'Gude', text: 'Gude, {Name}!', where: WD.where.gude },
  { id: 'tach', label: 'Tach', text: 'Tach, {Name}!', where: WD.where.tach, hours: DAY },
  { id: 'gunntach', label: 'Gunn Tach', text: 'Gunn Tach, {Name}!', where: WD.where.gunntach, hours: DAY },
  { id: 'glueckauf', label: 'Glück auf', text: 'Glück auf, {Name}!', where: WD.where.glueckauf },
  { id: 'jutentach', label: 'Juten Tach', text: 'Juten Tach, {Name}!', where: WD.where.jutentach, hours: DAY },
  { id: 'na', label: 'Na?', text: 'Na, {Name}?', where: WD.where.na },
  { id: 'mahlzeit', label: 'Mahlzeit', text: 'Mahlzeit, {Name}!', where: WD.where.mahlzeit, hours: [11, 14] },
  { id: 'gruessdich', label: 'Grüß dich', text: 'Grüß dich, {Name}!', where: WD.where.gruessdich },
];

export const INTERNATIONAL: Greet[] = [
  { id: 'hi', label: 'Hello / Hi', text: 'Hi {Name}!', where: WD.where.hi },
  { id: 'hej', label: 'Hej', text: 'Hej {Name}!', where: WD.where.hej },
  { id: 'hola', label: 'Hola', text: '¡Hola, {Name}!', where: WD.where.hola },
  { id: 'ciao', label: 'Ciao', text: 'Ciao {Name}!', where: WD.where.ciao },
  { id: 'salut', label: 'Bonjour / Salut', text: 'Salut {Name} !', where: WD.where.salut },
  { id: 'ola', label: 'Olá', text: 'Olá, {Name}!', where: WD.where.ola },
  { id: 'merhaba', label: 'Merhaba', text: 'Merhaba {Name}!', where: WD.where.merhaba },
  { id: 'aloha', label: 'Aloha', text: 'Aloha, {Name}!', where: WD.where.aloha },
  { id: 'konnichiwa', label: 'Konnichiwa', text: 'Konnichiwa, {Name}!', where: WD.where.konnichiwa },
  { id: 'ahoj', label: 'Ahoj', text: 'Ahoj {Name}!', where: WD.where.ahoj },
];

export const QUOTES: Quote[] = [
  { id: 'commander', orig: 'Welcome back, Commander.', name: 'Welcome back, Commander {Name}.', de: 'Willkommen zurück, Commander {Name}.', from: WD.from.commander, fits: WD.fits.commander },
  { id: 'freeman', orig: 'Rise and shine, Mr. Freeman.', name: 'Rise and shine, {Name}.', de: 'Aufwachen, {Name}. Die Arbeit ruft.', from: WD.from.freeman, fits: WD.fits.freeman, hours: MORNING },
  { id: 'hellothere', orig: 'Hello there!', name: 'Hello there, {Name}!', de: 'Hallo, {Name}!', from: WD.from.hellothere, fits: WD.fits.hellothere },
  { id: 'neo', orig: 'Wake up, Neo …', name: 'Wake up, {Name} …', de: 'Aufwachen, {Name} …', from: WD.from.neo, fits: WD.fits.neo, hours: MORNING },
  { id: 'listen', orig: 'Hey, listen!', name: 'Hey, listen, {Name}!', de: 'Hey, hör mal, {Name}!', from: WD.from.listen, fits: WD.fits.listen },
  { id: 'vietnam', orig: 'Good morning, Vietnam!', name: 'Good morning, {Name}!', de: 'Guten Morgen, {Name}!', from: WD.from.vietnam, fits: WD.fits.vietnam, hours: MORNING },
  { id: 'prosper', orig: 'Live long and prosper.', name: 'Live long and prosper, {Name}.', de: 'Lebe lang und in Frieden, {Name}.', from: WD.from.prosper, fits: WD.fits.prosper },
  { id: 'force', orig: 'May the Force be with you.', name: 'May the Force be with you, {Name}.', de: 'Möge die Macht mit dir sein, {Name}.', from: WD.from.force, fits: WD.fits.force },
  { id: 'goodnews', orig: 'Good news, everyone!', name: 'Good news, {Name}!', de: 'Gute Nachrichten, {Name}!', from: WD.from.goodnews, fits: WD.fits.goodnews },
  { id: 'friend', orig: 'Hello, friend.', name: 'Hello, {Name}.', de: 'Hallo, Freund.', from: WD.from.friend, fits: WD.fits.friend },
  { id: 'world', orig: 'Hello, World!', name: 'Hello, World! Hello, {Name}!', de: 'Hallo, Welt – hallo, {Name}!', from: WD.from.world, fits: WD.fits.world },
  { id: 'player', orig: 'Player One, ready.', name: 'Player {Name}, ready.', de: 'Spieler {Name}, bereit.', from: WD.from.player, fits: WD.fits.player },
  { id: 'coin', orig: 'Insert coin', name: 'Insert coin, {Name} …', de: 'Münze einwerfen, {Name} …', from: WD.from.coin, fits: WD.fits.coin },
  { id: 'achievement', orig: 'Achievement unlocked', name: 'Achievement unlocked: {Name} is back!', de: 'Erfolg freigeschaltet: Wieder da, {Name}!', from: WD.from.achievement, fits: WD.fits.achievement },
  { id: 'johnny', orig: "Here's Johnny!", name: "Here's {Name}!", de: 'Da ist {Name}!', from: WD.from.johnny, fits: WD.fits.johnny },
  { id: 'houston', orig: 'Houston, we have a problem.', name: 'Houston, no problem – {Name} is here.', de: 'Houston, kein Problem – {Name} ist da.', from: WD.from.houston, fits: WD.fits.houston },
  { id: 'ahoi', orig: 'Ahoi!', name: 'Ahoy, {Name}!', de: 'Ahoi, {Name}!', from: WD.from.ahoi, fits: WD.fits.ahoi },
  { id: 'ready', orig: 'Bereit, wenn du es bist.', name: 'Ready when you are, {Name}.', de: 'Bereit, wenn du es bist, {Name}.', from: WD.from.ready, fits: WD.fits.ready },
  { id: 'mission', orig: 'Your mission begins now.', name: 'Your mission begins now, {Name}.', de: 'Deine Mission beginnt jetzt, {Name}.', from: WD.from.mission, fits: WD.fits.mission },
  { id: 'stay', orig: 'Stay awhile …', name: 'Stay awhile, {Name} …', de: 'Bleib ein Weilchen, {Name}.', from: WD.from.stay, fits: WD.fits.stay },
];

export type WelcomeMode = 'standard' | 'regional' | 'quote' | 'random' | 'custom';
/** Sprachwahl je Spruch: Original, Original mit Name, deutsche Fassung */
export type QuoteForm = 'orig' | 'name' | 'de';
export type RandomEvery = 'day' | 'open';

export interface Welcome {
  mode: WelcomeMode;
  /** Regional- oder internationaler Gruß (Id aus REGIONAL/INTERNATIONAL) */
  greet: string;
  /** Spruch (Id aus QUOTES) */
  quote: string;
  form: QuoteForm;
  /** Auswahl für Zufall: „r:moin“, „q:commander“ (r = Gruß, q = Spruch) */
  pool: string[];
  every: RandomEvery;
  /** eigener Text mit {Name} */
  custom: string;
}

export const CUSTOM_MAX = 80;

export const WELCOME_DEFAULT: Welcome = {
  mode: 'standard',
  greet: 'moin',
  quote: 'commander',
  form: 'name',
  pool: ['r:moin', 'r:servus', 'r:gude', 'q:commander', 'q:hellothere', 'q:force'],
  every: 'day',
  custom: '',
};

const GREETS = [...REGIONAL, ...INTERNATIONAL];
export const greetById = (id: string): Greet | undefined => GREETS.find((g) => g.id === id);
export const quoteById = (id: string): Quote | undefined => QUOTES.find((q) => q.id === id);

/** Alle Einträge für die Zufallsauswahl (Schlüssel, Name in der Liste, Gruppe). */
export const POOL_ALL: { key: string; label: string; group: 'regional' | 'international' | 'quote' }[] = [
  ...REGIONAL.map((g) => ({ key: 'r:' + g.id, label: g.label, group: 'regional' as const })),
  ...INTERNATIONAL.map((g) => ({ key: 'r:' + g.id, label: g.label, group: 'international' as const })),
  ...QUOTES.map((q) => ({ key: 'q:' + q.id, label: q.orig, group: 'quote' as const })),
];

const inHours = (h: Hours | undefined, hour: number): boolean => !h || (hour >= h[0] && hour < h[1]);

/** Zeitfenster als Text, z. B. „11–14 Uhr“ bzw. „11:00–14:00“ (leer = immer); V243: über terms.ts. */
export const hoursText = (h?: Hours): string => (h ? WD.hours(h[0], h[1]) : '');

/**
 * {Name} einsetzen. Ohne Namen fällt der Platzhalter samt Komma davor weg: „Moin, {Name}!“ → „Moin!“.
 */
export function fillName(text: string, name: string): string {
  const n = name.replace(/\s+/g, ' ').trim();
  if (n) return text.split('{Name}').join(n);
  return text.replace(/,?\s*\{Name\}/g, '').replace(/\s+([!?.])/g, '$1').replace(/\s{2,}/g, ' ').trim();
}

/** Gruß je Tageszeit (Standard): Morgen 5–9, Tag 9–17, Abend 17–23 Uhr, nachts „Hallo“. */
export function standardGreeting(hour: number, name = ''): string {
  const H = GREET_TEXT.hello;
  const g = hour >= 5 && hour < 9 ? H.morning : hour >= 9 && hour < 17 ? H.day : hour >= 17 && hour < 23 ? H.evening : H.night;
  const n = name.replace(/\s+/g, ' ').trim();
  return n ? `${g}, ${n}` : g;
}

/** Text eines Spruchs in der gewählten Form; „mit Name“ ohne Namen zeigt das Original. */
export function quoteText(q: Quote, form: QuoteForm, name: string): string {
  if (form === 'orig') return q.orig;
  if (form === 'name') return name.trim() ? fillName(q.name, name) : q.orig;
  return fillName(q.de, name);
}

/** Text zu einem Schlüssel aus der Zufallsauswahl – oder null, wenn er jetzt nicht passt. */
function poolText(key: string, w: Welcome, hour: number, name: string): string | null {
  const [kind, id] = [key.slice(0, 2), key.slice(2)];
  if (kind === 'r:') {
    const g = greetById(id);
    return g && inHours(g.hours, hour) ? fillName(g.text, name) : null;
  }
  const q = quoteById(id);
  return q && inHours(q.hours, hour) ? quoteText(q, w.form, name) : null;
}

/** Tageszahl für „jeden Tag ein anderer“ (lokales Datum). */
export const dayNumber = (d: Date): number => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);

/**
 * Begrüßungstext für Zeitpunkt und Profil. `seed` (0 ≤ seed < 1) wählt bei Zufall „bei jedem Öffnen“;
 * bei „jeden Tag“ entscheidet das Datum. Passt nichts (Zeitfenster), kommt der Standard.
 */
export function welcomeText(w: Welcome | undefined, now: Date, name = '', seed = 0): string {
  const hour = now.getHours();
  const std = standardGreeting(hour, name);
  if (!w) return std;
  switch (w.mode) {
    case 'regional': {
      const g = greetById(w.greet);
      return g && inHours(g.hours, hour) ? fillName(g.text, name) : std;
    }
    case 'quote': {
      const q = quoteById(w.quote);
      return q && inHours(q.hours, hour) ? quoteText(q, w.form, name) : std;
    }
    case 'custom': {
      const t = fillName(w.custom.trim(), name);
      return t || std;
    }
    case 'random': {
      const fits = w.pool.map((k) => poolText(k, w, hour, name)).filter((t): t is string => !!t);
      if (!fits.length) return std;
      const i = w.every === 'day' ? dayNumber(now) % fits.length : Math.floor(seed * fits.length) % fits.length;
      return fits[i];
    }
    default:
      return std;
  }
}

const MODES: WelcomeMode[] = ['standard', 'regional', 'quote', 'random', 'custom'];
const FORMS: QuoteForm[] = ['orig', 'name', 'de'];

/** Aus gespeicherten Daten; Unbekanntes fällt auf die Voreinstellung. */
export function parseWelcome(data: unknown): Welcome | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const d = data as Record<string, unknown>;
  const D = WELCOME_DEFAULT;
  const keys = new Set(POOL_ALL.map((p) => p.key));
  return {
    mode: MODES.includes(d.mode as WelcomeMode) ? (d.mode as WelcomeMode) : D.mode,
    greet: typeof d.greet === 'string' && greetById(d.greet) ? d.greet : D.greet,
    quote: typeof d.quote === 'string' && quoteById(d.quote) ? d.quote : D.quote,
    form: FORMS.includes(d.form as QuoteForm) ? (d.form as QuoteForm) : D.form,
    pool: Array.isArray(d.pool) ? [...new Set(d.pool.filter((k): k is string => typeof k === 'string' && keys.has(k)))] : D.pool,
    every: d.every === 'open' ? 'open' : 'day',
    custom: typeof d.custom === 'string' ? d.custom.replace(/\s+/g, ' ').slice(0, CUSTOM_MAX) : '',
  };
}

/** Entspricht die Wahl der Voreinstellung (dann muss nichts gespeichert werden)? */
export const isDefaultWelcome = (w: Welcome): boolean => JSON.stringify(w) === JSON.stringify(WELCOME_DEFAULT);
