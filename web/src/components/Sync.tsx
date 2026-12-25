/**
 * F-169 Stufe 2: Dialog „Abgleich zwischen Geräten“ – Einrichten Schritt für Schritt (GitHub-Konto,
 * Schlüssel mit Recht „gist“, Verbinden), danach Zustand, „Jetzt abgleichen“ und „Trennen“.
 * Native <dialog> wie Profil und Hilfe (NF-03): Fokus aufs erste Feld, Esc schließt, Zustand als role=status.
 */
import { uiLocale } from '../workspace/lang';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import { GIST_VERSIONS_TEXT as GV, SYNC_TEXT as S } from '../workspace/terms';
import { GistError, SIGNUP_URL, tokenName, tokenUrl, cleanToken, clearGist, connectGist, fetchVersion, gistAvailable, LOCAL_DEV, listVersions, loadGist, saveGist, type GistVersion } from '../workspace/gist';
import type { Workspace } from '../workspace/types';
import type { Action } from '../workspace/useWorkspace';
import { DeviceRows } from './DeviceDesk';
import { gistOff, gistState, loadDevices, restoreVersion, syncNow, useGistState } from '../workspace/useGistSync';
import { asGuest } from '../workspace/guestMode';
import { GUEST_TEXT } from '../workspace/terms';
import { GuestQr } from './Guest';
import { backdropClose } from '../workspace/backdrop';

const fmt = (ms: number) => new Date(ms).toLocaleString(uiLocale(), { dateStyle: 'short', timeStyle: 'short' });

export function SyncDialog({ ws, dispatch, onClose, onSend, say, onTour, children }: { ws: Workspace; dispatch: (a: Action) => void; onClose: () => void; onSend: () => void; say: (text: string) => void; onTour?: () => void; children?: ReactNode }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const st = useGistState();
  const [cfg, setCfg] = useState(loadGist);
  const [token, setToken] = useState('');
  const [msg, setMsg] = useState('');
  const [checking, setChecking] = useState(false);
  const keyName = tokenName(navigator.userAgent, navigator.maxTouchPoints > 1);

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    d.querySelector<HTMLElement>('input, .sync__main')?.focus();
    return () => (back?.isConnected && back !== document.body ? back : document.querySelector<HTMLElement>('button.tb-gear'))?.focus?.();
  }, []);

  const connect = async () => {
    const t = cleanToken(token);
    if (!t) return setMsg(S.empty);
    setChecking(true);
    setMsg(S.connecting);
    try {
      const c = await connectGist(t);
      saveGist(c);
      setCfg(c);
      setToken('');
      setMsg('');
      await syncNow();
      if (gistState().last === 'pushed') say(S.pushedFirst); // „übernommen“ sagt App selbst an
    } catch (e) {
      setMsg(e instanceof GistError ? e.message : 'Verbinden fehlgeschlagen.');
    } finally {
      setChecking(false);
    }
  };
  const disconnect = () => {
    clearGist();
    gistOff();
    setCfg(null);
    say(S.disconnected);
  };

  // nach dem ersten Senden kennt erst der Speicher die Gist-Id (für „Gist auf GitHub ansehen“)
  useEffect(() => {
    if (st.at) setCfg(loadGist());
  }, [st.at]);

  const state =
    st.status === 'busy' ? S.busy : st.status === 'error' ? st.error ?? '' : st.at ? S.at(fmt(st.at)) : S.never;

  return (
    <dialog
      ref={dlg}
      className="help sync"
      aria-labelledby="sync-title"
      aria-describedby="sync-intro"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      {...backdropClose(onClose)}
    >
      <header className="help__head">
        <button type="button" className="help__x" onClick={onClose} title={S.closeTitle} aria-label={S.closeLabel}>
          <Icon name="close" size={14} />
        </button>
        <h2 id="sync-title">{S.title}</h2>
        {onTour && (
          <button type="button" className="design__tour" onClick={onTour} title={S.tourTitle} aria-label={S.tourLabel}>
            {S.tourBtn}
          </button>
        )}
      </header>
      <div className="help__body sync__body">
        <p id="sync-intro">{S.intro}</p>
        <p className="sync__note">{S.what}</p>
        {!gistAvailable ? (
          <p role="status">{LOCAL_DEV ? S.localDev : S.unavailable}</p>
        ) : cfg ? (
          <>
            <p className="sync__ok">
              <Icon name="check" size={14} /> {S.connected(cfg.login)}
            </p>
            <p role="status" aria-live="polite" className={st.status === 'error' ? 'sync__state sync__err' : 'sync__state'}>
              {state}
            </p>
            <p className="sync__note">{S.how}</p>
            <div className="sync__btns">
              <button type="button" className="sync__main" disabled={st.status === 'busy'} onClick={() => void syncNow()}>
                <Icon name="sync" size={14} /> {S.syncNow}
              </button>
              {/* V304: Schutz vor einem viel kleineren Stand – nur bewusst übernehmen */}
              {st.status === 'error' && (st.error?.startsWith('Nicht übernommen') || st.error?.startsWith('Nicht abgeglichen')) && (
                <button type="button" onClick={() => void syncNow('remote')}>
                  Trotzdem von dort holen
                </button>
              )}
              {/* V332: nur hier vorhandene Notizen/Sheets – bewusst den Stand dieses Geräts senden */}
              {st.status === 'error' && st.error?.startsWith('Nicht abgeglichen') && (
                <button type="button" onClick={() => void syncNow('local')}>
                  Von hier senden
                </button>
              )}
              {cfg.gistId && (
                <a href={`https://gist.github.com/${cfg.gistId}`} target="_blank" rel="noopener noreferrer">
                  {S.view}
                </a>
              )}
              {!asGuest() && (
                <button type="button" onClick={disconnect} title={S.disconnectTitle}>
                  {S.disconnect}
                </button>
              )}
            </div>
            {/* F-278 (V333, Z8): welche Geräte wann gesendet haben */}
            {/* A522 (G10): Geräte mit eigenen Desks, umbenannt wird im Kopf, alte lassen sich hier löschen */}
            {ws.deskOwner && (
              <div className="sync__devices">
                <p className="sync__note">
                  <strong>{S.devices}</strong>
                </p>
                <DeviceRows ws={ws} dispatch={dispatch} say={say} when={(n) => { const d = loadDevices().find((x) => x.name === n); return d ? fmt(d.at) : null; }} />
              </div>
            )}
            {asGuest() ? <p className="sync__note">{GUEST_TEXT.syncNote}</p> : <Versions say={say} />}
            {/* A482 (F-285): in der App steht die Adresse der Online-Fassung genauso */}
            {!asGuest() && <GuestQr />}
          </>
        ) : (
          <>
            <ol className="sync__steps">
              <li>
                {S.step1}{' '}
                <a href={SIGNUP_URL} target="_blank" rel="noopener noreferrer">
                  {S.step1Link}
                </a>
              </li>
              <li>
                {S.step2(keyName)}{' '}
                <a href={tokenUrl(keyName)} target="_blank" rel="noopener noreferrer">
                  {S.step2Link}
                </a>
                <p className="sync__note">{S.nameTaken}</p>
                <p className="sync__note">{S.expiry}</p>
              </li>
              <li>
                {S.step3}
                <form
                  className="sync__form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void connect();
                  }}
                >
                  <label>
                    <span>{S.field}</span>
                    <input type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" spellCheck={false} placeholder="ghp_…" aria-describedby="sync-msg" />
                  </label>
                  <button type="submit" disabled={checking}>
                    {S.connect}
                  </button>
                </form>
                <p id="sync-msg" role="status" aria-live="polite" className="sync__err">
                  {msg}
                </p>
              </li>
            </ol>
            <p className="sync__note sync__privacy">
              <Icon name="catLock" size={14} /> {S.privacy}
            </p>
            <p className="sync__note sync__manual">
              {S.noGithub}{' '}
              <button type="button" onClick={onSend}>
                {S.sendInstead}
              </button>
            </p>
          </>
        )}
      </div>
      {children}
    </dialog>
  );
}

/** V304 (Rettung): frühere Fassungen des Gists – ansehen (Zahl der Notizen) und bewusst laden. */
function Versions({ say }: { say: (t: string) => void }) {
  const [list, setList] = useState<GistVersion[] | null>(null);
  const [sel, setSel] = useState<{ v: GistVersion; notes?: number; at?: string } | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const fmt = (iso: string) => new Date(iso).toLocaleString(uiLocale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const open = async () => {
    const c = loadGist();
    if (!c) return;
    setBusy(true);
    try {
      setList(await listVersions(c));
      setMsg('');
    } catch (e) {
      setMsg(e instanceof GistError ? e.message : GV.listFail);
    } finally {
      setBusy(false);
    }
  };
  const look = async (v: GistVersion) => {
    const c = loadGist();
    if (!c) return;
    setBusy(true);
    setSel({ v });
    try {
      const f = await fetchVersion(c, v.version);
      setSel({ v, notes: (f.workspace.notes ?? []).length, at: f.savedAt });
      setMsg('');
    } catch (e) {
      setMsg(e instanceof GistError ? e.message : GV.oneFail);
    } finally {
      setBusy(false);
    }
  };
  const load = async () => {
    if (!sel) return;
    setBusy(true);
    try {
      const r = await restoreVersion(sel.v.version);
      const t = GV.loaded(fmt(sel.v.at), r.notes);
      setMsg(t);
      say(t);
    } catch (e) {
      setMsg(e instanceof GistError ? e.message : GV.loadFail);
    } finally {
      setBusy(false);
    }
  };
  if (!list)
    return (
      <div className="sync__versions">
        <button type="button" disabled={busy} onClick={() => void open()} title={GV.openHint}>
          {GV.open}
        </button>
        {msg && <p role="status" className="sync__state sync__err">{msg}</p>}
      </div>
    );
  return (
    <div className="sync__versions">
      <p className="sync__note">{GV.intro}</p>
      <ul className="sync__vlist">
        {list.map((v) => (
          <li key={v.version}>
            <button type="button" aria-pressed={sel?.v.version === v.version} disabled={busy} onClick={() => void look(v)}>
              {fmt(v.at)}
              {sel?.v.version === v.version && sel.notes !== undefined ? ` · ${GV.notes(sel.notes)}` : ''}
            </button>
            {/* V304 (Enrico 10:47): „Laden“ am Ort des Geschehens – rechts in der gewählten Zeile, nicht am Ende der Liste */}
            {sel?.v.version === v.version && sel.notes !== undefined && (
              <button type="button" className="sync__main sync__vload" disabled={busy} autoFocus onClick={() => void load()} title={GV.loadHint(fmt(sel.v.at), sel.notes)}>
                {GV.load}
              </button>
            )}
            {sel?.v.version === v.version && msg && <span role="status" className="sync__vmsg">{msg}</span>}
          </li>
        ))}
      </ul>
      <p role="status" aria-live="polite" className="sr-only">{busy ? GV.busy : msg}</p>
    </div>
  );
}
