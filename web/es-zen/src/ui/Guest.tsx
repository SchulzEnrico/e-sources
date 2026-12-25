/**
 * A376 (F-282 Stufe 5, Doc A376): Gast-Modus – Anmeldung, Gast-Leiste mit „Abmelden“, Hinweis vor dem automatischen
 * Abmelden, Rückfrage vor Dateien, Seite nach dem Abmelden und der QR-Code am eigenen Gerät.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Icon } from '../../../src/components/Icon';
import { guestTokenUrl } from '../../../src/workspace/gist';
import { qrSvg } from '../../../src/workspace/qr';
import * as G from '../model/guest';
import { isGuest } from '../model/keep';
import { SyncError } from '../model/sync';
import { Logo } from './Logo';
import { setOutAsk } from './out';
import { Secrets, Step, useSync } from './SyncSheet';
import { Sheet } from './Sheet';
import { ModeDial } from './Wheel';

export const useGuest = (): G.GuestState | null => useSyncExternalStore(G.subGuest, G.guestState);
const MIN_OPTIONS = G.MINUTES.map((m) => ({ id: String(m) as `${G.Minutes}`, name: G.minutesName(m) }));

/** Schlüssel, Kennwort, Minuten – erst bei richtigem Kennwort wird umgeschaltet */
function GuestForm(props: { onDone?: () => void }) {
  const [token, setToken] = useState(''); const [pass, setPass] = useState(''); const [min, setMin] = useState<`${G.Minutes}`>('15'); const [tokenLink] = useState(() => guestTokenUrl('ES-zen', new Date()));
  return (
    <>
      <p>Am fremden Gerät öffnest du dein Profil nur für diese Sitzung. Alles bleibt im Arbeitsspeicher dieses Fensters und geht sofort verschlüsselt in deinen Abgleich. Nach dem Abmelden ist auf diesem Gerät nichts mehr davon.</p>
      <p className="hint hint--left"><b>Am besten in einem privaten Fenster öffnen.</b> Bietet der Browser an, etwas zu speichern: „Nie“ wählen.</p>
      <Step go="Als Gast öffnen" wait="Wird geöffnet …" run={async () => {
        if (!token.trim()) throw new SyncError('Bitte zuerst den Schlüssel einfügen.');
        if (!pass) throw new SyncError('Bitte dein Kennwort für den Abgleich eingeben.');
        const f = await G.guestLook(token);
        await G.enterGuest(f, pass, Number(min) as G.Minutes);
        setToken(''); setPass(''); props.onDone?.();
      }}>
        <label className="field">Schlüssel von GitHub<input type="password" name="es-zen-gast-schluessel" value={token} autoFocus autoComplete="off" autoCapitalize="off" spellCheck={false} data-lpignore="true" data-1p-ignore="true" placeholder="ghp_…" onChange={(e) => setToken(e.target.value)} /></label>
        <p className="hint hint--left">Tipp: Leg dafür einen <a href={tokenLink} target="_blank" rel="noopener noreferrer">eigenen Gast-Schlüssel bei GitHub</a> an – nur Recht „gist“, Ablauf 7 Tage – und lösch ihn danach. Dann kann ein vergessener Schlüssel nichts anrichten.</p>
        <Secrets fields={[{ label: 'Dein Kennwort für den Abgleich', value: pass, onChange: setPass }]} />
        <p className="field" aria-hidden="true">Abmelden nach … ohne Eingabe</p>
        <ModeDial small label="Abmelden nach … ohne Eingabe" options={MIN_OPTIONS} value={min} onChange={setMin} />
      </Step>
      <p className="hint hint--left">Ohne GitHub-Konto geht der Gast-Modus nicht – dann bleibt ES-zen auf deinen eigenen Geräten.</p>
    </>
  );
}

/** Als Fenster (Startseite, Menü) */
export function GuestSheet(props: { onClose: () => void }) {
  return <Sheet title="Als Gast öffnen" sub="Am fremden Gerät, ohne Spuren" onClose={props.onClose}><GuestForm onDone={props.onClose} /></Sheet>;
}

/** `…/es-zen/?gast`: gleich die Anmeldung, ohne vorher etwas vom Gerät zu zeigen */
export function GuestPage() {
  return (
    <>
    <header className="pad__head pad__head--main"><Logo alt="ES-zen" /></header>
    <main className="pad pad--start pad--guest">
      <div className="pad__body"><h1>Als Gast öffnen</h1><GuestForm /></div>
    </main>
    </>
  );
}

/** Nach dem Abmelden (`?abgemeldet`) */
export function LeftPage() {
  return (
    <>
    <header className="pad__head pad__head--main"><Logo alt="ES-zen" /></header>
    <main className="pad pad--start pad--guest">
      <div className="pad__body">
        <h1>Abgemeldet</h1>
        <p className="took"><Icon name="check" size={18} /> Auf diesem Gerät ist nichts von deinen Einträgen geblieben.</p>
        <ul className="plain">
          <li>Privates Fenster? Dann jetzt einfach schließen.</li>
          <li>Hast du einen eigenen Gast-Schlüssel angelegt, kannst du ihn bei <a href={G.TOKENS_PAGE} target="_blank" rel="noopener noreferrer">GitHub unter „Tokens“</a> löschen.</li>
          <li>Die Adresse dieser Seite steht im Verlauf des Browsers, deine Einträge nicht.</li>
        </ul>
        <a className="btn btn--wide" href={location.pathname}><Icon name="arrowLeft" size={18} /> ES-zen neu öffnen</a>
      </div>
    </main>
    </>
  );
}

const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/** G9: unter dem Kopf auf jeder Seite – Name, Stand, Abmelden; G5: Hinweis 60 s vorher am selben Ort */
export function GuestBar() {
  const g = useGuest();
  const sync = useSync(g?.pid ?? '');
  const [, tick] = useState(0);
  const [ask, setAsk] = useState(false); const [busy, setBusy] = useState(false);
  const left = G.leftMs();
  const warn = left <= G.WARN_MS;
  useEffect(() => { if (!warn) return; const i = window.setInterval(() => tick((x) => x + 1), 1000); return () => window.clearInterval(i); }, [warn]);
  if (!g) return null;
  const open = G.guestUnsent();
  const out = async (force = false) => { if (busy) return; setBusy(true); const r = await G.leaveGuest({ force }); setBusy(false); setAsk(r === 'unsent'); };
  const state = sync.status === 'busy' ? 'Wird gesendet …' : sync.status === 'error' || open ? 'Noch nicht gesendet' : 'Alles gesendet ✓';
  return (
    <div className="guestbar" data-fb="Gast-Leiste" role="region" aria-label="Gast-Sitzung">
      <div className="guestbar__row">
        <p><b>{g.name}</b> · Gast – nichts bleibt auf diesem Gerät<small role="status">{state}{sync.status === 'error' && sync.error ? ` – ${sync.error}` : ''}</small></p>
        <button type="button" className="btn" aria-disabled={busy} onClick={() => void out()}><Icon name="close" size={18} /> {busy ? 'Wird gesendet …' : 'Abmelden'}</button>
      </div>
      {warn && !ask && (
        <div className="ask" role="alert">
          <p>Ohne Eingabe wirst du in <b>{clock(left)}</b> abgemeldet. Vorher wird gesendet.</p>
          <button type="button" className="btn" autoFocus onClick={() => G.touch(Date.now() + 2000)}>Weiter</button>
        </div>
      )}
      {ask && (
        <div className="ask" role="alert">
          <p>Einiges ist noch nicht in deinem Abgleich (keine Verbindung zu GitHub). Beim Abmelden geht es verloren.</p>
          <button type="button" className="btn" autoFocus onClick={() => void out()}>Noch einmal senden</button>
          <button type="button" className="btn" onClick={() => void out(true)}>Trotzdem abmelden</button>
        </div>
      )}
    </div>
  );
}

/** G6: Rückfrage je Datei, nur als Gast */
export function OutAskHost() {
  const [asked, setAsked] = useState<{ name: string; done: (ok: boolean) => void } | null>(null);
  useEffect(() => { setOutAsk((name) => new Promise<boolean>((done) => setAsked({ name, done }))); return () => setOutAsk(null); }, []);
  if (!asked || !isGuest()) return null;
  const end = (ok: boolean) => { asked.done(ok); setAsked(null); };
  return (
    <Sheet title="Datei auf diesem Gerät?" onClose={() => end(false)}>
      <p>Als Gast bleibt nichts auf diesem Gerät – „{asked.name}“ würde im Ordner „Downloads“ liegen bleiben.</p>
      <p className="hint hint--left">Ohne Datei geht es am Bildschirm: Überblick › „Beim Arzttermin zeigen“.</p>
      <button type="button" className="btn btn--wide" autoFocus onClick={() => end(false)}><Icon name="close" size={18} /> Nicht herunterladen</button>
      <button type="button" className="btn btn--wide" onClick={() => end(true)}><Icon name="export" size={18} /> <span>Trotzdem herunterladen<small className="soft">Danach selbst aus „Downloads“ löschen</small></span></button>
    </Sheet>
  );
}

/** G1/G11: am eigenen Gerät unter „Auf allen meinen Geräten“ – Adresse als QR-Code, ohne Schlüssel und Kennwort */
export function GuestQr() {
  const url = G.guestUrl();
  const [said, setSaid] = useState('');
  return (
    <>
      <h3>Am fremden Gerät als Gast</h3>
      <p className="hint hint--left">Diese Adresse öffnet dort gleich die Gast-Anmeldung, ohne etwas vom Gerät zu zeigen. Du brauchst Schlüssel und Kennwort. Nach dem Abmelden bleibt dort nichts.</p>
      <div className="guestqr" role="img" aria-label={`QR-Code: ${url}`} dangerouslySetInnerHTML={{ __html: qrSvg(url, 168, url) }} />
      <p className="guestqr__url">{url}</p>
      <button type="button" className="btn btn--wide" onClick={() => void navigator.clipboard.writeText(url).then(() => { setSaid('Adresse kopiert ✓'); window.setTimeout(() => setSaid(''), 2000); }, () => setSaid('Kopieren geht in diesem Browser nicht.'))}><Icon name="copy" size={18} /> Adresse kopieren</button>
      <p className="hint hint--left" role="status">{said}</p>
      <p className="hint hint--left">Schlüssel vergessen oder Abmelden vergessen? <a href={G.TOKENS_PAGE} target="_blank" rel="noopener noreferrer">Schlüssel bei GitHub löschen</a> beendet jeden Zugriff damit sofort.</p>
    </>
  );
}
