/**
 * A355 (F-282, A3): ruhiger Timer für Meditation, Atemübung und alles unter „Zur Ruhe kommen“. Rechnet mit der Uhr, nicht mit
 * Takten – sperrt sich das Telefon, stimmt die Zeit trotzdem; der Ton kommt dann beim Zurückkehren. Am Ende trägt er von selbst ein.
 */
import { useEffect, useRef, useState } from 'react';
import { Sheet } from './Sheet';

type AC = typeof AudioContext;
/** Weicher Klang: zwei leise Sinustöne, die langsam ausklingen */
function bell(ctx: AudioContext | null) {
  if (!ctx) return;
  void ctx.resume().catch(() => undefined);
  const t = ctx.currentTime + 0.05;
  for (const [f, v] of [[396, 0.16], [594, 0.07]] as const) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 4);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 4.2);
  }
}
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function CalmTimer(props: { name: string; minutes: number; onClose: () => void; /** gewertete Minuten, mindestens 1 */ onDone: (minutes: number) => void }) {
  const total = props.minutes * 60_000;
  const [run, setRun] = useState<{ since: number; before: number }>(() => ({ since: Date.now(), before: 0 })); // since 0 = angehalten
  const [now, setNow] = useState(Date.now);
  const [sound, setSound] = useState(true);
  const ctx = useRef<AudioContext | null>(null);
  const over = useRef(false);
  const loud = useRef(sound);
  loud.current = sound;
  const spent = run.before + (run.since ? Math.max(0, now - run.since) : 0);
  const left = Math.max(0, Math.ceil((total - spent) / 1000));
  const done = left === 0;
  useEffect(() => {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AC }).webkitAudioContext;
    try { ctx.current = C ? new C() : null; } catch { ctx.current = null; }
    bell(ctx.current);
    // Bildschirm anlassen, wo der Browser es kann – sonst hört der Ton mit dem Sperren auf
    let lock: { release: () => Promise<void> } | null = null; let gone = false;
    const keep = () => { if (document.visibilityState === 'visible' && !gone) void (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen').then((l) => { if (gone) void l.release(); else lock = l; }).catch(() => undefined); setNow(Date.now()); };
    keep();
    document.addEventListener('visibilitychange', keep);
    const i = window.setInterval(() => setNow(Date.now()), 250);
    return () => { gone = true; window.clearInterval(i); document.removeEventListener('visibilitychange', keep); void lock?.release().catch(() => undefined); const c = ctx.current; window.setTimeout(() => void c?.close().catch(() => undefined), 4500); };
  }, []);
  useEffect(() => { if (!done || over.current) return; over.current = true; if (loud.current) bell(ctx.current); const t = window.setTimeout(() => props.onDone(props.minutes), 1200); return () => window.clearTimeout(t); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const minutes = Math.round(spent / 60_000);
  return (
    <Sheet place="Ruhiger Timer" title={props.name} sub={`${props.minutes} ${props.minutes === 1 ? 'Minute' : 'Minuten'}`} onClose={props.onClose}>
      <div className="calm">
        <p className="calm__time" role="timer" aria-label={`Noch ${mmss(left)}`}>{done ? 'Fertig' : mmss(left)}</p>
        <div className="calm__bar" aria-hidden="true"><i style={{ width: `${Math.min(100, (spent / total) * 100)}%` }} /></div>
        <p className="hint" role="status">{done ? 'Wird eingetragen …' : run.since ? 'Am Ende klingt ein leiser Ton.' : 'Angehalten'}</p>
      </div>
      {!done && (
        <>
          <button type="button" className="go" data-first="" onClick={() => { const n = Date.now(); setNow(n); setRun(run.since ? { since: 0, before: run.before + n - run.since } : { since: n, before: run.before }); }}>{run.since ? 'Anhalten' : 'Weiter'}</button>
          {minutes >= 1 && <button type="button" className="btn btn--wide" onClick={() => props.onDone(minutes)}>Jetzt beenden und {minutes} {minutes === 1 ? 'Minute' : 'Minuten'} eintragen</button>}
          <label className="check"><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> Ton am Ende</label>
          <p className="hint hint--left">Schließen beendet den Timer, ohne etwas einzutragen. Lass das Telefon offen liegen: Ist es gesperrt, kommt der Ton erst, wenn du zurückkehrst.</p>
        </>
      )}
    </Sheet>
  );
}
