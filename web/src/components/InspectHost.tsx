/**
 * A467 (F-200, Doc A466): „Untersuchen“ an seinem Ort – im eigenen Slot, im Portal oder im schwebenden Fenster ist es
 * dieselbe Ansicht (`Inspector`). Hier kommen Rahmen und Adresse des untersuchten Portals dazu, das Rad „Ort“ und die Sätze,
 * warum es gerade woanders steht oder nichts zeigen kann.
 */
import { clampInspectW } from '../workspace/inspect';
import { INSPECT_PLACES, type InspectPlace, isInspectPlace } from '../workspace/inspectPlace';
import { useInspectSource } from '../workspace/inspectSource';
import { INSPECT_TEXT as T } from '../workspace/terms';
import type { PanelMeta } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import { Inspector } from './Inspector';
import { ModeWheel } from './ModeWheel';
import { focusShown } from './Overflow';

export function InspectHost({ meta, at, place, note, visible, onFront, onPlace, onClose, dispatch }: {
  /** untersuchtes Portal */
  meta: PanelMeta;
  at: 'slot' | 'inside' | 'float';
  /** gewählter Ort; fehlt = kein Rad (Telefon) */
  place?: InspectPlace;
  /** warum es im Portal steht, obwohl ein anderer Ort gewählt ist; `retry` = daneben ist inzwischen Platz */
  note?: { text?: string; retry?: boolean };
  /** Ist das Portal zu sehen? Verdeckt gibt es nichts zu zeigen. */
  visible: boolean;
  onFront: () => void;
  onPlace: (p: InspectPlace) => void;
  onClose: (back: boolean) => void;
  dispatch: (a: Action) => void;
}) {
  const src = useInspectSource(meta.id);
  const view = meta.devView?.inspect ?? 'elements';
  if (!visible)
    return (
      <div className="insp__cover" role="group" aria-label={T.covered(meta.name)}>
        <p><strong>{T.covered(meta.name)}</strong></p>
        <p>{T.coveredHow}</p>
        <p className="insp__btns"><button type="button" onClick={onFront}>{T.toFront}</button></p>
      </div>
    );
  if (!src) return <p className="insp__empty">{T.loading}</p>;
  const url = src.url;
  return (
    <Inspector
      name={meta.name}
      view={view}
      at={at}
      width={clampInspectW(meta.devView?.inspectW)}
      url={url}
      pageKey={src.key}
      frame={src.frame}
      onView={(v) => dispatch({ type: 'devView', id: meta.id, inspect: v })}
      onWidth={(w) => dispatch({ type: 'devView', id: meta.id, inspectW: w })}
      onClose={onClose}
      onOwnTab={url && /^https?:/i.test(url) ? () => window.open(url, '_blank', 'noopener,noreferrer') : undefined}
      onTools={src.tools}
      onPreview={(to) => src.navigate(`${location.origin}${to}`)}
      onAddress={() => focusShown(document.querySelector<HTMLElement>(`main section[data-panel-id="${meta.id}"] input[data-address]`))}
      place={place && (
        <span className="insp__pick">
          <span className="insp__lbl" aria-hidden="true">{T.placeWord}</span>
          <ModeWheel
            label={T.placeWheel}
            className="insp__placewheel"
            options={INSPECT_PLACES.map((id) => ({ id, name: T.places[id], hint: T.placeHints[id] }))}
            value={place}
            onChange={(id) => isInspectPlace(id) && onPlace(id)}
          />
        </span>
      )}
      placeNote={note && (note.text || note.retry) && (
        <p className="insp__place">
          {note.text}
          {note.retry && <button type="button" onClick={() => onPlace('beside')}>{T.openBeside}</button>}
        </p>
      )}
    />
  );
}
