/**
 * A503 (F-35, Enrico 24.12. 18:20 mit zwei Bildern: „Wenn eine Kategorie zu viele Lesezeichen hat, darf es nicht sein, dass dann andere
 * Kategorien nicht mehr angezeigt werden und aus dem Bild/Übersicht fallen.“): Lange Kategorien zeigen die ersten acht, ein Knopf den Rest.
 * Beim Suchen und Filtern steht immer alles da – ein Treffer darf nie zugeklappt sein.
 */
import { useState } from 'react';
import { FOLD_TEXT as T } from '../workspace/terms';
import { Icon } from './Icon';

export const FOLD = 8;
/** Für ein oder zwei weitere lohnt kein Knopf */
export const isLong = (n: number): boolean => n > FOLD + 2;

export function useFold(all: boolean) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  return {
    isOpen: (key: string) => all || open.has(key),
    cut: <X,>(key: string, items: X[]): X[] => (all || open.has(key) || !isLong(items.length) ? items : items.slice(0, FOLD)),
    flip: (key: string) => setOpen((s) => { const n = new Set(s); if (!n.delete(key)) n.add(key); return n; }),
    all,
  };
}
export type Fold = ReturnType<typeof useFold>;

/** Knopf unter der Kategorie. `picked` = gewählte, die gerade zugeklappt sind: Eine Auswahl darf man nicht übersehen */
export function FoldButton(p: { fold: Fold; id: string; name: string; ids: string[]; picked?: ReadonlySet<string> }) {
  if (p.fold.all || !isLong(p.ids.length)) return null;
  const open = p.fold.isOpen(p.id); const hidden = open ? 0 : p.ids.slice(FOLD).filter((i) => p.picked?.has(i)).length;
  return (
    <button type="button" className="fold" data-fold={p.id} aria-expanded={open} aria-label={open ? T.lessOf(p.name) : T.moreOf(p.name, p.ids.length)} onClick={(e) => {
      const box = e.currentTarget.closest('section')?.parentElement; p.fold.flip(p.id);
      // Im Cockpit rückt die aufgeklappte Kategorie ans Ende: Fokus und Blick gehen mit
      window.setTimeout(() => { const b = [...(box?.querySelectorAll<HTMLElement>('.fold') ?? [])].find((x) => x.dataset.fold === p.id); b?.focus({ preventScroll: true }); b?.closest('section')?.firstElementChild?.scrollIntoView({ block: 'nearest' }); }, 0);
    }}>
      <Icon name={open ? 'chevronUp' : 'chevronDown'} size={12} className="icon icon--inline" /> {open ? T.less : T.more(p.ids.length)}{hidden ? ` · ${T.picked(hidden)}` : ''}
    </button>
  );
}
