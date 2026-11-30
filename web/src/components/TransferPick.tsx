/**
 * F-240 (V169): Auswahl, was mitgeht – kleines Fenster am Zeichen „Auf anderes Gerät …“ (bzw. am Zahnrad bei
 * „Als Datei speichern …“). Oben das Umschalt-Rad „Variante“, darunter Häkchen je Teil, bei Projekten einzeln.
 * Native <dialog> (NF-03): Fokus aufs Rad, Esc schließt, Hinweis zur Wirkung als role=status.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './Icon';
import { ModeWheel } from './ModeWheel';
import { TRANSFER_PICK_TEXT as T } from '../workspace/terms';
import { PARTS, type PartId, type Selection, VARIANTS, type VariantId, isAll, selectionCounts, variantOf } from '../workspace/transferParts';
import type { Workspace } from '../workspace/types';
import { backdropClose } from '../workspace/backdrop';

export function TransferPick({ ws, kind, anchor, onClose, onGo }: { ws: Workspace; kind: 'send' | 'save'; anchor?: Element | null; onClose: () => void; onGo: (sel: Selection) => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [parts, setParts] = useState<PartId[]>([...PARTS]);
  const [wheel, setWheel] = useState<VariantId>('all');
  const top = useMemo(() => (ws.projects ?? []).filter((p) => !p.parent), [ws.projects]);
  /** gewählte Projekte; null = alle */
  const [pj, setPj] = useState<string[] | null>(null);

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    d.querySelector<HTMLElement>('[role=slider], input')?.focus();
    return () => {
      if (back?.isConnected) back.focus?.();
    };
  }, []);
  // Meldung am Ort: Fenster unter dem Zeichen (rechtsbündig), ganz im Fenster
  useLayoutEffect(() => {
    const d = dlg.current;
    const r = anchor?.getBoundingClientRect();
    if (!d || !r) return;
    const w = d.offsetWidth;
    const h = d.offsetHeight;
    const left = Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8));
    const topPx = r.bottom + 8 + h <= window.innerHeight - 8 ? r.bottom + 8 : Math.max(8, window.innerHeight - h - 8);
    Object.assign(d.style, { margin: '0', left: `${left}px`, top: `${topPx}px`, position: 'fixed' });
  });

  const sel: Selection = { parts, ...(parts.includes('projects') && pj ? { projectIds: pj } : {}) };
  const counts = selectionCounts(ws, sel);
  const all = isAll(sel);
  const setVariant = (id: string) => {
    const v = VARIANTS.find((x) => x.id === id);
    setWheel(id as VariantId);
    if (v && v.id !== 'custom') {
      setParts([...v.parts]);
      setPj(null);
    }
  };
  const toggle = (p: PartId) => {
    const next = parts.includes(p) ? parts.filter((x) => x !== p) : PARTS.filter((x) => x === p || parts.includes(x));
    setParts(next);
    setWheel(pj ? 'custom' : variantOf(next));
  };
  const togglePj = (id: string) => {
    const cur = pj ?? top.map((p) => p.id);
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    const full = top.every((p) => next.includes(p.id));
    setPj(full ? null : next);
    setWheel(full ? variantOf(parts) : parts.join() === 'projects' ? 'projects' : 'custom');
  };
  const empty = !parts.length || (parts.length === 1 && parts[0] === 'projects' && pj !== null && !pj.length);
  // V170: Teil gewählt, aber hier noch nichts davon (z. B. „Projekte“ ohne Projekt) – nichts zum Mitnehmen
  const bare = !empty && !all && !parts.includes('settings') && !counts.desks && !counts.bookmarks && !counts.notes && !counts.projects && !counts.persons;
  const title = kind === 'send' ? T.titleSend : T.titleSave;

  return (
    <dialog
      ref={dlg}
      className="help todevice"
      aria-labelledby="todevice-title"
      aria-describedby="todevice-intro"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      {...backdropClose(onClose)}
    >
      <header className="help__head">
        <h2 id="todevice-title">{title}</h2>
        <button type="button" className="help__x" onClick={onClose} title="Schließen (Esc)" aria-label={T.close}>
          <Icon name="close" size={14} />
        </button>
      </header>
      <div className="help__body todevice__body">
        <p id="todevice-intro">{T.intro}</p>
        <div className="todevice__wheel">
          <span className="todevice__q">{T.wheel}</span>
          <ModeWheel label={T.wheel} value={wheel} onChange={setVariant} options={VARIANTS.map((v) => ({ id: v.id, name: T.variants[v.id].name, hint: T.variants[v.id].hint }))} />
        </div>
        <p className="todevice__hint">{T.variants[wheel].hint}</p>
        <fieldset className="todevice__parts">
          <legend>{T.partsLegend}</legend>
          {PARTS.map((p) => (
            <label key={p} className="todevice__part">
              <input type="checkbox" checked={parts.includes(p)} onChange={() => toggle(p)} />
              <span className="todevice__name">{T.parts[p].name}</span>
              <span className="todevice__sub">{T.parts[p].hint}</span>
            </label>
          ))}
          {parts.includes('projects') && top.length > 1 && (
            <details className="todevice__pj" open={pj !== null}>
              <summary>{pj ? `${T.pickProjects} (${pj.length}/${top.length})` : `${T.pickProjects} – ${T.allProjects}`}</summary>
              {top.map((p) => (
                <label key={p.id} className="todevice__part todevice__part--pj">
                  <input type="checkbox" checked={!pj || pj.includes(p.id)} onChange={() => togglePj(p.id)} />
                  <span className="todevice__name">{p.name}</span>
                </label>
              ))}
            </details>
          )}
        </fieldset>
        <p className="todevice__takes">{T.takes(counts, parts.includes('settings'))}</p>
        <p role="status" aria-live="polite" className={empty || bare ? 'todevice__effect todevice__effect--none' : 'todevice__effect'}>
          {empty ? T.none : bare ? T.bare : all ? T.replaceAll : T.adds}
        </p>
        <div className="todevice__btns">
          <button type="button" className="sync__main" disabled={empty || bare} onClick={() => onGo(sel)}>
            <Icon name={kind === 'send' ? 'toDevice' : 'check'} size={14} /> {kind === 'send' ? T.goSend : T.goSave}
          </button>
          <button type="button" onClick={onClose}>
            {T.cancel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
