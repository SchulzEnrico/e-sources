/** A366: das Fragezeichen – in der Kopfzeile und in jedem Fenster. Eigene Datei, damit `Sheet` die Hilfe nicht mitlädt. */
import { Icon } from '../../../src/components/Icon';

export const GUIDE_EVENT = 'zen:guide';
export type Want = 'help' | 'tour';
export const askGuide = (want: Want = 'help') => window.dispatchEvent(new CustomEvent(GUIDE_EVENT, { detail: want }));
export function GuideButton(props: { size?: number }) {
  return <button type="button" className="round gd-open" aria-label="Hilfe" title="Hilfe (Alt/⌥+H)" aria-haspopup="dialog" onClick={() => askGuide()}><Icon name="help" size={props.size ?? 18} /></button>;
}
