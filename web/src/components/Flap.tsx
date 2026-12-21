/** Klapptafel der Uhr (V223, U3): neue Ziffer steht, die alte klappt als obere Hälfte herunter. Seit A449 eigene Datei – ES-zen nutzt sie für die Trainingsuhr (Enrico 21.12. 18:46 „Nimm dafür die Flip Uhr aus E-Sources“). Gestaltung: `.flip` in App.css bzw. es-zen/src/zen.css. */
import { useEffect, useRef, useState } from 'react';

export function Flap({ ch, cls }: { ch: string; cls?: string }) {
  const prev = useRef(ch);
  const [old, setOld] = useState<string | null>(null);
  useEffect(() => {
    if (prev.current !== ch) {
      setOld(prev.current);
      prev.current = ch;
    }
  }, [ch]);
  return (
    <span className={cls ? `flip ${cls}` : 'flip'}>
      <span className="flip__face">{ch}</span>
      {old !== null && (
        <span key={`${old}>${ch}`} className="flip__fold" onAnimationEnd={() => setOld(null)}>
          {old}
        </span>
      )}
    </span>
  );
}
