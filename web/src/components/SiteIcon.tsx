import { standardRef } from '../workspace/device';
/**
 * F-183 Stufe 2: Symbol einer Webseite (Favicon) vor einer Source – direkt von der Seite geholt, ohne
 * Dienst dazwischen (workspace/display.ts). Lädt es nicht oder ist die Anzeige aus, steht der
 * Anfangsbuchstabe der Domain. Immer aria-hidden: Titel und Adresse stehen daneben (NF-03).
 */
import { type CSSProperties, useEffect, useState } from 'react';
import { DISPLAY_EVENT, compactOn, faviconUrls, faviconsOn, siteHue, siteLetter, padOpacity, dockOpacity, knobOpacity, knobX, voiceOn } from '../workspace/display';

/** Seiten, deren Symbol nicht lud – nicht bei jedem Zeichnen neu versuchen. */
const failed = new Set<string>();

/** Aktueller Stand der Anzeige-Einstellungen; aktualisiert sich bei Änderung (auch aus anderen Desks). */
export function useDisplay() {
  // F-52: Gerät – das Standard-Layout meldet sich über dasselbe Ereignis
  const read = () => ({ compact: compactOn(), favicons: faviconsOn(), standard: standardRef(), padOpacity: padOpacity(), dockOpacity: dockOpacity(), knobOpacity: knobOpacity(), knobX: knobX(), voice: voiceOn() });
  const [state, setState] = useState(read);
  useEffect(() => {
    const update = () => setState(read());
    window.addEventListener(DISPLAY_EVENT, update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener(DISPLAY_EVENT, update);
      window.removeEventListener('storage', update);
    };
  }, []);
  return state;
}

export function SiteIcon({ url, size = 16, on, eager = false }: { url: string; size?: number; on: boolean; eager?: boolean }) {
  // F-263: Ersatz-Adressen der Reihe nach; was schon einmal nicht lud, wird übersprungen
  const list = on ? faviconUrls(url) : [];
  const key = list.join(' ');
  const firstOk = () => list.findIndex((u) => !failed.has(u));
  const [at, setAt] = useState(() => ({ key, step: firstOk() }));
  const step = at.key === key ? at.step : firstOk();
  const setStep = (n: number) => setAt({ key, step: n });
  const src = step >= 0 ? list[step] : undefined;
  if (src) {
    return (
      <img
        key={src}
        className="site-icon"
        src={src}
        width={size}
        height={size}
        alt=""
        aria-hidden="true"
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => {
          failed.add(src);
          const next = list.findIndex((u, i) => i > step && !failed.has(u));
          setStep(next);
        }}
      />
    );
  }
  return (
    <span className="site-icon site-icon--letter" aria-hidden="true" style={{ '--site-hue': siteHue(url), width: size, height: size } as CSSProperties}>
      {siteLetter(url)}
    </span>
  );
}
