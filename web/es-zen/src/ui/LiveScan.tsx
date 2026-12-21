/**
 * A377 (F-282, N2): Strichcode live mit der Kamera – ohne Foto. Das Bild bleibt im Arbeitsspeicher, nichts wird gespeichert
 * oder verschickt. Die Kamera geht aus, sobald ein Code sicher gelesen ist, beim Beenden, beim Schließen des Fensters und
 * wenn ES-zen in den Hintergrund geht.
 * A382 (Doc A381 KT3): Mit `onShare` liest dieselbe Kamera auch den QR-Code einer geteilten Kachel (seit A383 jedes dritte Bild ohne Strichcode) und öffnet
 * die Vorschau – ohne Safari und ohne Kopieren. Fremde QR-Codes werden nur genannt, nie geöffnet.
 */
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import { steady } from '../model/barcode';
import { inviteOf } from '../model/friends';
import { GUEST_NOT_CONNECT, NOT_CONNECT, readConnect } from '../model/connect';
import { QR_FOREIGN, qrShare } from '../model/share';
import { type CamCaps, liveTune, readFrame, readQrFrame } from './scan';

export const LIVE_TIP = 'Noch nichts erkannt. Es hilft: nicht zu nah, etwa 25 cm Abstand, bis die Striche scharf sind, denn ganz nah stellt die Kamera nicht scharf. Die Striche quer im Rahmen, gutes Licht ohne Spiegelung. Du kannst auch fotografieren oder die Ziffern eintippen.';

/** A435 (Enrico 21.12. 07:40): eigener Hinweis beim QR-Code – keine Striche, keine Ziffern */
export const QR_TIP = 'Noch nichts erkannt. Es hilft: den ganzen QR-Code in das Quadrat holen und etwa 20 bis 30 cm Abstand halten, bis er scharf ist. Am anderen Gerät den Bildschirm heller stellen, Spiegelungen vermeiden.';

/** A383: Code zum Freund werden an der falschen Stelle gescannt */
export const FRIEND_ELSEWHERE = 'Das ist ein Code zum Freund werden. Öffne dafür Menü › Freunde › „Code der anderen Person scannen“.';

export function LiveScan(props: { onCode: (code: string) => void; onEnd: (msg?: string) => void; /** A435: hier wird nur ein QR-Code erwartet – quadratischer Ausschnitt, jedes Bild gilt dem QR-Code */ qr?: boolean; /** A382: Kachel-Code aus einem QR-Code */ onShare?: (code: string) => void; /** A412: Code zum Verbinden eines neuen Geräts (nur dieser, nie der Gast-Code) */ onConnect?: (payload: string) => void; /** A383 (D1): Code zum Freund werden (ganzer Text) */ onFriend?: (text: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const cb = useRef(props); cb.current = props;
  const [msg, setMsg] = useState('Kamera wird gestartet …');
  useEffect(() => {
    let stream: MediaStream | null = null; let stop = false; let timer = 0; let tipped = false; let turn = 0; let qturn = 0; let shot = 0;
    const t0 = Date.now(); const ok = steady(2); const canvas = document.createElement('canvas'); const qcanvas = document.createElement('canvas');
    const end = () => { stop = true; window.clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); stream = null; };
    const loop = async () => {
      if (stop) return;
      const v = video.current;
      if (v && v.readyState >= 2) {
        let codes: string[] = [];
        try { if (!cb.current.qr || shot++ % 8 === 7) codes = await readFrame(v, canvas, turn++ % 2 === 0); /* A435: beim QR-Code nur ab und zu nach einem Strichcode sehen */ } catch { /* ein Bild ging nicht – das nächste */ }
        if (stop) return;
        const c = ok(codes);
        if (c) { end(); try { navigator.vibrate?.(60); } catch { /* nicht überall */ } cb.current.onCode(c); return; }
        if ((cb.current.onShare || cb.current.onFriend || cb.current.onConnect) && !codes.length && qturn++ % (cb.current.qr ? 1 : 3) === 0) {
          let text: string | null = null;
          try { text = await readQrFrame(v, qcanvas, !!cb.current.qr && qturn % 3 !== 0); } catch { /* ein Bild ging nicht – das nächste */ }
          if (stop) return;
          if (text && cb.current.onConnect) {
            const r = readConnect(text);
            if (r.kind === 'connect') { end(); try { navigator.vibrate?.(60); } catch { /* nicht überall */ } cb.current.onConnect(r.payload); return; }
            setMsg(r.kind === 'guest' ? GUEST_NOT_CONNECT : NOT_CONNECT); text = null;
          }
          if (text && inviteOf(text)) {
            if (cb.current.onFriend) { end(); try { navigator.vibrate?.(60); } catch { /* nicht überall */ } cb.current.onFriend(text); return; }
            setMsg(FRIEND_ELSEWHERE); text = null;
          }
          if (text && cb.current.onShare) {
            const q = qrShare(text);
            if (q !== 'fremd') { end(); try { navigator.vibrate?.(60); } catch { /* nicht überall */ } cb.current.onShare(q); return; }
            setMsg(QR_FOREIGN);
          }
        }
        if (!tipped && Date.now() - t0 > 12000) { tipped = true; setMsg(cb.current.qr ? QR_TIP : LIVE_TIP); }
      }
      timer = window.setTimeout(() => void loop(), cb.current.qr ? 80 : 200);
    };
    const away = () => { if (document.hidden && !stop) { end(); cb.current.onEnd('Die Kamera ist aus, weil ES-zen in den Hintergrund ging.'); } };
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } }).then((s) => {
      if (stop) { s.getTracks().forEach((t) => t.stop()); return; }
      stream = s; const v = video.current!; v.srcObject = s; void v.play().catch(() => undefined);
      // A383: Zoom und Dauer-Fokus, wo die Kamera sie kann – sonst bleibt alles wie es ist
      try {
        const track = s.getVideoTracks()[0];
        const tune = liveTune(track?.getCapabilities?.() as CamCaps | undefined);
        if (track && tune) void track.applyConstraints({ advanced: [tune as MediaTrackConstraintSet] }).catch(() => undefined);
      } catch { /* nicht überall */ }
      setMsg(cb.current.onConnect ? 'Hol den QR-Code zum Verbinden vom anderen Gerät ganz in das Quadrat. ES-zen liest von selbst.' : cb.current.onFriend ? 'Hol den QR-Code vom anderen Gerät ganz in das Quadrat. ES-zen liest von selbst.' : cb.current.onShare ? 'Halte den Strichcode – oder den QR-Code einer geteilten Kachel – aus etwa 25 cm in den Rahmen. ES-zen liest von selbst.' : 'Halte den Strichcode aus etwa 25 cm in den Rahmen, nicht zu nah. ES-zen liest von selbst.'); void loop();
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
    <div className={props.qr ? 'live live--qr' : 'live'}>
      <div className="live__view">
        <video ref={video} autoPlay playsInline muted aria-label={props.qr ? 'Kamerabild für den QR-Code' : 'Kamerabild für den Strichcode'} />
        <div className="live__frame" aria-hidden="true" />
      </div>
      <p className="looked" role="status">{msg}</p>
      <button type="button" className="btn btn--wide" autoFocus onClick={() => cb.current.onEnd()}><Icon name="close" size={18} /> Kamera beenden</button>
    </div>
  );
}
