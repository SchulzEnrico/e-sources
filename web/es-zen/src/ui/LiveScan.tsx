/**
 * A377 (F-282, N2): Strichcode live mit der Kamera – ohne Foto. Das Bild bleibt im Arbeitsspeicher, nichts wird gespeichert
 * oder verschickt. Die Kamera geht aus, sobald ein Code sicher gelesen ist, beim Beenden, beim Schließen des Fensters und
 * wenn ES-zen in den Hintergrund geht.
 * A382 (Doc A381 KT3): Mit `onShare` liest dieselbe Kamera auch den QR-Code einer geteilten Kachel (jedes zweite Bild) und öffnet
 * die Vorschau – ohne Safari und ohne Kopieren. Fremde QR-Codes werden nur genannt, nie geöffnet.
 */
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import { steady } from '../model/barcode';
import { QR_FOREIGN, qrShare } from '../model/share';
import { readFrame, readQrFrame } from './scan';

export const LIVE_TIP = 'Noch nichts erkannt. Es hilft: etwa 20 cm Abstand, bis das Bild scharf ist, die Striche quer im Rahmen, gutes Licht ohne Spiegelung. Du kannst auch fotografieren oder die Ziffern eintippen.';

export function LiveScan(props: { onCode: (code: string) => void; onEnd: (msg?: string) => void; /** A382: Kachel-Code aus einem QR-Code */ onShare?: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const cb = useRef(props); cb.current = props;
  const [msg, setMsg] = useState('Kamera wird gestartet …');
  useEffect(() => {
    let stream: MediaStream | null = null; let stop = false; let timer = 0; let tipped = false; let turn = 0; let qturn = 0;
    const t0 = Date.now(); const ok = steady(2); const canvas = document.createElement('canvas'); const qcanvas = document.createElement('canvas');
    const end = () => { stop = true; window.clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); stream = null; };
    const loop = async () => {
      if (stop) return;
      const v = video.current;
      if (v && v.readyState >= 2) {
        let codes: string[] = [];
        try { codes = await readFrame(v, canvas, turn++ % 2 === 0); } catch { /* ein Bild ging nicht – das nächste */ }
        if (stop) return;
        const c = ok(codes);
        if (c) { end(); try { navigator.vibrate?.(60); } catch { /* nicht überall */ } cb.current.onCode(c); return; }
        if (cb.current.onShare && !codes.length && qturn++ % 2 === 0) {
          let text: string | null = null;
          try { text = await readQrFrame(v, qcanvas); } catch { /* ein Bild ging nicht – das nächste */ }
          if (stop) return;
          if (text) {
            const q = qrShare(text);
            if (q !== 'fremd') { end(); try { navigator.vibrate?.(60); } catch { /* nicht überall */ } cb.current.onShare(q); return; }
            setMsg(QR_FOREIGN);
          }
        }
        if (!tipped && Date.now() - t0 > 12000) { tipped = true; setMsg(LIVE_TIP); }
      }
      timer = window.setTimeout(() => void loop(), 200);
    };
    const away = () => { if (document.hidden && !stop) { end(); cb.current.onEnd('Die Kamera ist aus, weil ES-zen in den Hintergrund ging.'); } };
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } }).then((s) => {
      if (stop) { s.getTracks().forEach((t) => t.stop()); return; }
      stream = s; const v = video.current!; v.srcObject = s; void v.play().catch(() => undefined);
      setMsg(cb.current.onShare ? 'Halte den Strichcode – oder den QR-Code einer geteilten Kachel – in den Rahmen. ES-zen liest von selbst.' : 'Halte den Strichcode in den Rahmen. ES-zen liest von selbst.'); void loop();
    }, (e: unknown) => {
      if (stop) return;
      const name = (e as { name?: string })?.name;
      cb.current.onEnd(name === 'NotAllowedError' || name === 'SecurityError'
        ? 'Die Kamera ist für ES-zen nicht freigegeben. Du kannst sie in den Einstellungen des Browsers erlauben – oder fotografieren bzw. die Ziffern eintippen.'
        : 'Die Kamera ließ sich nicht starten. Du kannst fotografieren oder die Ziffern eintippen.');
    });
    document.addEventListener('visibilitychange', away);
    return () => { end(); document.removeEventListener('visibilitychange', away); };
  }, []);
  return (
    <div className="live">
      <div className="live__view">
        <video ref={video} autoPlay playsInline muted aria-label="Kamerabild für den Strichcode" />
        <div className="live__frame" aria-hidden="true" />
      </div>
      <p className="looked" role="status">{msg}</p>
      <button type="button" className="btn btn--wide" autoFocus onClick={() => cb.current.onEnd()}><Icon name="close" size={18} /> Kamera beenden</button>
    </div>
  );
}
