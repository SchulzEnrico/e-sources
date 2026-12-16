/**
 * A353 (F-282, „Für alle Bereiche“): Textfeld ohne Längengrenze – wächst mit, speichert beim Tippen, mit Einsprechen an
 * der Schreibmarke. Für alle mehrzeiligen Felder in ES-zen.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import { joinSpeech } from '../../../src/workspace/voice';
import { canDictate, useDictate } from './useDictate';

export function GrowText(props: { label: string; value: string; onChange: (t: string) => void; hint?: string; rows?: number; tell?: boolean; /** sofort melden – in Formularen mit Hinweisen, damit beim Verlassen des Felds nichts verrutscht */ instant?: boolean }) {
  const id = useId();
  const el = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(props.value);
  const wait = useRef(0);
  const open = useRef<string | null>(null); // getippt, aber noch nicht gespeichert
  const [saved, setSaved] = useState(false);
  const savedT = useRef(0);
  const save = useRef(props.onChange);
  save.current = props.onChange;
  const flush = () => { window.clearTimeout(wait.current); if (open.current !== null) { const t = open.current; open.current = null; save.current(t); if (props.tell) { setSaved(true); window.clearTimeout(savedT.current); savedT.current = window.setTimeout(() => setSaved(false), 2000); } } };
  const type = (t: string) => { setText(t); open.current = t; window.clearTimeout(wait.current); if (props.instant) flush(); else wait.current = window.setTimeout(flush, 250); };
  useEffect(() => { if (open.current === null) setText(props.value); }, [props.value]);
  useEffect(() => {
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => { flush(); window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', flush); };
  }, []);
  const fit = () => { const t = el.current; if (!t) return; t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; };
  useLayoutEffect(fit, [text]);
  // Das Feld entsteht, bevor sein Fenster offen bzw. sein Teil aufgeklappt ist – erst mit einer Breite stimmt die Höhe (wie Lehre 105)
  useEffect(() => { let w = 0; const o = new ResizeObserver(() => { const n = el.current?.clientWidth ?? 0; if (n && n !== w) { w = n; fit(); } }); o.observe(el.current!); return () => o.disconnect(); }, []);

  const dict = useDictate((said) => {
    const t = el.current;
    const now = t?.value ?? text;
    const a = t?.selectionStart ?? now.length;
    const b = t?.selectionEnd ?? a;
    const before = now.slice(0, a);
    // Absatz oder Leerzeichen vor der Schreibmarke bleibt, wie es ist
    const head = /\n\s*$/.test(before) ? before + joinSpeech('', said) : joinSpeech(before, said);
    const after = now.slice(b);
    type(head + (after && !/^\s/.test(after) ? ' ' : '') + after);
    requestAnimationFrame(() => { t?.focus(); t?.setSelectionRange(head.length, head.length); });
  });
  const able = canDictate();
  const touch = matchMedia('(pointer: coarse)').matches;
  return (
    <div className="grow">
      <label htmlFor={id}>{props.label}</label>
      <textarea ref={el} id={id} rows={props.rows ?? 2} value={text} placeholder={props.hint} onChange={(e) => type(e.target.value)} onBlur={flush} />
      <div className="grow__foot">
        {able ? (
          <button type="button" className={dict.phase === 'rec' ? 'btn is-rec' : 'btn'} aria-pressed={dict.phase === 'rec'} onMouseDown={(e) => e.preventDefault()} onClick={() => void dict.toggle()}>
            <Icon name="mic" size={18} /> {dict.phase === 'rec' ? 'Fertig' : dict.phase === 'prep' ? 'Einen Moment …' : 'Einsprechen'}
          </button>
        ) : (
          <button type="button" className="btn btn--quiet" onClick={() => el.current?.focus()}>
            <Icon name="mic" size={18} /> {touch ? 'Einsprechen: Mikrofon auf der Tastatur' : 'Einsprechen geht in diesem Browser nicht (in Chrome ja)'}
          </button>
        )}
        <span className="grow__live" role="status">{dict.phase === 'rec' ? dict.live || 'Sprich jetzt …' : dict.note || (saved ? 'Gespeichert ✓' : props.tell && !text ? 'Wird beim Schreiben gespeichert' : '')}</span>
      </div>
    </div>
  );
}
