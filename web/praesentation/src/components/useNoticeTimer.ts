import { useEffect, useRef } from 'react';
import { noticeLater } from '../workspace/flash';

/**
 * V325: Zeitgeber für Meldungen am Ort – allgemeine Regel für alle Meldungen (höchstens 2 s, Lastenheft F-259 ff.).
 * Vorher hielt jede Komponente ihren Zeitgeber in einem Ref und löschte ihn beim Abbau. React baut im
 * Entwicklungsmodus (StrictMode) jede Komponente probeweise ab und wieder auf: Wurde eine Meldung beim Einhängen
 * gesetzt (z. B. der erste Sortier-Hinweis am Umschalt-Rad), ging der Zeitgeber verloren und die Meldung blieb für
 * immer stehen (Lehre 60). Dieser Hook merkt sich den laufenden Zeitgeber und startet ihn beim Wiedereinhängen neu.
 */
export type NoticeTimer = {
  /** Meldung schließen lassen – gleiche Werte wie `noticeLater` (Faktor, Obergrenze in ms). */
  arm: (close: () => void, factor?: number, cap?: number) => void;
  /** Laufenden Zeitgeber anhalten und vergessen. */
  stop: () => void;
};

type Armed = { close: () => void; factor?: number; cap?: number };

export function useNoticeTimer(): NoticeTimer {
  const id = useRef(0);
  const armed = useRef<Armed | null>(null);
  // nutzt nur Refs – jede Fassung verhält sich gleich
  const run = (a: Armed) => {
    window.clearTimeout(id.current);
    id.current = noticeLater(
      () => {
        if (armed.current === a) armed.current = null;
        a.close();
      },
      a.factor,
      a.cap,
    );
  };
  const api = useRef<NoticeTimer | null>(null);
  if (!api.current) {
    api.current = {
      arm: (close, factor, cap) => {
        armed.current = { close, factor, cap };
        run(armed.current);
      },
      stop: () => {
        armed.current = null;
        window.clearTimeout(id.current);
      },
    };
  }
  // Einhängen (auch nach dem Probeabbau): eine noch stehende Meldung bekommt ihren Zeitgeber zurück
  useEffect(() => {
    if (armed.current) run(armed.current);
    return () => window.clearTimeout(id.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return api.current;
}
