/**
 * A353: Namen von Bedienelementen und die letzten Schritte fürs Feedback – nur Namen aus der App, nie Inhalte:
 * Kacheln, Einträge und Auswahlen nennen nur ihre Art („Kachel (Befinden)“), nicht was darauf steht.
 */
import { type TrailStep, keyStep, pushStep, recentSteps, trailText } from '../../../src/workspace/feedbackTrail';

export const OPEN_EVENT = 'zen:feedback';
export const askFeedback = () => window.dispatchEvent(new Event(OPEN_EVENT));
const CONTROL = 'button, a[href], input, textarea, summary, [role="slider"], [role="spinbutton"], [data-fb]';
const tidy = (s: string) => s.replace(/\s*\(wenn du magst\)|\s*\*$/g, '').trim();
export function nameOf(t: EventTarget | null): { el: HTMLElement; name: string } | null {
  const el = t instanceof Element ? t.closest<HTMLElement>(CONTROL) : null;
  if (!el || el.closest('.fb-own')) return null;
  const own = el.closest<HTMLElement>('[data-fb]')?.dataset.fb;
  const legend = el.closest('fieldset')?.querySelector('legend')?.textContent?.trim();
  const name = own ?? (el.matches('.chip, .pick') || el.closest('.addrow') ? `Auswahl: ${tidy(legend ?? 'Liste')}` : el.matches('input, textarea') ? `Feld: ${tidy((el as HTMLInputElement).labels?.[0]?.childNodes[0]?.textContent?.trim() ?? el.getAttribute('aria-label') ?? '')}` : (el.getAttribute('aria-label') ?? el.textContent ?? '').replace(/\s+/g, ' ').trim());
  return name ? { el, name: name.slice(0, 70) } : null;
}
export function placeNow(): string {
  const d = [...document.querySelectorAll<HTMLDialogElement>('dialog[open][data-place]')].at(-1);
  // Seit A361 sind die Seiten Knöpfe und die Räder ohne Knöpfe darunter; bis A365 stand hier deshalb immer „Startseite“ (A366)
  const at = document.querySelector<HTMLElement>('.mains__all [aria-current="page"]'); const page = at?.textContent;
  const area = at?.dataset.page === 'tag' ? document.querySelector('section[aria-label="Eintragen"] > .dial [role="slider"]')?.getAttribute('aria-valuetext')?.split(',')[0] : undefined;
  return d ? `Fenster „${d.dataset.place}“` : page ? `Seite „${page}“${area ? ` · ${area}` : ''}` : 'Startseite';
}
/** Dasselbe für die Hilfe: Name des obersten Fensters oder Kennung der Seite (`PLACES` in guide.ts) */
export function spotNow(): string {
  const d = [...document.querySelectorAll<HTMLDialogElement>('dialog[open][data-place]')].at(-1);
  return d?.dataset.place ?? `p:${document.querySelector<HTMLElement>('.mains__all [aria-current="page"]')?.dataset.page ?? 'start'}`;
}
let trail: TrailStep[] = [];
let started = false;
export function startTrail() {
  if (started) return;
  started = true;
  const add = (s: TrailStep) => { trail = pushStep(trail, s); };
  window.addEventListener('click', (e) => { const p = nameOf(e.target); if (p) add({ k: 'click', name: p.name, where: placeNow(), at: Date.now() }); }, true);
  window.addEventListener('keydown', (e) => { if (e.target instanceof Element && e.target.closest('.fb-own')) return; const k = keyStep(e.key, { alt: e.altKey, ctrl: e.ctrlKey, meta: e.metaKey, shift: e.shiftKey }); if (k) add({ k: 'key', name: k, at: Date.now() }); }, true);
}
export const trailNow = (): string => trailText(recentSteps(trail, Date.now()), { click: (n, w) => `Klick auf „${n}“${w ? ` (${w.replace(/[„“]/g, '')})` : ''}`, key: (n) => `Taste ${n}`, times: (n) => `(${n} ×)` });

/** Bildschirmfoto verkleinern – klein genug zum Mitgeben, groß genug zum Lesen */
export async function shrink(file: Blob): Promise<string | null> {
  try {
    const b = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, 1400 / Math.max(b.width, b.height));
    const c = document.createElement('canvas');
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    const x = c.getContext('2d')!;
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); b.close();
    return c.toDataURL('image/jpeg', 0.72);
  } catch { return null; }
}
