/** Content Script in der Welt der Seite: schreibt ihre Konsole mit, aber nur, solange der Untersuchen-Slot offen ist. */
import { hookConsole } from '../workspace/inspectConsole';
import { homeOf } from './schutz';

if (homeOf(location.ancestorOrigins)) {
  let off: (() => void) | null = null;
  document.addEventListener('esources-konsole', (e) => {
    off?.();
    off = null;
    if ((e as CustomEvent).detail === 'an') off = hookConsole(window, (level, text) => document.dispatchEvent(new CustomEvent('esources-meldung', { detail: `${level}:${text}` })));
  });
}
