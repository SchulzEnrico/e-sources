/** A479 (F-80): Platz für eine fremde Seite im Portal. Den Baustein selbst baut `workspace/webPage.ts`. */
import { type CSSProperties, useLayoutEffect, useRef } from 'react';
import { type Page, closePage, openPage } from '../workspace/webPage';

export function WebPage(p: { id: string; url: string; label: string; hidden?: boolean; style?: CSSProperties; onTab?: (url: string) => void }) {
  const slot = useRef<HTMLDivElement>(null);
  const page = useRef<Page | null>(null);
  useLayoutEffect(() => {
    const it = openPage(p.id, p.url);
    page.current = it;
    slot.current?.append(it.box);
    return () => closePage(p.id, it);
  }, [p.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (!page.current) return;
    page.current.onTab = p.onTab;
    page.current.view.setAttribute('aria-label', p.label);
  });
  return <div ref={slot} className="win__webslot" hidden={p.hidden} style={p.style} />;
}
