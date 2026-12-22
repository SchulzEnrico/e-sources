import { useEffect, useId, useState } from 'react';
import { DEV_COLORS, DEV_DEVICES, DEV_SCALES, type DevColor, breakpointOf, devColorAuto, devMeasure, devSizeOf, saveLastDevColor } from '../workspace/dev';
import type { DevView } from '../workspace/types';
import { DEV_TEXT, INSPECT_TEXT } from '../workspace/terms';
import { offerTourOnce, requestTour } from '../workspace/tour';
import { flash } from '../workspace/flash';
import { ModeWheel } from './ModeWheel';
import { useNoticeTimer } from './useNoticeTimer';

/**
 * F-200 Stufe 2: Leiste des Entwickler-Modus unter der Kopfzeile des Portals – Gerät, Drehen,
 * Zoom-Test, Maße der Seite, Lineal und Beenden. Statt der Lupe (freies Zoomen gibt es hier nicht).
 * Alles per Tastatur erreichbar; die Maße werden Bildschirmlesern erst angesagt, wenn sie stehen (NF-03).
 */
export function DevBar(props: {
  view: DevView | undefined;
  page: { w: number; h: number };
  ruler: boolean;
  /** V199: Adresse des aktiven Tabs (für „Eigener Tab“); leer = keine Seite. */
  url?: string;
  /** zeigt das Portal gerade eine Seite? */
  hasPage: boolean;
  onView: (change: { device?: string | null; turned?: boolean; scale?: number; grid?: boolean; color?: DevColor | null }) => void;
  /** gezeigtes Design des Desks (für die Farbe ohne eigene Wahl) */
  theme: string;
  onRuler: () => void;
  /** V210 (F-200 Untersuchen): Slot offen? und umschalten */
  inspect?: boolean;
  onInspect?: () => void;
}) {
  const v = props.view ?? {};
  const auto = devColorAuto(props.theme);
  const scale = v.scale ?? 100;
  const id = useId();
  const cls = breakpointOf(props.page.w);
  const size = devSizeOf(v);
  const wide = !!size && size.w > size.h;
  const [said, setSaid] = useState('');
  // V199: Meldung am Ort (neben „Maße kopieren“ bzw. „Eigener Tab“), nicht unten am Rand
  const [note, setNote] = useState('');
  const noteT = useNoticeTimer();
  const tell = (text: string) => {
    noteT.stop();
    setNote(text);
    noteT.arm(() => setNote(''), 2);
  };
  const copy = () => {
    const text = devMeasure(v, props.page);
    const done = () => tell(DEV_TEXT.copied(text));
    try {
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, () => tell(DEV_TEXT.copyFailed));
      else tell(DEV_TEXT.copyFailed);
    } catch {
      tell(DEV_TEXT.copyFailed);
    }
  };
  const ownTab = () => {
    if (!props.url) return;
    window.open(props.url, '_blank', 'noopener,noreferrer');
    tell(DEV_TEXT.ownTabSaid);
  };
  // V54: Tour „Entwickler-Modus“ einmal anbieten, wenn die Leiste zum ersten Mal erscheint
  useEffect(() => {
    // Merker erst im Zeitgeber setzen – im StrictMode läuft der Effekt doppelt, der erste Zeitgeber wird gelöscht.
    const t = window.setTimeout(() => {
      if (offerTourOnce('dev')) flash({ text: DEV_TEXT.tourOffer, ms: 12000, action: { label: DEV_TEXT.tourStart, run: () => requestTour('dev') } });
    }, 700);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!props.page.w) return;
    const t = window.setTimeout(() => setSaid(DEV_TEXT.said(props.page.w, props.page.h, cls, scale)), 900);
    return () => window.clearTimeout(t);
  }, [props.page.w, props.page.h, cls, scale]);
  // A464 (Enrico 22.12. 12:04 „Untersuchen zeigt auch nichts an“): ohne Seite nichts zum Untersuchen – Grund am Ort statt leerer Slot
  const noPage = !props.hasPage && !props.inspect;
  return (
    <div className="devbar" role="group" aria-label={DEV_TEXT.bar}>
      <label className="devbar__field" title={DEV_TEXT.deviceTitle}>
        <span className="devbar__lbl">{DEV_TEXT.device}</span>
        <select value={v.device ?? ''} onChange={(e) => props.onView({ device: e.target.value || null })}>
          <option value="">{DEV_TEXT.free}</option>
          {DEV_DEVICES.map((d) => (
            <option key={d.id} value={d.id}>
              {DEV_TEXT.deviceOption(d.name, d.w, d.h)}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="devbar__turn"
        aria-label={size ? DEV_TEXT.turnLabel(wide) : DEV_TEXT.turnOff}
        disabled={!v.device}
        title={v.device ? DEV_TEXT.turnTitle : DEV_TEXT.turnOff}
        onClick={() => props.onView({ turned: !v.turned })}
      >
        {size ? (wide ? DEV_TEXT.landscape : DEV_TEXT.portrait) : DEV_TEXT.turn}
      </button>
      <fieldset className="devbar__scales" title={DEV_TEXT.scaleTitle}>
        <legend className="devbar__lbl">{DEV_TEXT.scale}</legend>
        {DEV_SCALES.map((s) => (
          <label key={s} className="devbar__scale">
            <input type="radio" name={`${id}-scale`} checked={scale === s} onChange={() => props.onView({ scale: s })} />
            <span>{s} %</span>
          </label>
        ))}
      </fieldset>
      {/* A468 (Enrico 22.12. 14:22): Akzentfarbe je Portal. A469: jede Wahl wird gespeichert, auch die Vorgabe */}
      <span className="devbar__field devbar__color">
        <span className="devbar__lbl" aria-hidden="true">{DEV_TEXT.color}</span>
        <ModeWheel
          label={DEV_TEXT.colorWheel}
          options={DEV_COLORS.map((c) => ({ id: c.id, name: DEV_TEXT.colors[c.id], hint: DEV_TEXT.colorHints[c.id], glyph: <span className="devbar__dot" style={{ background: c.hex }} aria-hidden="true" /> }))}
          value={v.color ?? auto}
          onChange={(id) => {
            saveLastDevColor(id as DevColor);
            props.onView({ color: id as DevColor });
          }}
        />
      </span>
      <span className="devbar__size" title={DEV_TEXT.titleDpr(props.page.w, props.page.h, window.devicePixelRatio || 1)}>
        <strong>{DEV_TEXT.size(props.page.w, props.page.h)}</strong> <span className="devbar__cls">{cls}</span>
      </span>
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
      <span className="devbar__end">
        <button type="button" onClick={copy} title={DEV_TEXT.copyTitle}>
          {DEV_TEXT.copy}
        </button>
        <button type="button" aria-pressed={!!v.grid} onClick={() => props.onView({ grid: !v.grid })} title={DEV_TEXT.gridTitle}>
          {DEV_TEXT.grid}
        </button>
        <button type="button" aria-pressed={props.ruler} onClick={props.onRuler} title={DEV_TEXT.rulerTitle}>
          {DEV_TEXT.ruler}
        </button>
        {props.onInspect && (
          <button type="button" className="devbar__inspect" aria-pressed={!!props.inspect} aria-disabled={noPage || undefined} onClick={() => (noPage ? tell(INSPECT_TEXT.btnNone) : props.onInspect?.())} title={noPage ? INSPECT_TEXT.btnNone : INSPECT_TEXT.btnTitle} aria-keyshortcuts="Alt+Shift+I">
            {INSPECT_TEXT.btn}
          </button>
        )}
        <button type="button" onClick={ownTab} disabled={!props.url} title={props.url ? DEV_TEXT.ownTabTitle : DEV_TEXT.ownTabNone}>
          {DEV_TEXT.ownTab}
        </button>
      </span>
      <span className={note ? 'devbar__note' : 'sr-only'} role="status" aria-live="polite">
        {note}
      </span>
    </div>
  );
}
