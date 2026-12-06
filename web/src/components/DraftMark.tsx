/**
 * V303 (Regel Enrico 06.12.): Kennzeichen „Entwurf“ über einem Feld, dessen Inhalt nach dem Neuladen
 * wiederhergestellt wurde – mit „Verwerfen“ am Ort.
 */
import { KEPT_TEXT as T } from '../workspace/terms';

export function DraftMark(props: { onDiscard?: () => void }) {
  return (
    <p className="draft__mark" role="status" title={T.markHint}>
      <span className="draft__tag">{T.mark}</span> <span className="draft__hint">{T.markHint}</span>
      {props.onDiscard && (
        <button type="button" className="note__undo" title={T.discardHint} onClick={props.onDiscard}>
          {T.discard}
        </button>
      )}
    </p>
  );
}
