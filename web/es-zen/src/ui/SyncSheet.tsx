/** A356 (F-282, G3/P3): Abgleich einrichten und ansehen – Schlüssel, Kennwort, danach läuft alles von selbst. */
import { dropBox, hasBox, lookNow } from '../model/mailbox';
import { type FormEvent, type ReactNode, useEffect, useState, useSyncExternalStore } from 'react';
import { Icon } from '../../../src/components/Icon';
import { SIGNUP_URL, loadGist } from '../../../src/workspace/gist';
import type { Profile } from '../model/data';
import * as Y from '../model/sync';
import { Sheet } from './Sheet';
import { isGuest } from '../model/keep';
import { GuestQr } from './Guest';
import * as C from '../model/connect';
import { qrSvg } from '../../../src/workspace/qr';
import { LiveScan } from './LiveScan';
import { canLive } from './scan';

export const useSync = (pid: string): Y.SyncState => useSyncExternalStore(Y.subSync, () => Y.syncState(pid));
export const when = (ms: number): string => { const d = new Date(ms); const t = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? `heute um ${t}` : `am ${d.toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })} um ${t}`; };
const MIN = 8;

/** Formular mit einer Aufgabe: Fehler steht am Knopf, währenddessen ist er gesperrt */
export function Step(props: { go: string; wait: string; run: () => Promise<void>; children: ReactNode }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const send = async (e: FormEvent) => { e.preventDefault(); if (busy) return; setBusy(true); setErr(''); try { await props.run(); } catch (x) { setErr(x instanceof Y.SyncError ? x.message : 'Das hat nicht geklappt. Hier ist nichts geändert.'); } setBusy(false); };
  return <form noValidate onSubmit={(e) => void send(e)}>{props.children}{err && <p className="err" role="alert">{err}</p>}<button className="go" aria-disabled={busy}>{busy ? props.wait : props.go}</button></form>;
}
const Eye = ({ off }: { off: boolean }) => <svg className="icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{off && <path d="M4 20 20 4" />}</svg>;
/** Ein oder zwei Kennwort-Felder. Mit Tab erst durch alle Felder, danach zum Auge – es zeigt beide. (Enrico 17.12. 05:30) */
export function Secrets(props: { fresh?: boolean; first?: boolean; fields: { label: string; value: string; onChange: (t: string) => void }[] }) {
  const [show, setShow] = useState(false); const name = `Kennwort ${show ? 'verbergen' : 'zeigen'}`;
  return (
    <div className="secrets">
      {props.fields.map((f, i) => <label key={f.label} className="field">{f.label}<input type={show ? 'text' : 'password'} value={f.value} autoFocus={props.first && i === 0} autoComplete={props.fresh ? 'new-password' : 'current-password'} autoCapitalize="off" spellCheck={false} onChange={(e) => f.onChange(e.target.value)} /></label>)}
      <button type="button" className="eye" aria-label={name} title={name} onClick={() => setShow(!show)}><Eye off={show} /></button>
    </div>
  );
}
/** Neues Kennwort, zweimal – mit dem Hinweis, dass es niemand zurückholen kann */
function NewPassword(props: { go: string; run: (p: string) => Promise<void> }) {
  const [a, setA] = useState(''); const [b, setB] = useState('');
  return (
    <Step go={props.go} wait="Wird verschlüsselt …" run={async () => { if (a.length < MIN) throw new Y.SyncError(`Bitte mindestens ${MIN} Zeichen. Drei, vier Wörter hintereinander sind gut zu merken.`); if (a !== b) throw new Y.SyncError('Die beiden Eingaben sind nicht gleich.'); await props.run(a); }}>
      <input type="text" name="username" autoComplete="username" value="ES-zen Abgleich" readOnly hidden />
      <Secrets first fresh fields={[{ label: 'Kennwort festlegen', value: a, onChange: setA }, { label: 'Noch einmal', value: b, onChange: setB }]} />
      <p className="hint hint--left">Schreib es dir auf oder speichere es in deinem Passwort-Manager. Niemand kann es zurückholen. Auf deinen Geräten bleibt trotzdem alles da.</p>
    </Step>
  );
}

export function SyncSheet(props: { profile?: Profile; onClose: () => void; onBack?: () => void; /** A412: Code zum Verbinden aus der Adresse */ start?: string }) {
  const p = props.profile;
  const st = useSync(p?.id ?? '');
  const on = !!p && st.status !== 'off';
  return (
    <Sheet title="Auf allen meinen Geräten" sub={p ? `Profil „${p.name}“` : undefined} onClose={props.onClose} onBack={props.onBack}>
      {Y.SYNC_OFF ? <p>Auf dem Entwicklungs-Server gibt es keinen Abgleich – hier stehen nur Testdaten.</p> : on ? (isGuest() ? <GuestConnected profile={p} st={st} /> : <Connected profile={p} st={st} />) : <Setup profile={p} start={props.start} />}
    </Sheet>
  );
}

function Setup({ profile: p, start }: { profile?: Profile; start?: string }) {
  const [token, setToken] = useState(''); const [pass, setPass] = useState(''); const [pay, setPay] = useState(start ?? '');
  const [found, setFound] = useState<Y.Found | null>(null); const [joined, setJoined] = useState<Y.Joined | null>(null);
  const [es] = useState(() => loadGist()?.token ?? '');
  const check = async (t: string) => { const f = await Y.look(t); if (!p && !f.box) throw new Y.SyncError('In diesem GitHub-Konto liegt noch kein Abgleich von ES-zen. Richte ihn zuerst auf dem Gerät ein, auf dem deine Einträge stehen.'); setFound(f); };
  if (joined && found) {
    const there = joined.side.profile;
    return (
      <Step go="Zu einem Profil zusammenlegen" wait="Wird zusammengelegt …" run={async () => { await Y.join(found, joined, p!.id); }}>
        <p>Im Abgleich liegt schon das Profil <b>„{there.name}“</b> mit {there.entries.length} Einträgen im Tag und {there.pages.length} in Workbooks. Hier ist das Profil <b>„{p!.name}“</b> mit {p!.entries.length} und {p!.pages.length}.</p>
        <p>Gehören beide dir? Dann wird daraus eins, und von beiden Seiten bleibt alles erhalten.</p>
        <p className="hint hint--left">Gehört das andere Profil einer anderen Person, schließ dieses Fenster. Sie braucht ein eigenes GitHub-Konto.</p>
      </Step>
    );
  }
  if (found?.box) return (
    <Step go="Verbinden" wait="Wird geöffnet …" run={async () => { const j = await Y.unlock(found, pass); if (p && p.id !== j.side.profile.id) setJoined(j); else await Y.join(found, j, p?.id); }}>
      <p className="step">Schritt 2 von 2: Kennwort</p>
      <p>Verbunden mit GitHub als <b>{found.login}</b>. Dort liegt schon ein Stand von dir.</p>
      <input type="text" name="username" autoComplete="username" value="ES-zen Abgleich" readOnly hidden />
      <Secrets first fields={[{ label: 'Dein Kennwort für den Abgleich', value: pass, onChange: setPass }]} />
      <p className="hint hint--left">Das hast du auf dem ersten Gerät festgelegt.</p>
    </Step>
  );
  // A412 (Doc A412 V1/V5/V7): Code zum Verbinden erkannt – nur noch das Kennwort
  if (pay && !found) return (
    <Step go="Verbinden" wait="Wird geöffnet …" run={async () => {
      const t = await C.openToken(pay, pass); if (!t) throw new Y.SyncError(C.WRONG_PASS, 'password');
      const f = await Y.look(t); if (!f.box) throw new Y.SyncError('In diesem GitHub-Konto liegt noch kein Abgleich von ES-zen.');
      const j = await Y.unlock(f, pass); if (p && p.id !== j.side.profile.id) { setFound(f); setJoined(j); } else await Y.join(f, j, p?.id);
    }}>
      <p className="took"><Icon name="check" size={18} /> Code zum Verbinden erkannt</p>
      <p>Jetzt nur noch dein Kennwort für den Abgleich – dasselbe wie auf dem anderen Gerät.</p>
      <input type="text" name="username" autoComplete="username" value="ES-zen Abgleich" readOnly hidden />
      <Secrets first fields={[{ label: 'Dein Kennwort für den Abgleich', value: pass, onChange: setPass }]} />
      <button type="button" className="link" onClick={() => setPay('')}>Anderen Weg wählen</button>
    </Step>
  );
  if (found && p) return <><p className="step">Schritt 2 von 2: Kennwort</p><p>Verbunden mit GitHub als <b>{found.login}</b>. Jetzt fehlt nur noch dein Kennwort – damit wird alles verschlüsselt, bevor es dieses Gerät verlässt.</p><NewPassword go="Verschlüsseln und senden" run={(x) => Y.begin(p.id, found, x)} /></>;
  return (
    <>
      <ConnectStart onPay={setPay} />
      <p className="step">Schritt 1 von 2: Verbinden</p>
      <p>Was du einträgst, steht danach auf jedem Gerät, das du verbindest – auch Workbooks und Spielregeln. Es liegt verschlüsselt in einem eigenen, geheimen Gist in deinem GitHub-Konto. Ohne dein Kennwort steht dort nur Zeichensalat.</p>
      {es && <Step go="Schlüssel aus E-Sources nehmen" wait="Wird geprüft …" run={() => check(es)}><p className="hint hint--left">E-Sources ist in diesem Browser schon mit GitHub verbunden. ES-zen legt damit ein eigenes Gist an, getrennt von E-Sources.</p></Step>}
      {es ? <details className="more"><summary>Anderen Schlüssel verwenden</summary><TokenForm value={token} onChange={setToken} run={() => check(token)} /></details> : <TokenForm value={token} onChange={setToken} run={() => check(token)} />}
    </>
  );
}
function TokenForm(props: { value: string; onChange: (t: string) => void; run: () => Promise<void> }) {
  return (
    <Step go="Weiter" wait="Wird geprüft …" run={props.run}>
      <p><b>Schon ein Gerät verbunden?</b> Dort unter „Schlüssel kopieren“ holen und hier einfügen. Zwischen Mac und iPhone geht das über die gemeinsame Zwischenablage.</p>
      <p><b>Noch keins?</b> <a href={Y.tokenPage()} target="_blank" rel="noopener noreferrer">Schlüssel bei GitHub anlegen</a>: ganz unten „Generate token“ tippen und den Schlüssel kopieren. Das Recht „gist“ ist schon angehakt. Ohne Konto: <a href={SIGNUP_URL} target="_blank" rel="noopener noreferrer">kostenlos anlegen</a>.</p>
      <label className="field">Schlüssel von GitHub<input type="password" value={props.value} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="ghp_…" onChange={(e) => props.onChange(e.target.value)} /></label>
    </Step>
  );
}

/** A357 (Enrico 17.12. „Bau da irgendwo einen synchronisieren Button ein“): steht auf allen drei Seiten oben und sagt immer, wie es gerade steht */
export function SyncBar(props: { pid: string; onSetup: () => void }) {
  const st = useSync(props.pid);
  const [fine, setFine] = useState(false);
  const off = st.status === 'off'; const bad = st.status === 'error';
  const go = () => { if (off || st.kind === 'password') { props.onSetup(); return; } if (st.status === 'busy') return; void Y.syncNow(props.pid).finally(() => void lookNow(props.pid, true).catch(() => undefined)).then(() => { if (Y.syncState(props.pid).status !== 'idle') return; setFine(true); window.setTimeout(() => setFine(false), 2000); }); };
  return (
    <div className="syncbar" data-fb="Synchronisieren">
      <button type="button" className={st.status === 'busy' ? 'btn is-busy' : 'btn'} aria-disabled={st.status === 'busy'} onClick={go}><Icon name="sync" size={20} /> Synchronisieren</button>
      <p role="status" className={bad ? 'err' : undefined}>{off ? 'Noch nicht eingerichtet' : st.status === 'busy' ? 'Wird abgeglichen …' : bad ? st.error : fine ? 'Alles auf dem neuesten Stand ✓' : st.at ? `Zuletzt ${when(st.at)}` : 'Noch nicht abgeglichen'}</p>
    </div>
  );
}

/** A412 (Lehre 246): Entfernen vom Home-Bildschirm löscht auf iPhone/iPad den Speicher der App – mit Abgleich kommt alles zurück */
export const REINSTALL_SYNC = 'ES-zen auf dem iPhone oder iPad vom Home-Bildschirm entfernen und neu hinzufügen? Dabei löscht das Gerät alles, was ES-zen dort gespeichert hat. Halte vorher den Schlüssel (oben „Schlüssel kopieren“) und dein Kennwort bereit. Danach im neuen ES-zen „Ich nutze ES-zen schon auf einem anderen Gerät“ – dann ist alles wieder da.';
/** A412: dasselbe ohne Abgleich – vorher sichern */
export const REINSTALL_OFF = 'Entfernst du ES-zen auf iPhone oder iPad vom Home-Bildschirm, löscht das Gerät diesen Speicher mit. Vorher „Als Datei sichern“ – oder den Abgleich einrichten.';

/** A384: Text im Fenster „Abgleich beenden?“, wenn es einen Briefkasten für Freunde gibt */
export const BOX_END = 'Du hast einen Briefkasten für Freunde. „Beenden und Briefkasten löschen“ löscht ihn bei GitHub mit allem, was darin noch nicht abgeholt ist. Nur wählen, wenn du auf keinem anderen Gerät mehr abgleichst. Deine Freunde bleiben verbunden, sehen aber „kann dir noch nichts schicken“, bis du ihnen deinen neuen Antwort-Code zeigst.';

function Connected({ profile: p, st }: { profile: Profile; st: Y.SyncState }) {
  const c = Y.connOf(p.id);
  const [qrOpen, setQrOpen] = useState(false);
  const [pass, setPass] = useState(''); const [said, setSaid] = useState(''); const [sure, setSure] = useState(false); const [round, setRound] = useState(0);
  const say = (t: string) => { setSaid(t); window.setTimeout(() => setSaid(''), 2000); };
  return (
    <>
      <p className="took"><Icon name="check" size={18} /> Verbunden mit GitHub als {c?.login}</p>
      <p role="status">{st.status === 'busy' ? 'Wird abgeglichen …' : st.at ? `Zuletzt abgeglichen ${when(st.at)}${st.from ? ` – mit Änderungen von: ${st.from}` : ''}` : 'Noch nicht abgeglichen'}</p>
      {st.status === 'error' && <p className="err" role="alert">{st.error}</p>}
      {st.kind === 'password' && <Step go="Kennwort übernehmen" wait="Wird geprüft …" run={async () => { await Y.relock(p.id, pass); setPass(''); }}><Secrets fields={[{ label: 'Dein Kennwort für den Abgleich', value: pass, onChange: setPass }]} /></Step>}
      <button type="button" className="btn btn--wide" aria-disabled={st.status === 'busy'} onClick={() => { void Y.syncNow(p.id).finally(() => void lookNow(p.id, true).catch(() => undefined)); }}><Icon name="sync" size={18} /> Jetzt abgleichen</button>
      <p className="hint hint--left">Das passiert auch von selbst: beim Öffnen, kurz nach jeder Änderung und jede Minute. Ändern zwei Geräte gleichzeitig etwas, wird beides zusammengeführt.</p>
      {st.undo && <button type="button" className="btn btn--wide" onClick={() => say(Y.undoSync(p.id) ? 'Der Stand von vorher ist zurück ✓' : 'Es gibt nichts zurückzuholen.')}><Icon name="undo" size={18} /> Stand vor dem letzten Abgleich zurückholen</button>}
      <h3>Nächstes Gerät verbinden</h3>
      <p className="hint hint--left">ES-zen dort öffnen, auf iPhone und iPad über das Symbol, und „Ich nutze ES-zen schon auf einem anderen Gerät“ antippen. Dann den QR-Code hier scannen – ohne Kamera den Verbindungs-Link einfügen. Danach fragt ES-zen nur noch nach deinem Kennwort.</p>
      {c && <ConnectQr conn={c} onOpen={setQrOpen} />}
      <button type="button" className="btn btn--wide" onClick={() => void navigator.clipboard.writeText(c?.token ?? '').then(() => say('Schlüssel kopiert ✓'), () => say('Kopieren geht in diesem Browser nicht.'))}><Icon name="copy" size={18} /> <span>Schlüssel kopieren<small className="soft">Dritter Weg: am neuen Gerät einfügen, dann Kennwort</small></span></button>
      <p className="hint hint--left" role="status">{said}</p>
      {/* A412 (Lehre 246, Enrico 20.12.): Warnung vor dem Entfernen vom Home-Bildschirm; Gast-QR erst nach „Nächstes Gerät verbinden“ */}
      <p className="hint hint--left" role="note" data-fb="Vor dem Entfernen">{REINSTALL_SYNC}</p>
      {!qrOpen && <GuestQr />}
      <details className="more"><summary>Neues Kennwort festlegen</summary><p className="hint hint--left">Das geht auch, wenn du das alte vergessen hast. Deine anderen Geräte fragen danach einmal nach dem neuen.</p><NewPassword key={round} go="Neues Kennwort verwenden" run={async (x) => { await Y.newPassword(p.id, x); setRound(round + 1); say('Neues Kennwort gilt ✓'); }} /></details>
      {sure ? <div className="ask" role="group" aria-label="Abgleich beenden?" data-fb="Abgleich beenden"><p>Auf diesem Gerät bleibt alles stehen, es gleicht nur nicht mehr ab. Das Gist in deinem GitHub-Konto bleibt, bis du es dort löschst.</p>
        {/* A384 (Doc A382, D1): Zurücknehmen des Abgleichs löscht auch den Briefkasten – aber nur auf Wunsch, andere Geräte brauchen ihn vielleicht noch */}
        {hasBox(p.id) && <p className="hint hint--left">{BOX_END}</p>}
        <button type="button" className="btn" autoFocus onClick={() => setSure(false)}>Weiter abgleichen</button><button type="button" className="btn" onClick={() => Y.disconnect(p.id)}>Beenden</button>
        {hasBox(p.id) && <button data-del="" type="button" className="btn" onClick={() => { const t = c?.token; void (t ? dropBox(p.id, t) : Promise.resolve(false)).finally(() => Y.disconnect(p.id)); }}>Beenden und Briefkasten löschen</button>}</div>
        : <button type="button" className="btn btn--wide" onClick={() => setSure(true)}><Icon name="close" size={18} /> Abgleich auf diesem Gerät beenden …</button>}
    </>
  );
}

/** A376: als Gast nur Stand und „Jetzt abgleichen“ – Schlüssel kopieren, Kennwort ändern oder beenden nur am eigenen Gerät */
function GuestConnected({ profile: p, st }: { profile: Profile; st: Y.SyncState }) {
  return (
    <>
      <p className="took"><Icon name="check" size={18} /> Als Gast verbunden mit GitHub als {Y.connOf(p.id)?.login}</p>
      <p role="status">{st.status === 'busy' ? 'Wird abgeglichen …' : st.at ? `Zuletzt abgeglichen ${when(st.at)}` : 'Noch nicht abgeglichen'}</p>
      {st.status === 'error' && <p className="err" role="alert">{st.error}</p>}
      <button type="button" className="btn btn--wide" aria-disabled={st.status === 'busy'} onClick={() => { void Y.syncNow(p.id).finally(() => void lookNow(p.id, true).catch(() => undefined)); }}><Icon name="sync" size={18} /> Jetzt abgleichen</button>
      <p className="hint hint--left">Als Gast geht jede Änderung nach wenigen Sekunden in deinen Abgleich. Schlüssel kopieren, Kennwort ändern und den Abgleich beenden gehen nur an deinem eigenen Gerät.</p>
    </>
  );
}

/** A412 (Doc A412 V1/V5/V7/V8): am neuen Gerät – QR-Code scannen oder Verbindungs-Link einfügen; der Gast-Code wird erkannt und abgelehnt */
function ConnectStart(props: { onPay: (payload: string) => void }) {
  const [live, setLive] = useState(false); const [text, setText] = useState(''); const [msg, setMsg] = useState('');
  const say = (t: string) => { setMsg(t); window.setTimeout(() => setMsg(''), 2000); };
  const take = (t: string) => { const r = C.readConnect(t); if (r.kind === 'connect') props.onPay(r.payload); else say(r.kind === 'guest' ? C.GUEST_NOT_CONNECT : C.NOT_CONNECT); };
  return (
    <section className="connect" aria-label="Mit einem verbundenen Gerät verbinden" data-fb="Neues Gerät verbinden">
      <h3>Schon ein Gerät verbunden?</h3>
      <p className="hint hint--left">Dort im Menü › „Auf allen meinen Geräten“ › „QR-Code zum Verbinden zeigen“. Danach brauchst du hier nur noch dein Kennwort.</p>
      {canLive() && (live
        ? <LiveScan qr onConnect={(x) => { setLive(false); props.onPay(x); }} onCode={() => { setLive(false); say('Das ist ein Strichcode, kein Code zum Verbinden.'); }} onEnd={(m) => { setLive(false); if (m) say(m); }} />
        : <button type="button" className="btn btn--wide" onClick={() => setLive(true)}><Icon name="barcode" size={18} /> <span>QR-Code scannen<small className="soft">Den Code zum Verbinden, nicht den für Gäste</small></span></button>)}
      <form className="connect__paste" noValidate onSubmit={(e) => { e.preventDefault(); take(text); }}>
        <label className="field">{canLive() ? 'Oder: Verbindungs-Link einfügen' : 'Verbindungs-Link einfügen'}<input type="text" value={text} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="https://…#verbinden=…" onChange={(e) => setText(e.target.value)} /></label>
        <button className="btn" aria-disabled={!text.trim()}>Weiter</button>
      </form>
      <p className="hint hint--left" role="status">{msg}</p>
    </section>
  );
}

/** A412 (Doc A412 V3/V4/V7/V8): am verbundenen Gerät – QR-Code zum Verbinden, 60 Sekunden sichtbar, eigener Titel; der Gast-Code ist solange zu */
function ConnectQr(props: { conn: Y.Conn; onOpen: (open: boolean) => void }) {
  const [pay, setPay] = useState(''); const [left, setLeft] = useState(0); const [said, setSaid] = useState('');
  const say = (t: string) => { setSaid(t); window.setTimeout(() => setSaid(''), 2000); };
  const hide = () => { setPay(''); props.onOpen(false); };
  useEffect(() => {
    if (!pay) return undefined;
    const t0 = Date.now(); setLeft(C.CONNECT_MS);
    const id = window.setInterval(() => { const l = C.CONNECT_MS - (Date.now() - t0); if (l <= 0) hide(); else setLeft(l); }, 1000);
    return () => window.clearInterval(id);
  }, [pay]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = async () => { setPay(await C.sealToken(props.conn.secret, props.conn.token)); props.onOpen(true); };
  const link = pay ? C.linkOf(pay) : '';
  return (
    <>
      {pay ? (
        <div className="connectqr" data-fb="QR-Code zum Verbinden">
          <h4>Code zum Verbinden – nur für deine eigenen Geräte</h4>
          <div className="guestqr" role="img" aria-label="QR-Code zum Verbinden eines eigenen Geräts" dangerouslySetInnerHTML={{ __html: qrSvg(link, 200, 'Code zum Verbinden') }} />
          <p className="hint hint--left">Der Schlüssel steht darin nur verschlüsselt. Ohne dein Kennwort kann niemand damit etwas anfangen. Verschwindet in {Math.ceil(left / 1000)} Sekunden.</p>
          <button type="button" className="btn btn--wide" onClick={() => void navigator.clipboard.writeText(link).then(() => say('Verbindungs-Link kopiert ✓'), () => say('Kopieren geht in diesem Browser nicht.'))}><Icon name="copy" size={18} /> <span>Verbindungs-Link kopieren<small className="soft">Für ein Gerät ohne Kamera</small></span></button>
          <button type="button" className="btn btn--wide" onClick={hide}><Icon name="close" size={18} /> Ausblenden</button>
        </div>
      ) : <button type="button" className="btn btn--wide" onClick={() => void show()}><Icon name="barcode" size={18} /> <span>QR-Code zum Verbinden zeigen<small className="soft">Am neuen Gerät in ES-zen scannen, dann nur noch das Kennwort</small></span></button>}
      <p className="hint hint--left" role="status">{said}</p>
    </>
  );
}
