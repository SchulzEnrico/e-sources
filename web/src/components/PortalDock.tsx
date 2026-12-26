/**
 * A532 (F-292, Enrico 26.12.2026): Offene Portale ohne Slot. Nichts stapelt sich mehr von selbst, was keinen Platz hat, liegt hier.
 * Schmale Leiste rechts am Desk, am Telefon gibt es keine Portale. Ein Klick holt das Portal nach vorn (`fromDock`).
 */
import { type KeyboardEvent, useRef } from 'react';
import type { PanelMeta } from '../workspace/types';
import { hostOf, panelUrl } from '../workspace/workspace';
import { PORTAL_DOCK_TEXT as T, TERMS } from '../workspace/terms';
import { SiteIcon, useDisplay } from './SiteIcon';
import { Icon } from './Icon';
import { focusShown } from './Overflow';

export function PortalDock({ list, onOpen, onClose }: { list: PanelMeta[]; onOpen: (id: string) => void; onClose: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const icons = useDisplay().favicons;
  if (!list.length) return null;
  const go = (i: number) => focusShown(box.current?.querySelectorAll<HTMLElement>('.portdock__go')[(i + list.length) % list.length] ?? null);
  const onKey = (e: KeyboardEvent, i: number, id: string) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const step: Record<string, () => void> = {
      ArrowDown: () => go(i + 1), ArrowRight: () => go(i + 1), ArrowUp: () => go(i - 1), ArrowLeft: () => go(i - 1), Home: () => go(0), End: () => go(-1),
      Delete: () => { onClose(id); window.setTimeout(() => focusShown(box.current?.querySelectorAll<HTMLElement>('.portdock__go')[Math.min(i, list.length - 2)] ?? document.querySelector<HTMLElement>('.area [role="tab"][aria-selected="true"]')), 60); },
    };
    const f = step[e.key]; if (!f) return;
    e.preventDefault(); e.stopPropagation(); f();
  };
  return (
    <aside className="portdock" aria-label={T.label(list.length)}>
      <span className="portdock__head" title={TERMS.portalDock}>{T.head}</span>
      <div className="portdock__list" ref={box}>
        {list.map((p, i) => {
          const url = panelUrl(p);
          return (
            <div key={p.id} className="portdock__item">
              <button type="button" className="portdock__go" title={T.openTitle(p.name, p.tabs.length)} aria-label={T.open(p.name)} aria-keyshortcuts="Delete" onClick={() => onOpen(p.id)} onKeyDown={(e) => onKey(e, i, p.id)}>
                {url && hostOf(url) ? <SiteIcon url={url} size={16} on={icons} /> : <Icon name="portal" size={14} />}
                <span className="portdock__name">{p.name}</span>
              </button>
              {/* Per Tastatur schließt Entf, wie in der Stack-Leiste */}
              <button type="button" className="portdock__close" tabIndex={-1} aria-label={T.close(p.name)} title={T.close(p.name)} onClick={() => onClose(p.id)}>
                <Icon name="close" size={12} />
              </button>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
