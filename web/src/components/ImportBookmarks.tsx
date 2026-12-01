/**
 * F-36: Dialog „Lesezeichen importieren“. Zeigt, was die gewählte Browser-Datei bringt, und lässt
 * wählen, wie fein die Ordner zu Kategorien werden – damit niemand Hunderte Sources von Hand
 * einsortieren muss. Native <dialog> wie die Hilfe (NF-03): Fokus im Dialog, Esc bricht ab.
 */
import { Icon } from './Icon';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { type BrowserBookmark, type ImportHow, type ImportPlan, importLabel, planImport } from '../workspace/browserBookmarks';
import { IMPORT_BM_TEXT as T, TERMS } from '../workspace/terms';
import type { Workspace } from '../workspace/types';
import { backdropClose } from '../workspace/backdrop';

interface Props {
  ws: Workspace;
  fileName: string;
  list: BrowserBookmark[];
  onImport: (plan: ImportPlan) => void;
  onClose: () => void;
  /** F-181: Tour „Import“ starten */
  onTour: () => void;
  /** Tour liegt im Dialog, damit sie über ihm (oberste Ebene) erscheint – wie bei „Design anpassen“. */
  children?: ReactNode;
}

const HOW: { key: ImportHow; label: string; hint: string }[] = (['full', 'top', 'one'] as const).map((key) => ({ key, ...T.how[key] }));

export function ImportBookmarks({ ws, fileName, list, onImport, onClose, onTour, children }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  const label = useMemo(() => importLabel(), []);
  const plans = useMemo(
    () => ({ full: planImport(ws, list, 'full', label), top: planImport(ws, list, 'top', label), one: planImport(ws, list, 'one', label) }),
    [ws, list, label],
  );
  const folders = plans.full.newCategories.length > 0 || plans.full.fresh.some((b) => b.category);
  const deep = plans.full.newCategories.length !== plans.top.newCategories.length;
  const [how, setHow] = useState<ImportHow>('full');
  const plan = plans[how];
  const loose = plan.fresh.filter((b) => !b.category).length;

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    d.querySelector<HTMLElement>('input:checked, .import__go')?.focus();
    return () => (back?.isConnected ? back : document.querySelector<HTMLElement>('button.tb-gear'))?.focus?.();
  }, []);

  const options = HOW.filter((o) => (o.key === 'top' ? deep : true));

  return (
    <dialog
      ref={dlg}
      className="help import"
      aria-labelledby="import-title"
      aria-describedby="import-sum"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      {...backdropClose(onClose)}
    >
      <header className="help__head">
        <h2 id="import-title">{T.head}</h2>
        <button type="button" className="design__tour" onClick={onTour} title={T.tourTitle} aria-label={T.tourLabel}>
          {T.tour}
        </button>
        <button type="button" className="help__x" onClick={onClose} title={T.closeTitle} aria-label={T.closeLabel}>
          <Icon name="close" size={14} />
        </button>
      </header>
      <div className="help__body import__body">
        <p id="import-sum" className="import__sum">
          <strong>{fileName}</strong>: {T.bookmarks(list.length)}.{' '}
          {T.fresh(plans.full.fresh.length)}
          {T.known(plans.full.known)}
          {T.unusable(plans.full.unusable)}.
        </p>
        {plans.full.fresh.length > 0 && (
          <fieldset className="import__how">
            <legend>{T.legend}</legend>
            {options.map((o) => {
              const p = plans[o.key];
              const cats = p.newCategories.length;
              return (
                <label key={o.key} className="import__opt">
                  <input type="radio" name="import-how" value={o.key} checked={how === o.key} onChange={() => setHow(o.key)} />
                  <span>
                    <span className="import__opt-name">
                      {o.key === 'one' ? T.oneLabel(o.label, label) : o.key === 'full' && !folders ? T.noFolders : o.label}
                    </span>
                    <span className="import__opt-hint">
                      {o.key === 'full' && !folders ? T.noFoldersHint : o.hint ? `${o.hint} ` : ''}
                      {T.cats(cats)}
                    </span>
                  </span>
                </label>
              );
            })}
          </fieldset>
        )}
        {plans.full.fresh.length > 0 && (
          <p className="import__note" aria-live="polite">
            {loose ? T.loose(loose) : T.allSorted}{' '}
            {T.noPortals}
          </p>
        )}
        <p className="import__term">{TERMS.library}.</p>
        <div className="focusrule__foot">
          <button type="button" onClick={onClose}>
            {T.cancel}
          </button>
          <button type="button" className="import__go" disabled={!plan.fresh.length} onClick={() => onImport(plan)}>
            {T.take(plan.fresh.length)}
          </button>
        </div>
      </div>
      {children}
    </dialog>
  );
}
