/**
 * V313 (F-275, Doc V312 „Dokumente an Notizen sichtbar machen“): Farbe und Symbol je Dokumentart.
 * - `DocKindIcon`: Symbol der Art in ihrer (für die Darstellung angepassten) Farbe – überall, wo ein Dokument steht.
 * - `DocSign`: Zeichen an Zeile, Karte, „Alle Aufgaben“ und Kurzzeile „Details …“ – farbige Büroklammer, Zahl und
 *   Symbol der ersten Art; vorgelesen „2 Dokumente (Word, PDF)“ (Farbe nie allein).
 * - `DocColors`: Zahnrad › Darstellung › „Dokumentfarben“ – je Art Symbol, Name und Farbwahl wie beim Kennzeichen
 *   (feste Farben als Radiogruppe, „+“ = Farbmischer), „Auf Standard zurücksetzen“; Meldung am Ort.
 * - `openDocColors()`: Sprung vom Dokument-Chip dorthin (App öffnet „Darstellung“ und setzt den Fokus).
 *
 * Die Farbe wird je Darstellung angepasst (`docTone`): Gründe sind die Flächen `--panel`, `--panel-2` der aktiven
 * Darstellung; sie werden neu gelesen, sobald Darstellung oder Akzent wechseln.
 */
import { type CSSProperties, type Dispatch, type KeyboardEvent, useEffect, useId, useState, useSyncExternalStore } from 'react';
import { POPUP_MAX } from '../workspace/flash';
import type { DocKind } from '../workspace/docs';
import * as DL from '../workspace/docLook';
import type { Note, Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import { DOC_LOOK_TEXT as TX, DOC_TEXT } from '../workspace/terms';
import { Icon } from './Icon';

export const DOC_COLORS_EVENT = 'es-doc-colors';
/** Zahnrad › Darstellung öffnen, Fokus auf „Dokumentfarben“. */
export const openDocColors = () => window.dispatchEvent(new CustomEvent(DOC_COLORS_EVENT));

export const kindWord = (k: DocKind): string => DOC_TEXT.kinds[k] ?? k;

// ---------------------------------------------------------------- Gründe der aktiven Darstellung

let ver = 0;
let started = false;
let grounds: string[] | null = null;
const subs = new Set<() => void>();
function start() {
  if (started || typeof document === 'undefined') return;
  started = true;
  const bump = () => {
    ver++;
    grounds = null;
    subs.forEach((f) => f());
  };
  if (typeof MutationObserver !== 'undefined') new MutationObserver(bump).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', bump);
}
function readGrounds(): string[] {
  if (grounds) return grounds;
  if (typeof document === 'undefined') return [];
  const cs = getComputedStyle(document.documentElement);
  grounds = ['--panel', '--panel-2'].map((v) => DL.cssHex(cs.getPropertyValue(v))).filter((x): x is string => !!x);
  return grounds;
}
const subscribe = (f: () => void) => {
  start();
  subs.add(f);
  return () => subs.delete(f);
};
const snap = () => ver;

/** Farben des Arbeitsstands für Stellen ohne `ws` (Dokument-Fenster) – die App teilt sie nach jeder Änderung. */
let shared: Workspace['docColors'];
export function shareDocColors(c: Workspace['docColors']) {
  if (shared === c) return;
  shared = c;
  ver++;
  subs.forEach((f) => f());
}

export interface DocTone {
  /** gewünschte Farbe (eigene oder Standard) */
  hex: string;
  /** für die Darstellung angepasst (Rand, Symbol) */
  tone: string;
  /** Fläche des Chips */
  fill: string;
  own: boolean;
}

/** Farben aller Arten für die aktive Darstellung. */
export function useDocTones(ws: Pick<Workspace, 'docColors'>): (k: DocKind) => DocTone {
  useSyncExternalStore(subscribe, snap, snap);
  const gs = readGrounds();
  const panel = gs[0];
  return (k) => {
    const hex = DL.docColorOf(ws, k);
    const tone = DL.docTone(hex, gs);
    return { hex, tone, fill: DL.docFill(tone, panel), own: !!ws.docColors?.[k] };
  };
}

export const toneStyle = (t: DocTone): CSSProperties => ({ '--dc': t.tone, '--dcf': t.fill }) as CSSProperties;

/** Symbol der Art in ihrer Farbe (aria-hidden – das Wort steht daneben oder im Namen des Knopfs). */
export function DocKindIcon({ ws, kind, size = 14 }: { ws?: Pick<Workspace, 'docColors'>; kind: DocKind; size?: number }) {
  const t = useDocTones(ws ?? { docColors: shared })(kind);
  return (
    <span className="dkind" style={toneStyle(t)} data-kind={kind} aria-hidden="true">
      <Icon name={DL.DOC_ICON[kind]} size={size} />
    </span>
  );
}

/** Zeichen an Zeile und Karte: farbige Büroklammer + Zahl + Symbol der ersten Art. */
export function DocSign({ ws, n, quiet }: { ws: Workspace; n: Pick<Note, 'id' | 'attach'>; /** nur sichtbar – der Text daneben sagt es schon */ quiet?: boolean }) {
  const tones = useDocTones(ws);
  const s = DL.docSignOf(ws, n);
  if (!s) return null;
  const label = TX.sign(s.count, s.kinds.map(kindWord).join(', '));
  return (
    <span className="sign sign--doc" style={toneStyle(tones(s.kind))} data-kind={s.kind} title={label} {...(quiet ? { 'aria-hidden': true } : { 'aria-label': label, role: 'img' })}>
      <Icon name="clip" size={11} />
      <span aria-hidden="true">{s.count}</span>
      <Icon name={DL.DOC_ICON[s.kind]} size={11} />
    </span>
  );
}

// ---------------------------------------------------------------- Einstellung

/** Feste Farben zur Wahl (wie bei den Kennzeichen); die Standardfarbe der Art steht immer vorn. */
const PICKS = ['#2b579a', '#217346', '#d93025', '#8e44ad', '#6b7280', '#d9822b', '#475569', '#0b7285', '#c2185b', '#8d6e63'];

export function DocColors({ ws, dispatch, onSay }: { ws: Workspace; dispatch: Dispatch<Action>; onSay?: (t: string) => void }) {
  const id = useId();
  const tones = useDocTones(ws);
  const [said, setSaid] = useState('');
  const tell = (t: string) => {
    setSaid(t);
    onSay?.(t);
  };
  // Meldung am Ort, höchstens 2 s (V309)
  useEffect(() => {
    if (!said) return;
    const t = window.setTimeout(() => setSaid(''), POPUP_MAX);
    return () => window.clearTimeout(t);
  }, [said]);
  const set = (k: DocKind, hex?: string) => {
    dispatch({ type: 'docColor', kind: k, color: hex });
    tell(!hex || hex === DL.DOC_COLORS[k] ? TX.saidStd(kindWord(k)) : TX.said(kindWord(k), hex));
  };
  const anyOwn = DL.DOC_KINDS.some((k) => !!ws.docColors?.[k]);
  return (
    <section className="design__group design__doccolors" aria-labelledby={`${id}-h`} data-doc-colors>
      <h3 id={`${id}-h`} className="help__group">
        {TX.head}
      </h3>
      <p className="colors__note">{TX.intro}</p>
      <ul className="dcol">
        {DL.DOC_KINDS.map((k) => {
          const t = tones(k);
          const word = kindWord(k);
          const opts = [DL.DOC_COLORS[k], ...PICKS.filter((p) => p !== DL.DOC_COLORS[k])];
          const sel = opts.indexOf(t.hex);
          const onKey = (e: KeyboardEvent, i: number) => {
            const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
            if (!step) return;
            e.preventDefault();
            const j = (i + step + opts.length + 1) % (opts.length + 1);
            const box = (e.currentTarget as HTMLElement).closest('.dcol__sws');
            box?.querySelectorAll<HTMLElement>('[data-dcol]')[j]?.focus();
            if (j < opts.length) set(k, opts[j]);
          };
          return (
            <li key={k} className="dcol__row" style={toneStyle(t)} data-kind={k}>
              <span className="dcol__name">
                <span className="dkind dkind--big" aria-hidden="true">
                  <Icon name={DL.DOC_ICON[k]} size={18} />
                </span>
                <strong>{word}</strong>
                <span className="dcol__state">
                  {t.own ? TX.isOwn : TX.isStd}
                  {t.tone !== t.hex && (
                    <span title={TX.tunedHint(t.tone)}>
                      {' · '}
                      {TX.tuned}
                    </span>
                  )}
                </span>
              </span>
              <span className="dcol__sws kpick__colors" role="radiogroup" aria-label={TX.own(word)}>
                {opts.map((c, i) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    data-dcol
                    aria-checked={sel === i}
                    tabIndex={sel === i ? 0 : -1}
                    aria-label={i === 0 ? `${c} (${TX.isStd})` : c}
                    title={i === 0 ? `${c} – ${TX.isStd}` : c}
                    className="kpick__sw"
                    style={{ '--c': c } as CSSProperties}
                    onClick={() => set(k, c)}
                    onKeyDown={(e) => onKey(e, i)}
                  />
                ))}
                <label className={`kpick__sw kpick__own${sel < 0 ? ' is-on' : ''}`} title={TX.own(word)} style={sel < 0 ? ({ '--c': t.hex } as CSSProperties) : undefined}>
                  <input
                    type="color"
                    data-dcol
                    role="radio"
                    aria-checked={sel < 0}
                    tabIndex={sel < 0 ? 0 : -1}
                    aria-label={TX.own(word)}
                    value={t.hex}
                    onChange={(e) => DL.isDocHex(e.target.value) && set(k, e.target.value.toLowerCase())}
                    onKeyDown={(e) => onKey(e, opts.length)}
                  />
                  <span aria-hidden="true">+</span>
                </label>
              </span>
              {t.own && (
                <button type="button" className="design__follow dcol__std" onClick={() => set(k, undefined)}>
                  {TX.resetOne(word)}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="colors__note dcol__foot">
        <button
          type="button"
          className="design__follow"
          disabled={!anyOwn}
          title={TX.resetHint}
          onClick={() => {
            dispatch({ type: 'docColor' });
            tell(TX.resetDone);
          }}
        >
          {TX.reset}
        </button>
        <span className="dcol__said" role="status">
          {said}
        </span>
      </p>
    </section>
  );
}
