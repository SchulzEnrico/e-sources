/**
 * A531 (F-291, Enrico 26.12. 08:59): Vorschau in der Library, ohne das Lesezeichen zu öffnen.
 * - klein: verkleinerte echte Seite neben der gerade angewählten Zeile, nur zum Ansehen
 * - groß: die Seite in einem Fenster zum Scrollen und Klicken; „Öffnen“ legt sie von dort in ein Portal
 * Beide laden die Seite wie ein Portal: iframe im Browser, eigener kleiner Browser in der Desktop-App.
 */
import { type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { guestSafe } from '../workspace/guestMode';
import { libOps } from '../workspace/libOps';
import { ownPage, previewKind, rowPicked } from '../workspace/sourcePreview';
import { SOURCE_PREVIEW_TEXT as T } from '../workspace/terms';
import type { Bookmark, Workspace } from '../workspace/types';
import * as WP from '../workspace/webPage';
import { hostOf } from '../workspace/workspace';
import { backdropClose } from '../workspace/backdrop';
import { Icon } from './Icon';
import { SiteIcon } from './SiteIcon';
import { openRow } from './SourceActions';
import { WebPage } from './WebPage';

type Host = { ws: Workspace; onOpen?: (url: string) => void };
let count = 0;

/** Die Seite selbst. `small` = nur ansehen: ohne Fokus, Ton, Klicks und neue Fenster */
function PageView({ ws, b, small }: { ws: Workspace; b: Bookmark; small?: boolean }) {
  const [key] = useState(() => `vorschau:${++count}`);
  const [state, setState] = useState<'wait' | 'slow' | 'there'>('wait');
  const kind = previewKind(ws, b.url, ownPage(b.url));
  useEffect(() => {
    if (kind !== 'page') return;
    const t = window.setTimeout(() => setState((s) => (s === 'wait' ? 'slow' : s)), 8000);
    if (!WP.isPage(b.url)) return () => window.clearTimeout(t);
    const view = WP.pageOf(key)?.view;
    const there = () => {
      setState('there');
      if (small) (view as unknown as { setAudioMuted?: (m: boolean) => void }).setAudioMuted?.(true);
    };
    view?.addEventListener('dom-ready', there);
    return () => (window.clearTimeout(t), view?.removeEventListener('dom-ready', there), WP.forgetPages([key]));
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (kind !== 'page')
    return (
      <div className="srcview__none">
        <SiteIcon url={b.url} on />
        <strong>{hostOf(b.url) || b.title}</strong>
        <span>{kind === 'self' ? T.self : kind === 'blocked' ? T.blocked : T.odd}</span>
      </div>
    );
  return (
    <>
      {WP.isPage(b.url) ? (
        <WebPage id={key} url={b.url} label={T.of(b.title)} onTab={small ? undefined : (url) => WP.loadPage(key, url)} />
      ) : (
        <iframe
          className="win__frame"
          src={guestSafe(b.url)}
          aria-label={T.of(b.title)}
          tabIndex={small ? -1 : undefined}
          referrerPolicy="strict-origin-when-cross-origin"
          allow={small ? undefined : 'fullscreen; picture-in-picture; encrypted-media; clipboard-write'}
          sandbox={small ? 'allow-scripts allow-same-origin' : 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads'}
          onLoad={() => setState('there')}
        />
      )}
      {state !== 'there' && <span className="srcview__wait" role={small ? undefined : 'status'}>{state === 'slow' ? T.slow : T.loading}</span>}
    </>
  );
}

const openOne = (p: Host, b: Bookmark) => openRow({ ws: p.ws, b, picked: new Set(), onOpen: p.onOpen });

/** Großes Fenster mit der echten Seite */
export function SourceView({ b, onClose, ...p }: Host & { b: Bookmark; onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    if (!dlg.current?.open) dlg.current?.showModal();
    first.current?.focus();
    return () => {
      if (back?.isConnected && back !== document.body) back.focus({ preventScroll: true });
    };
  }, []);
  const key = (e: KeyboardEvent) => {
    // Esc schließt nur dieses Fenster, nicht das Cockpit darunter
    if (e.key === 'Escape') (e.preventDefault(), onClose());
    e.stopPropagation();
  };
  return createPortal(
    <dialog ref={dlg} className="help srcview" aria-label={T.of(b.title)} onKeyDown={key} onCancel={(e) => (e.preventDefault(), onClose())} {...backdropClose(onClose)}>
      <header className="help__head srcview__head">
        <button type="button" className="help__x" onClick={onClose} title={T.close} aria-label={T.close}>
          <Icon name="close" size={14} />
        </button>
        <SiteIcon url={b.url} on />
        <h2 title={b.url}>{b.title}<span className="srcview__host">{hostOf(b.url)}</span></h2>
        <span className="srcview__do" role="group" aria-label={T.group}>
          <button ref={first} type="button" title={T.openTitle} onClick={() => (onClose(), openOne(p, b))}>
            <Icon name="open" className="icon icon--inline" /> {T.open}
          </button>
          <button type="button" title={T.outsideTitle} onClick={() => (onClose(), libOps.current?.outside(b))}>
            <Icon name="external" className="icon icon--inline" /> {T.outside}
          </button>
        </span>
      </header>
      <div className="srcview__page"><PageView ws={p.ws} b={b} /></div>
    </dialog>,
    document.body,
  );
}

const WAIT = 350;
/** Kleine Vorschau neben der zuletzt angewählten Zeile. Steht im selben Behälter wie die Liste, daran erkennt sie ihre Zeile. */
export function SourcePeek({ picked, off, ...p }: Host & { picked: ReadonlySet<string>; off?: boolean }) {
  const mark = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const before = useRef(picked);
  const [id, setId] = useState<string | null>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const [big, setBig] = useState<Bookmark | null>(null);
  const b = id && !off ? p.ws.bookmarks.find((x) => x.id === id) : undefined;
  useEffect(() => {
    const next = rowPicked(before.current, picked);
    before.current = picked;
    if (next === undefined) return;
    setId(null);
    setAt(null);
    if (!next || window.innerWidth < 600) return; // auf dem Telefon verdeckte sie die Liste, dort gibt es das große Fenster
    const t = window.setTimeout(() => setId(next), WAIT);
    return () => window.clearTimeout(t);
  }, [picked]);
  useLayoutEffect(() => {
    if (!b) return;
    const place = () => {
      const r = mark.current?.parentElement?.querySelector(`[data-src="${CSS.escape(b.id)}"]`)?.getBoundingClientRect();
      const el = box.current;
      if (!r || !el) return setId(null);
      if (r.bottom < 0 || r.top > window.innerHeight) return setId(null);
      const w = el.offsetWidth, h = el.offsetHeight;
      const fit = (v: number, size: number, max: number) => Math.max(8, Math.min(v, max - size - 8));
      const left = r.right + 8 + w <= window.innerWidth - 8 ? r.right + 8 : r.left - w - 8;
      const next = { left: fit(left, w, window.innerWidth), top: fit(r.top - 40, h, window.innerHeight) };
      setAt((o) => (o && o.left === next.left && o.top === next.top ? o : next));
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => (window.removeEventListener('resize', place), window.removeEventListener('scroll', place, true));
  }, [b]);
  return (
    <>
      <span ref={mark} hidden />
      {b && createPortal(
        <div ref={box} className="srcpeek" role="group" aria-label={T.smallOf(b.title)} style={at ?? { opacity: 0, left: 8, top: 8 }} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setId(null); } }}>
          <div className="srcpeek__head">
            <button type="button" className="srcpeek__x" title={T.close} aria-label={T.close} onClick={() => setId(null)}><Icon name="close" size={12} /></button>
            <span className="srcpeek__host" title={b.url}>{hostOf(b.url) || b.title}</span>
          </div>
          {/* Nur ansehen: `inert` hält auch Seiten ab, die sich beim Laden selbst den Fokus holen */}
          <div className="srcpeek__shot" {...{ inert: '' }} aria-hidden="true"><div className="srcpeek__page"><PageView key={b.id} ws={p.ws} b={b} small /></div></div>
          {b.note && <p className="srcpeek__note">{b.note}</p>}
          <div className="srcpeek__do" role="group" aria-label={T.group}>
            <button type="button" title={T.bigTitle} onClick={() => setBig(b)}><Icon name="show" className="icon icon--inline" /> {T.big}</button>
            <button type="button" title={T.openTitle} onClick={() => openOne(p, b)}><Icon name="open" className="icon icon--inline" /> {T.open}</button>
          </div>
        </div>,
        document.body,
      )}
      {big && <SourceView {...p} b={big} onClose={() => setBig(null)} />}
    </>
  );
}
