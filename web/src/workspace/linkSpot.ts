import { setDragUrl } from '../components/SourceChips';

/**
 * A485 (F-286): Tabs zieht E-Sources seither selbst statt der Browser. Was vorher das Ziehen des Browsers erledigte, bleibt:
 * ein Tab auf den Quellen einer Notiz (V93) wird dort eine Quelle, in einem Textfeld seine Adresse.
 */
export function linkSpot(url: string, title: string) {
  let on: Element | null = null;
  const send = (el: Element, type: string, to: Element | null = null): boolean => {
    const dataTransfer = new DataTransfer();
    dataTransfer.setData('text/plain', url);
    setDragUrl(dataTransfer, url, title);
    return !el.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer, relatedTarget: to }));
  };
  const leave = () => {
    if (on?.isConnected) send(on, 'dragleave');
    on = null;
  };
  const field = (el: Element | null): HTMLElement | null => el?.closest<HTMLElement>('textarea, input:not([type]), input[type="text"], input[type="url"], [contenteditable="true"], [contenteditable=""]') ?? null;
  return {
    /** Über einem Ziel für Links? Hebt es hervor. */
    over: (x: number, y: number): boolean => {
      const el = document.elementFromPoint(x, y);
      const box = el?.closest('.srcs') ?? null;
      if (on && on !== box) leave();
      if (box) {
        on = box;
        return send(box, 'dragover');
      }
      return !!field(el);
    },
    drop: (x: number, y: number): void => {
      const el = document.elementFromPoint(x, y);
      const box = el?.closest('.srcs');
      if (box) return void (send(box, 'drop'), (on = null));
      const f = field(el);
      if (!f) return;
      f.focus({ preventScroll: true });
      const r = f.isContentEditable ? document.caretRangeFromPoint?.(x, y) : null;
      if (r) {
        const s = getSelection();
        s?.removeAllRanges();
        s?.addRange(r);
      }
      document.execCommand('insertText', false, url);
    },
    leave,
  };
}
