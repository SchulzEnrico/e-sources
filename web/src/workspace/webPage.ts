/**
 * A479 (F-80, Schritt 3): fremde Seiten in der Desktop-App – je Tab ein eigener kleiner Browser (`<webview>`).
 * Der Baustein steht nur hier (Entscheidung 2): Electron rät derzeit von ihm ab, ein Tausch gegen `WebContentsView`
 * beträfe allein diese Datei. Im Browser ist nichts davon aktiv, dort bleibt es beim iframe.
 *
 * Eigene Seiten (gleiche Adresse wie E-Sources) und eingebettete Player bleiben auch in der App im iframe: Untersuchen
 * und Rollbalken-Farbe lesen sie direkt, Player verlangen eine einbettende Seite.
 */
import { desktopOutdated, desktopVersion } from './desktop';
import { WEB_PAGE_TEXT as T } from './terms';
import { isEmbedPlayer } from './workspace';

/** Speicher aller fremden Seiten; Anmeldungen bleiben nach dem Beenden erhalten (Entscheidung 10). Wie in desktop/e-sources/main.js. */
export const PAGES_STORE = 'persist:portale';

type View = HTMLElement & {
  getWebContentsId(): number;
  canGoBack(): boolean;
  canGoForward(): boolean;
  goBack(): void;
  goForward(): void;
  reload(): void;
  loadURL(url: string): Promise<void>;
  openDevTools(): void;
  capturePage(): Promise<{ isEmpty(): boolean; toDataURL(): string }>;
};
/** A489: welches Fenster von Apple zum Feld passt – „Passwörter“ (F-288), „Kontakt“ oder „Kreditkarte“ (F-289) */
/** A502 (F-288): Ergebnis der Sicherungsdatei – nie ein Passwort, nie der Pfad */
export type FileError = 'kurz' | 'touchid' | 'leer' | 'abbruch' | 'schreiben' | 'datei' | 'kennwort' | 'nichts';
export interface FileResult { fehler?: FileError; name?: string; zahl?: number; neu?: number; ersetzt?: number; gleich?: number; saetze?: number }
export const FILE_WORD_MIN = 12;
export type FillKind = 'passwort' | 'kontakt' | 'karte';
/** A491 (F-288, Option A): eigener Passwortspeicher – die Oberfläche erfährt nur Seite, Benutzername und Datum */
export type SaveAsk = { art: 'neu' | 'anders' | 'gesperrt'; seite: string; name: string };
export type SaveAnswer = 'ja' | 'nein' | 'nie';
export type PasswordList = { eintraege: { id: string; seite: string; name: string; zeit: number }[]; nie: string[] };
/** A494 (F-289, Option A): „Meine Angaben“ für Kontaktformulare, aufbewahrt von der Hülle */
export type DetailKey = 'anrede' | 'vorname' | 'nachname' | 'firma' | 'strasse' | 'hausnummer' | 'plz' | 'ort' | 'land' | 'telefon' | 'email' | 'geburtstag';
export type DetailSet = { id: string; titel: string } & Record<DetailKey, string>;
export type DetailList = { saetze: DetailSet[]; nicht: string[] };
export const EMPTY_DETAILS: DetailSet = { id: '', titel: '', anrede: '', vorname: '', nachname: '', firma: '', strasse: '', hausnummer: '', plz: '', ort: '', land: '', telefon: '', email: '', geburtstag: '' };
interface Shell {
  beiNeuemTab?: (f: (d: { von: number; url: string }) => void) => void;
  beiEinbetten?: (f: (d: { von: number; verboten: boolean }) => void) => void;
  abmelden?: () => Promise<boolean>;
  beiAnmeldung?: (f: (d: { von: number; art: FillKind | '' }) => void) => void;
  einsetzen?: (id: number, art: FillKind) => Promise<boolean>;
  passwoerterOeffnen?: () => Promise<boolean>;
  beiSpeicherfrage?: (f: (d: SaveAsk & { von: number }) => void) => void;
  speicherAntwort?: (id: number, was: SaveAnswer) => Promise<boolean>;
  passwortListe?: () => Promise<PasswordList | null>;
  passwortLoeschen?: (id: string) => Promise<boolean>;
  passwortLeeren?: () => Promise<boolean>;
  passwortFragen?: (seite: string) => Promise<boolean>;
  passwortKopieren?: (id: string) => Promise<boolean>;
  passwortDateiSichern?: (kennwort: string, angaben: boolean) => Promise<FileResult>;
  passwortDateiWaehlen?: () => Promise<FileResult>;
  passwortDateiLaden?: (kennwort: string) => Promise<FileResult>;
  beiAngaben?: (f: () => void) => void;
  angabenListe?: () => Promise<DetailList | null>;
  angabenSichern?: (satz: DetailSet) => Promise<boolean>;
  angabenLoeschen?: (id: string) => Promise<boolean>;
  angabenAnbieten?: (seite: string) => Promise<boolean>;
  angabenLeeren?: () => Promise<boolean>;
}
const shell = (): Shell | undefined => (typeof window === 'undefined' ? undefined : (window as { esApp?: Shell }).esApp);

/** Kann diese Umgebung fremde Seiten als eigenen Browser zeigen? Nur die Desktop-App ab Fassung 1.1.0, nicht eingebettet. */
export const showsPages = (): boolean => typeof shell()?.beiNeuemTab === 'function' && window.self === window.top;

/** Gehört diese Adresse in den eigenen kleinen Browser? */
export function isPage(url: string | undefined, here = typeof window === 'undefined' ? '' : window.location.origin): boolean {
  if (!url || !showsPages()) return false;
  try {
    const u = new URL(url);
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.origin !== here && !isEmbedPlayer(url);
  } catch {
    return false;
  }
}

/** Fokus in einer eingebetteten Seite? iframe im Browser, `<webview>` in der App. */
export const isSeat = (el: Element | null | undefined): boolean => el?.tagName === 'IFRAME' || el?.tagName === 'WEBVIEW';

export interface PageState {
  /** Adresse, die gerade wirklich zu sehen ist – sie ändert sich mit jedem Klick in der Seite */
  url: string;
  title: string;
  back: boolean;
  fwd: boolean;
  fault: null | 'load' | 'gone' | 'closed';
  /** A489: Die Seite zeigt ein Anmeldefeld (F-288), ein Kontaktformular oder Kartenfelder (F-289) */
  fill?: FillKind | '';
  /** A491: Frage „Anmeldung speichern?“ steht aus */
  save?: SaveAsk;
}
export interface Page {
  /** Hülle für das Portal: Seite und, wenn nötig, die Meldung darüber */
  box: HTMLDivElement;
  view: View;
  state: PageState;
  onTab?: (url: string) => void;
}

const pages = new Map<string, Page>();
/**
 * Zuletzt gezeigte Adresse je Tab, nur im Arbeitsspeicher: Nach Pause oder Desk-Wechsel geht es dort weiter. Sie kommt
 * nicht in die Arbeitsfläche, weil Adressen beim Anmelden Schlüssel enthalten können und sonst mit abgeglichen würden.
 */
const last = new Map<string, string>();
const listeners = new Set<() => void>();
let version = 0;
const changed = () => {
  version++;
  listeners.forEach((l) => l());
};
export const subscribe = (l: () => void): (() => void) => (listeners.add(l), () => void listeners.delete(l));
export const getVersion = (): number => version;

export const pageState = (key: string): PageState | undefined => pages.get(key)?.state;
export const pageOf = (key: string): Page | undefined => pages.get(key);

/** A481: letzte Antwort je eingebettetem Browser – verbietet die Seite das Einbetten? */
const barred = new Map<number, boolean>();
let onBarred: ((url: string) => void) | null = null;
/** Meldet Adressen, die sich online nicht einbetten lassen (F-43). Gibt das Abmelden zurück. */
export function whenBarred(f: (url: string) => void): () => void {
  onBarred = f;
  return () => {
    if (onBarred === f) onBarred = null;
  };
}

let onDetails: (() => void) | null = null;
let detailsHeard = false;
/** A494: „Meine Angaben eintragen …“ im Menü am Feld. Gibt das Abmelden zurück. */
export function whenDetails(f: () => void): () => void {
  onDetails = f;
  if (!detailsHeard) shell()?.beiAngaben?.(() => onDetails?.());
  detailsHeard = true;
  return () => {
    if (onDetails === f) onDetails = null;
  };
}

const idOf = (p: Page): number => {
  try {
    return p.view.getWebContentsId();
  } catch {
    return 0; // noch nicht bereit
  }
};
let wired = false;
/** Entscheidung 11: Links mit neuem Fenster meldet die App; sie werden ein Tab im selben Portal. */
function wire() {
  if (wired) return;
  wired = true;
  shell()?.beiNeuemTab?.(({ von, url }) => {
    for (const p of pages.values()) {
      let id = 0;
      try {
        id = p.view.getWebContentsId();
      } catch {
        /* noch nicht bereit */
      }
      if (id === von) return p.onTab?.(url);
    }
  });
  shell()?.beiEinbetten?.(({ von, verboten }) => barred.set(von, verboten));
  shell()?.beiSpeicherfrage?.(({ von, ...ask }) => {
    for (const p of pages.values()) {
      if (idOf(p) !== von) continue;
      p.state = { ...p.state, save: ask };
      changed();
    }
  });
  shell()?.beiAnmeldung?.(({ von, art }) => {
    for (const p of pages.values()) {
      let id = 0;
      try {
        id = p.view.getWebContentsId();
      } catch {
        /* noch nicht bereit */
      }
      if (id !== von || (p.state.fill ?? '') === art) continue;
      p.state = { ...p.state, fill: art };
      changed();
    }
  });
  // Ohne Internet geöffnet: sobald es wieder da ist, laden die Seiten von selbst
  window.addEventListener('online', () => pages.forEach((p, key) => p.state.fault === 'load' && reloadPage(key)));
}

function showFault(key: string, p: Page, fault: PageState['fault']) {
  if (p.state.fault === fault) return;
  p.state = { ...p.state, fault };
  p.box.querySelector('.win__fault')?.remove();
  if (fault) {
    const box = document.createElement('div');
    box.className = 'fallback win__fault';
    box.setAttribute('role', 'alert');
    const line = (cls: string, text: string) => Object.assign(document.createElement('p'), { className: cls, textContent: text });
    const btn = (text: string, run: () => void) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'fallback__open', textContent: text });
      b.addEventListener('click', run);
      return b;
    };
    const row = Object.assign(document.createElement('span'), { className: 'fallback__choice' });
    row.append(btn(T.again, () => reloadPage(key)), btn(T.browser, () => openInBrowser(p.state.url)));
    box.append(line('fallback__title', fault === 'load' ? T.loadHead : fault === 'closed' ? T.closedHead : T.goneHead), line('fallback__text', fault === 'load' ? T.loadText : fault === 'closed' ? T.closedText : T.goneText), row);
    p.box.append(box);
  }
  changed();
}

/** Seite anlegen. `key` nennt Portal, Tab und Adresse; eine neue Adresse ist eine neue Seite. */
export function openPage(key: string, url: string): Page {
  const old = pages.get(key);
  if (old) return old;
  wire();
  const start = last.get(key) ?? url;
  const box = document.createElement('div');
  box.className = 'win__frame win__web';
  const view = document.createElement('webview') as View;
  view.setAttribute('partition', PAGES_STORE);
  view.setAttribute('allowpopups', ''); // ohne das kommen Links mit neuem Fenster gar nicht erst an
  view.setAttribute('src', start);
  const p: Page = { box, view, state: { url: start, title: '', back: false, fwd: false, fault: null } };
  const set = (next: Partial<PageState>) => {
    p.state = { ...p.state, ...next, back: view.canGoBack(), fwd: view.canGoForward() };
    changed();
  };
  // Nur die erste Antwort zählt: Sie gehört zur Adresse des Tabs, alles Weitere ist Klicken in der Seite.
  let first = start === url;
  const went = (e: Event) => {
    const d = e as Event & { url: string; isMainFrame?: boolean };
    if (e.type === 'did-navigate-in-page' && !d.isMainFrame) return;
    if (first && e.type === 'did-navigate') {
      first = false;
      if (barred.get(view.getWebContentsId())) onBarred?.(url);
    }
    last.set(key, d.url);
    set({ url: d.url });
  };
  view.addEventListener('did-navigate', went);
  view.addEventListener('did-navigate-in-page', went);
  view.addEventListener('page-title-updated', (e) => set({ title: (e as Event & { title: string }).title }));
  view.addEventListener('did-start-navigation', (e) => {
    const d = e as Event & { isMainFrame: boolean; isInPlace: boolean };
    if (d.isMainFrame && !d.isInPlace) showFault(key, p, null);
  });
  view.addEventListener('did-fail-load', (e) => {
    const d = e as Event & { isMainFrame: boolean; errorCode: number; validatedURL: string };
    if (!d.isMainFrame || d.errorCode === -3) return; // -3: von einer neuen Seite abgelöst
    p.state = { ...p.state, url: d.validatedURL || p.state.url };
    showFault(key, p, 'load');
  });
  view.addEventListener('render-process-gone', () => showFault(key, p, 'gone'));
  // A493: Die Seite hat sich selbst geschlossen. Electron 45 lässt sie halb weiterlaufen und stürzt beim nächsten Fenster ab –
  // darum sofort ganz wegnehmen. „Erneut laden“ setzt sie wieder ein.
  view.addEventListener('close', () => {
    view.remove();
    p.state = { ...p.state, back: false, fwd: false, fill: '', save: undefined };
    showFault(key, p, 'closed');
  });
  box.append(view);
  pages.set(key, p);
  return p;
}

/** Seite wegnehmen (Tab zu, Pause, anderer Desk). Die Anmeldung bleibt, die letzte Adresse bis `forgetPages`. */
export function closePage(key: string, p: Page) {
  p.box.remove();
  if (pages.get(key) !== p) return;
  pages.delete(key);
  changed();
}
/** A485: Tab zieht in ein anderes Portal desselben Fensters – dort geht es an der zuletzt gezeigten Adresse weiter. */
export function carryPages(from: string, to: string, tab: string) {
  for (const [k, v] of [...last]) if (k.startsWith(`${from}/${tab}#`)) last.set(`${to}/${k.slice(from.length + 1).replace(/#\d+$/, '#0')}`, v);
}
/** Diese Tabs bzw. Adressen gibt es nicht mehr. */
export function forgetPages(keys: string[]) {
  keys.forEach((k) => last.delete(k));
}

export function backPage(key: string) {
  const p = pages.get(key);
  if (p?.state.back) p.view.goBack();
}
export function forwardPage(key: string) {
  const p = pages.get(key);
  if (p?.state.fwd) p.view.goForward();
}
/** Adresse in dieser Seite öffnen, auch wenn sie im Tab schon so heißt (Startseite, Enter im Adressfeld). */
export function loadPage(key: string, url: string) {
  // Ein abgelehntes Laden meldet „did-fail-load“, das Versprechen selbst darf still scheitern
  pages.get(key)?.view.loadURL(url).catch(() => undefined);
}
export function reloadPage(key: string): boolean {
  const p = pages.get(key);
  if (!p) return false;
  if (p.state.fault === 'closed') {
    p.view.setAttribute('src', p.state.url);
    showFault(key, p, null);
    p.box.prepend(p.view); // neu eingehängt lädt sie von vorn
  } else if (p.state.fault === 'load') loadPage(key, p.state.url);
  else p.view.reload();
  return true;
}
export const inspectPage = (key: string) => pages.get(key)?.view.openDevTools();

/** A510 (F-16): sichtbarer Ausschnitt der Seite als PNG, ohne Leiste und ohne offene Menüs. Nur für Seiten im eigenen Browser, ohne neue Hülle. */
export async function takePicture(key: string): Promise<Blob | null> {
  try {
    const img = await pages.get(key)?.view.capturePage();
    if (!img || img.isEmpty()) return null;
    const raw = atob(img.toDataURL().split(',')[1] ?? '');
    return raw ? new Blob([Uint8Array.from(raw, (c) => c.charCodeAt(0))], { type: 'image/png' }) : null;
  } catch {
    return null;
  }
}
/** Dateiname: Seite und Zeitpunkt, nie der Pfad oder Titel – darin kann Persönliches stehen */
export function pictureName(url: string, now = new Date()): string {
  let host = '';
  try {
    host = new URL(url).hostname.replace(/^www\./, '').replace(/[^\p{L}\p{N}.-]/gu, '');
  } catch {
    /* ohne Adresse nur der Zeitpunkt */
  }
  const z = (n: number) => String(n).padStart(2, '0');
  return `${host || 'Portal'} ${now.getFullYear()}-${z(now.getMonth() + 1)}-${z(now.getDate())} ${z(now.getHours())}-${z(now.getMinutes())}-${z(now.getSeconds())}.png`;
}

/** A489 (F-288, F-289): Kann diese App Apples „Passwörter“, „Kontakt“ und „Kreditkarte“ öffnen? Ab Fassung 1.4.0. */
export const fillsFields = (): boolean => showsPages() && typeof shell()?.einsetzen === 'function';
/** A510: Passwörter, Karten und das Programm „Passwörter“ gibt es nur am Mac. Unter Windows bleibt „Kontakt“. */
export const hasApple = (): boolean => fillsFields() && typeof shell()?.passwoerterOeffnen === 'function';
/** Am passenden Feld dieser Seite einsetzen: Kontakt ab Fassung 1.6.0 aus „Meine Angaben“, sonst mit Apples Fenster. false = kein solches Feld. */
export async function fillField(key: string, kind: FillKind): Promise<boolean> {
  const view = pages.get(key)?.view;
  if (!view) return false;
  view.focus();
  try {
    return (await shell()?.einsetzen?.(view.getWebContentsId(), kind)) ?? false;
  } catch {
    return false;
  }
}
/** A491: Kann diese App Passwörter selbst speichern? Ab Fassung 1.5.0. */
export const keepsPasswords = (): boolean => showsPages() && typeof shell()?.passwortListe === 'function';
export async function answerSave(key: string, was: SaveAnswer): Promise<boolean> {
  const p = pages.get(key);
  if (!p) return false;
  const ok = (await shell()?.speicherAntwort?.(idOf(p), was).catch(() => false)) ?? false;
  p.state = { ...p.state, save: undefined };
  changed();
  return ok;
}
export const listPasswords = async (): Promise<PasswordList | null> => (await shell()?.passwortListe?.().catch(() => null)) ?? null;
export const deletePassword = async (id: string): Promise<boolean> => (await shell()?.passwortLoeschen?.(id).catch(() => false)) ?? false;
export const clearPasswords = async (): Promise<boolean> => (await shell()?.passwortLeeren?.().catch(() => false)) ?? false;
export const askAgain = async (seite: string): Promise<boolean> => (await shell()?.passwortFragen?.(seite).catch(() => false)) ?? false;
/** Sicherungsdatei der Passwörter, ab Fassung 1.6.4 */
export const hasPasswordFile = (): boolean => typeof shell()?.passwortDateiSichern === 'function';
const NOTHING: FileResult = { fehler: 'nichts' };
export const savePasswordFile = async (word: string, details: boolean): Promise<FileResult> => (await shell()?.passwortDateiSichern?.(word, details).catch(() => NOTHING)) ?? NOTHING;
export const pickPasswordFile = async (): Promise<FileResult> => (await shell()?.passwortDateiWaehlen?.().catch(() => NOTHING)) ?? NOTHING;
export const loadPasswordFile = async (word: string): Promise<FileResult> => (await shell()?.passwortDateiLaden?.(word).catch(() => NOTHING)) ?? NOTHING;
export const copyPassword = async (id: string): Promise<boolean> => (await shell()?.passwortKopieren?.(id).catch(() => false)) ?? false;
/** A494: Kann diese App „Meine Angaben“ einsetzen? Ab Fassung 1.6.0. */
export const keepsDetails = (): boolean => showsPages() && typeof shell()?.angabenListe === 'function';
export const listDetails = async (): Promise<DetailList | null> => {
  const l = (await shell()?.angabenListe?.().catch(() => null)) ?? null;
  return l && { ...l, saetze: l.saetze.map((s) => ({ ...EMPTY_DETAILS, ...s })) }; // ältere Sätze kennen den Geburtstag nicht
};
/** A509: Geburtstag ab Fassung 1.6.5, eine ältere Hülle würde ihn stillschweigend weglassen */
export const keepsBirthday = (): boolean => keepsDetails() && !desktopOutdated(desktopVersion(), '1.6.5');
export const saveDetails = async (satz: DetailSet): Promise<boolean> => (await shell()?.angabenSichern?.(satz).catch(() => false)) ?? false;
export const deleteDetails = async (id: string): Promise<boolean> => (await shell()?.angabenLoeschen?.(id).catch(() => false)) ?? false;
export const offerDetails = async (seite: string): Promise<boolean> => (await shell()?.angabenAnbieten?.(seite).catch(() => false)) ?? false;
export const clearDetails = async (): Promise<boolean> => (await shell()?.angabenLeeren?.().catch(() => false)) ?? false;
/** Das Programm „Passwörter“ öffnen, zum Beispiel um eine neue Anmeldung einzutragen (K6) */
export const openPasswords = async (): Promise<boolean> => (await shell()?.passwoerterOeffnen?.().catch(() => false)) ?? false;

/** Entscheidung 2: Knopf „Im Browser öffnen“ – die App gibt fremde Adressen an den Standard-Browser weiter. */
export function openInBrowser(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

/** Entscheidung 10: „Überall abmelden“ – leert den Speicher der fremden Seiten, E-Sources selbst bleibt unberührt. */
export async function signOutPages(): Promise<boolean> {
  const ok = (await shell()?.abmelden?.().catch(() => false)) ?? false;
  if (ok) [...pages.keys()].forEach(reloadPage);
  return ok;
}
