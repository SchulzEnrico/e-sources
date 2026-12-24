/**
 * A478 (Enrico 23.12. 07:03 „verschwinden immer die Funktionen, die gerade benutzt werden sollen hinter der Tastatur“):
 * Die Bildschirmtastatur verkleinert die Seite nicht, sie liegt darüber. Solange sie offen ist, trägt <html> `data-kb`
 * und die Maße des sichtbaren Bereichs (`--vv-top`, `--vv-h`, `--kb-h`); Fenster legen sich per CSS genau dort hinein.
 * Sitzt der Haupt-Knopf nicht in einer Fußleiste, bekommt der zum Feld passende `data-kb-go` und bleibt unten stehen.
 */

const MIN_KB = 120; // darunter ist es die Adressleiste, nicht die Tastatur
const FIELD = 'textarea, select, [contenteditable="true"], input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=range], [type=file], [type=color])';

export interface View { top: number; height: number; hidden: number }
/** Sichtbarer Bereich bei offener Tastatur, sonst null. Vergrößern mit zwei Fingern zählt nicht. */
export function keyboardView(full: number, v: { height: number; offsetTop: number; scale: number }, coarse: boolean): View | null {
  if (!coarse || v.scale > 1.05 || full - v.height <= MIN_KB) return null;
  const top = Math.max(0, Math.round(v.offsetTop));
  const height = Math.round(v.height);
  return { top, height, hidden: Math.max(0, Math.round(full) - top - height) };
}

/** Der Haupt-Knopf, der zum Feld gehört: der nächste danach, zuerst im selben Formular. Mit Fußleiste oder außerhalb eines Fensters: keiner. */
export function goFor(field: Element): HTMLElement | null {
  const box = field.closest('dialog');
  if (!box || box.querySelector('.sheet__foot')) return null;
  for (const root of [field.closest('form'), field.closest('section, fieldset, details'), box]) {
    const next = root && [...root.querySelectorAll<HTMLElement>('.go, .btn--go')].find((b) => field.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (next) return next;
  }
  return null;
}

/** A502 (Bild Enrico 24.12. 16:35): Wie weit muss gerollt werden, damit das Feld nicht hinter dem stehenden Knopf liegt? Nie so weit, dass es oben verschwindet. */
export function coveredBy(field: { top: number; bottom: number }, area: { top: number; bottom: number }, goTop: number | null, gap = 22): number {
  const over = field.bottom + gap - Math.min(area.bottom, goTop ?? area.bottom);
  return Math.max(0, Math.min(over, field.top - area.top - gap));
}
function uncover(field: HTMLElement, go: HTMLElement | null): void {
  let box = field.parentElement;
  while (box && !(box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
  if (!box) return;
  const by = coveredBy(field.getBoundingClientRect(), box.getBoundingClientRect(), go ? go.getBoundingClientRect().top : null);
  if (by > 0) box.scrollTop += Math.ceil(by);
}

const NEAR = 140;
/** Ohne Haupt-Knopf: der Knopf dicht unter dem Feld („Nachsehen“, „Einsprechen“) soll mit zu sehen sein. */
function besideOf(field: Element): HTMLElement | undefined {
  const end = field.getBoundingClientRect().bottom;
  return [...(field.closest('dialog')?.querySelectorAll<HTMLElement>('button') ?? [])].find((b) => {
    const r = b.getBoundingClientRect();
    return r.height > 0 && r.top >= end && r.bottom - end <= NEAR && !!(field.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
}

export function watchKeyboard(): () => void {
  const vv = window.visualViewport;
  if (!vv) return () => undefined;
  const root = document.documentElement;
  const coarse = matchMedia('(pointer: coarse)');
  let marked: HTMLElement | null = null;
  let was = '';
  let later: number[] = [];
  const stop = (): void => { later.forEach((t) => window.clearTimeout(t)); later = []; };
  const show = (): void => {
    const f = document.activeElement;
    const field = root.dataset.kb !== undefined && f?.matches(FIELD) ? (f as HTMLElement) : null;
    const go = field && goFor(field);
    if (go !== marked) { marked?.removeAttribute('data-kb-go'); go?.setAttribute('data-kb-go', ''); marked = go; }
    const box = field?.closest('dialog'); // auf der Seite holt der Browser das Feld selbst nach oben
    if (!field || !box) return;
    if (!go && !box.querySelector('.sheet__foot')) besideOf(field)?.scrollIntoView({ block: 'nearest' });
    field.scrollIntoView({ block: 'nearest' });
    uncover(field, go);
    // Safari rollt nach dem Aufgehen der Tastatur noch einmal selbst und schiebt das Feld unter den Knopf: danach nachsehen, außer der Finger rollt schon
    stop(); later = [150, 400, 700].map((ms) => window.setTimeout(() => { if (document.activeElement === field && root.dataset.kb !== undefined) uncover(field, goFor(field)); }, ms));
  };
  const measure = (): void => {
    const v = keyboardView(Math.max(window.innerHeight, root.clientHeight), vv, coarse.matches);
    const now = v ? `${v.top} ${v.height} ${v.hidden}` : '';
    if (now === was) return;
    const resized = now.split(' ')[1] !== was.split(' ')[1];
    was = now;
    if (v) {
      root.style.setProperty('--vv-top', `${v.top}px`);
      root.style.setProperty('--vv-h', `${v.height}px`);
      root.style.setProperty('--kb-h', `${v.hidden}px`);
      root.dataset.kb = '';
    } else delete root.dataset.kb;
    if (resized) show(); // beim Rollen nicht, sonst zöge die Seite gegen den Finger
  };
  const onFocus = (): void => { if (root.dataset.kb !== undefined) requestAnimationFrame(show); };
  measure();
  vv.addEventListener('resize', measure);
  vv.addEventListener('scroll', measure);
  document.addEventListener('focusin', onFocus);
  document.addEventListener('touchmove', stop, { passive: true });
  return () => {
    vv.removeEventListener('resize', measure);
    vv.removeEventListener('scroll', measure);
    document.removeEventListener('focusin', onFocus);
    document.removeEventListener('touchmove', stop); stop();
    marked?.removeAttribute('data-kb-go');
    delete root.dataset.kb;
  };
}
