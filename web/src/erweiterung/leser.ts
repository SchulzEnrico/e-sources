/** Content Script (eigene Welt): wartet in Portalen von E-Sources auf den Untersuchen-Slot und liest erst dann. */
import { type Req, createAgent } from '../workspace/inspectAgent';
import { HELLO, HERE } from '../workspace/inspectLinkNames';
import type { ConsoleLevel } from '../workspace/inspect';
import { homeOf } from './schutz';

const home = homeOf(location.ancestorOrigins);
if (home) {
  const agent = createAgent(document, window);
  let port: MessagePort | null = null;
  const stop = () => {
    agent.detach();
    document.dispatchEvent(new CustomEvent('esources-konsole', { detail: 'aus' }));
    port?.close();
    port = null;
  };
  document.addEventListener('esources-meldung', (e) => {
    const d = (e as CustomEvent).detail;
    if (!port || typeof d !== 'string') return;
    const at = d.indexOf(':');
    const level = d.slice(0, at);
    if (['log', 'info', 'warn', 'error'].includes(level)) agent.log(level as ConsoleLevel, d.slice(at + 1));
  });
  window.addEventListener(
    'message',
    (e) => {
      if (e.source !== window.parent || e.origin !== home || e.data?.es !== HELLO || !e.ports[0]) return;
      // Die Seite selbst soll den Kanal nicht bekommen
      e.stopImmediatePropagation();
      if (port) stop();
      const p = e.ports[0];
      port = p;
      p.onmessage = (m) => {
        if (port !== p) return;
        const r = m.data as Req;
        if (r?.t === 'stop') stop();
        else agent.handle(r);
      };
      document.dispatchEvent(new CustomEvent('esources-konsole', { detail: 'an' }));
      agent.attach((ev) => p.postMessage(ev));
    },
    true,
  );
  // Neu geladen, während der Slot offen ist: E-Sources verbindet sich wieder. Ohne Inhalt, nur an E-Sources.
  window.parent.postMessage({ es: HERE }, home);
}
