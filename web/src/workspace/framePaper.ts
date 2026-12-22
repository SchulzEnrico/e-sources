/**
 * A474 (F-200): Fläche hinter der Seite im Portal. Der Rahmen ist weiß, weil fremde Seiten ohne eigenen Hintergrund das
 * brauchen. Seiten mit durchsichtiger Rollbalken-Spur (Portfolio) zeigten dadurch einen weißen Streifen. Eigene Seiten
 * (gleiche Adresse) lassen sich lesen: Der Rahmen nimmt ihre Hintergrundfarbe an. Fremde bleiben weiß.
 */
import { docOf } from './inspectLink';

/** Deckende Farbe oder null – `rgba(…)` steht in berechneten Stilen nur bei Durchsicht (Lehre 388). */
export const solid = (color: string): string | null => (/^rgb\(/.test(color.trim()) ? color.trim() : null);

/** Hintergrund wie im Browser: erst `html`, sonst `body`. */
export function paperOf(doc: Document): string | null {
  const win = doc.defaultView;
  if (!win) return null;
  for (const el of [doc.documentElement, doc.body]) {
    const c = el && solid(win.getComputedStyle(el).backgroundColor);
    if (c) return c;
  }
  return null;
}

const papers = new WeakMap<HTMLIFrameElement, string>();
const watched = new WeakSet<Document>();

/** Gemerkte Farbe setzen – nötig, wenn die Stile des Rahmens neu geschrieben werden (KeptFrame). */
export function keepPaper(frame: HTMLIFrameElement) {
  frame.style.backgroundColor = papers.get(frame) ?? '';
}

/** Zurück auf Weiß: neue Adresse, noch unbekannte Seite. */
export function clearPaper(frame: HTMLIFrameElement) {
  papers.delete(frame);
  keepPaper(frame);
}

/** Nach dem Laden: Farbe der Seite übernehmen und ihr folgen (Hell/Dunkel in der Seite, Wechsel zu einer anderen Seite). */
export function readPaper(frame: HTMLIFrameElement) {
  const doc = docOf(frame);
  const color = doc && paperOf(doc);
  if (color) papers.set(frame, color);
  else papers.delete(frame);
  keepPaper(frame);
  const win = doc?.defaultView;
  if (!doc || !win || watched.has(doc)) return;
  watched.add(doc);
  const again = () => {
    if (docOf(frame) === doc) readPaper(frame);
  };
  let late = 0;
  const follow = () => {
    again();
    window.clearTimeout(late);
    late = window.setTimeout(again, 600); // Farbe mit Übergang: am Ende noch einmal lesen
  };
  const eye = new MutationObserver(follow);
  for (const el of [doc.documentElement, doc.body]) if (el) eye.observe(el, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
  win.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', follow);
  win.addEventListener('pagehide', () => {
    eye.disconnect();
    window.clearTimeout(late);
    clearPaper(frame);
  });
}
