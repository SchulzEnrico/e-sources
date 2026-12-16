/**
 * A353 (F-282): Einsprechen wie in den E-Sources-Notizen – Spracherkennung nur auf dem Gerät (`processLocally`), Logik aus
 * workspace/voice.ts. Anders als dort wird kein Ton gespeichert, nur der Text. Kann der Browser das nicht (z. B. iPhone),
 * steht das am Knopf, mit dem Weg über das Mikrofon der Tastatur.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { VOICE_LANG, type VoiceAvail, joinSpeech, speechParts, voiceReady } from '../../../src/workspace/voice';

interface SR {
  lang: string; continuous: boolean; interimResults: boolean; processLocally?: boolean;
  onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
interface SRClass { new (): SR; available?: (o: object) => Promise<VoiceAvail>; install?: (o: object) => Promise<boolean> }
const srClass = (): SRClass | undefined => {
  const w = window as unknown as { SpeechRecognition?: SRClass; webkitSpeechRecognition?: SRClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
const LOCAL = { langs: [VOICE_LANG], processLocally: true };
/** Nur Browser, die „auf dem Gerät“ zusagen können */
export const canDictate = (): boolean => typeof srClass()?.available === 'function';

export function useDictate(onText: (t: string) => void) {
  const [phase, setPhase] = useState<'idle' | 'prep' | 'rec'>('idle');
  const [live, setLive] = useState('');
  const [note, setNote] = useState('');
  const rec = useRef<SR | null>(null);
  const want = useRef(false);
  const base = useRef('');
  const part = useRef('');
  const cb = useRef(onText);
  cb.current = onText;

  const end = useCallback((msg = '') => {
    want.current = false;
    const r = rec.current;
    rec.current = null;
    if (r) { r.onresult = r.onerror = r.onend = null; try { r.abort(); } catch { /* schon beendet */ } }
    const text = joinSpeech(base.current, part.current);
    base.current = part.current = '';
    if (text) cb.current(text); // auch bei Abbruch durch den Browser geht Gesprochenes nicht verloren
    setPhase('idle'); setLive(''); setNote(msg);
  }, []);
  const begin = useCallback(() => {
    const r = new (srClass()!)();
    Object.assign(r, { lang: VOICE_LANG, continuous: true, interimResults: true, processLocally: true });
    r.onresult = (e) => { const p = speechParts(e.results); part.current = joinSpeech(p.final, p.interim); setLive(joinSpeech(base.current, part.current)); };
    r.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      end(e.error === 'not-allowed' ? 'Das Mikrofon ist für diese Seite nicht erlaubt.' : 'Die Spracherkennung hat nicht geklappt. Bitte noch einmal.');
    };
    // Chrome beendet bei Pausen von selbst – solange die Aufnahme gewollt ist, weiter
    r.onend = () => { base.current = joinSpeech(base.current, part.current); part.current = ''; rec.current = null; if (want.current) begin(); };
    rec.current = r;
    try { r.start(); } catch { end('Die Spracherkennung hat nicht geklappt. Bitte noch einmal.'); }
  }, [end]);
  const toggle = useCallback(async () => {
    if (want.current) {
      const r = rec.current;
      want.current = false;
      // letzte Wörter abwarten, dann übernehmen
      if (r) { const t = window.setTimeout(() => end(), 1500); r.onend = () => { window.clearTimeout(t); end(); }; try { r.stop(); } catch { window.clearTimeout(t); end(); } } else end();
      return;
    }
    want.current = true;
    setNote(''); setPhase('prep');
    let how: ReturnType<typeof voiceReady> = 'fallback';
    try { how = voiceReady(await srClass()!.available!(LOCAL)); } catch { /* bleibt Rückfall */ }
    if (!want.current) return;
    if (how === 'install') {
      setNote('Sprachpaket wird einmal geladen …');
      let ok = false;
      try { ok = (await srClass()!.install?.(LOCAL)) ?? false; } catch { /* unten */ }
      return end(ok ? 'Sprachpaket geladen – bitte noch einmal tippen.' : 'Das Sprachpaket ließ sich nicht laden.');
    }
    if (how === 'wait') return end('Das Sprachpaket wird noch geladen.');
    if (how === 'fallback') return end('Deutsch wird auf diesem Gerät nicht erkannt.');
    setPhase('rec');
    begin();
  }, [begin, end]);
  useEffect(() => () => { want.current = false; const r = rec.current; rec.current = null; if (r) { r.onend = null; try { r.abort(); } catch { /* aus */ } } }, []);
  return { phase, live, note, toggle };
}
