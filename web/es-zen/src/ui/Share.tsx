/**
 * A378 (Doc A378 TL1–TL10): Kacheln teilen. „Teilen“ öffnet das Teilen-Menü des Geräts – eine Kachel als Link mit QR-Code,
 * mehrere oder zu große als Datei; ohne Teilen-Menü „Link kopieren“ bzw. „Datei sichern“. Empfangen immer mit Vorschau.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Icon } from '../../../src/components/Icon';
import { SendToFriends } from './Friends';
import { qrSvg } from '../../../src/workspace/qr';
import * as D from '../model/data';
import { isGuest } from '../model/keep';
import { OFF_CREDIT } from '../model/openFood';
import * as S from '../model/share';
import { update } from '../model/store';
import { type Val, de } from '../model/units';
import { shareOrDownload } from './out';
import { Sheet } from './Sheet';

const said = (set: (s: string) => void, s: string) => { set(s); window.setTimeout(() => set(''), 2000); };
const canLinkShare = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function';

/** Teilen einer oder mehrerer Kacheln (TL1, TL2, TL9, TL10) */
export function ShareSheet(props: { state: D.State; profile: D.Profile; tiles: D.Tile[]; onClose: () => void; onBack?: () => void }) {
  const sh = S.shareOf(props.state, props.tiles);
  const [url, setUrl] = useState('');
  const [msg, setMsg] = useState('');
  const [gave, setGave] = useState('');
  const key = JSON.stringify(sh);
  useEffect(() => { let on = true; void S.encodeShare(sh).then((c) => { if (on) setUrl(S.shareUrl(c)); }); return () => { on = false; }; }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const one = sh.tiles.length === 1;
  const asLink = one && !!url && url.length <= S.LINK_MAX;
  const title = one ? sh.tiles[0]!.name : `${sh.tiles.length} Kacheln`;
  const file = async () => { const how = await shareOrDownload(new Blob([JSON.stringify(sh, null, 1)], { type: 'application/json' }), S.shareFileName(sh)); if (how === 'saved') said(setMsg, 'Datei gesichert ✓'); };
  const link = async () => {
    if (canLinkShare()) { try { await navigator.share({ title: `ES-zen: ${title}`, text: S.SHARE_HOWTO, url }); } catch { /* abgebrochen */ } return; }
    await copy();
  };
  const copy = () => navigator.clipboard.writeText(url).then(() => said(setMsg, 'Link kopiert ✓'), () => said(setMsg, 'Kopieren geht in diesem Browser nicht.'));
  const others = isGuest() ? [] : props.state.profiles.filter((p) => p.id !== props.profile.id);
  if (!sh.tiles.length) return <Sheet place="Kachel teilen" title="Kachel teilen" onClose={props.onClose} onBack={props.onBack}><p>Diese Kachel lässt sich nicht teilen.</p></Sheet>;
  return (
    <Sheet place="Kachel teilen" title={one ? 'Kachel teilen' : 'Kacheln teilen'} sub={title} onClose={props.onClose} onBack={props.onBack}>
      <p className="hint hint--left">Mit geht, was {one ? 'das Produkt' : 'die Produkte'} beschreibt: Name, Nährwerte, Portion, Strichcode, Alkohol, Quelle{sh.foods.some((f) => f.dish) ? ' und Zutaten' : ''}. Nie deine Einträge, dein Name oder dein Profil.</p>
      <p className="hint hint--left sharenote" role="note"><Icon name="lock" size={16} /> {one ? S.SHARE_NOTE : S.SHARE_NOTE_MANY}</p>
      {!url ? <p className="hint hint--left">Wird vorbereitet …</p> : asLink ? (
        <>
          <button type="button" className="btn btn--wide" autoFocus onClick={() => void link()}><Icon name="share" size={18} /> <span>{canLinkShare() ? 'Teilen …' : 'Link kopieren'}<small className="soft">{canLinkShare() ? 'Als Link über Nachrichten, AirDrop, Mail … – mit einem Satz, wie man sie übernimmt' : 'Dieser Browser hat kein Teilen-Menü'}</small></span></button>
          <div className="guestqr" role="img" aria-label={`QR-Code für die Kachel „${title}“`} data-fb="QR-Code der Kachel" dangerouslySetInnerHTML={{ __html: qrSvg(url, 200, `QR-Code: ${title}`) }} />
          <p className="hint hint--left">{S.QR_HOWTO}</p>
          {canLinkShare() && <button type="button" className="btn btn--wide" onClick={() => void copy()}><Icon name="copy" size={18} /> Link kopieren</button>}
        </>
      ) : (
        <>
          {one && <p className="hint hint--left">Diese Kachel ist für einen Link zu groß. Sie geht als kleine Datei; drüben öffnet man sie in ES-zen unter Menü › „Datei laden“.</p>}
          <button type="button" className="btn btn--wide" autoFocus onClick={() => void file()}><Icon name="share" size={18} /> <span>Als Datei teilen …<small className="soft">Drüben in ES-zen: Menü › „Datei laden“</small></span></button>
        </>
      )}
      <p className="took" role="status">{msg}</p>
      <SendToFriends profile={props.profile} share={sh} />
      {others.length > 0 && (
        <>
          <h3>An ein Profil auf diesem Gerät</h3>
          {others.map((p) => <button key={p.id} type="button" className="btn btn--wide" data-fb="An Profil hier geben" onClick={() => { update((s) => S.giveTo(s, p.id, props.tiles)); said(setGave, `Bei „${p.name}“ angelegt ✓`); }}><Icon name="arrowRight" size={18} /> An „{p.name}“ geben</button>)}
          <p className="took" role="status">{gave}</p>
        </>
      )}
    </Sheet>
  );
}

/** TL2: mehrere auf einmal, mit Häkchen; geht als Datei */
export function ManyShareSheet(props: { state: D.State; profile: D.Profile; onClose: () => void; onBack: () => void }) {
  const all = S.shareableTiles(props.state, props.profile);
  const [on, setOn] = useState<string[]>([]);
  const [go, setGo] = useState(false);
  if (go) return <ShareSheet state={props.state} profile={props.profile} tiles={all.filter((t) => on.includes(t.id))} onClose={props.onClose} onBack={() => setGo(false)} />;
  return (
    <Sheet place="Kacheln teilen" title="Kacheln teilen" sub="Mehrere auf einmal" onClose={props.onClose} onBack={props.onBack}
      foot={<button type="button" className="go" aria-disabled={!on.length} onClick={() => on.length && setGo(true)}>{on.length ? `${on.length} teilen …` : 'Kacheln wählen'}</button>}>
      {!all.length ? <p>Teilen lassen sich eigene Produkte, Gerichte und Mischungen unter Essen und Trinken sowie Kacheln mit angepasster Größe. Davon gibt es in diesem Profil noch keine.</p> : (
        <>
          <p className="hint hint--left">Eigene Produkte, Gerichte und Mischungen sowie Kacheln mit angepasster Größe. Befinden, Gewohnheiten und Medikamente lassen sich nie teilen.</p>
          <button type="button" className="link" onClick={() => setOn(on.length === all.length ? [] : all.map((t) => t.id))}>{on.length === all.length ? 'Keine wählen' : 'Alle wählen'}</button>
          {all.map((t) => <label key={t.id} className="check" data-fb="Kachel zum Teilen"><input type="checkbox" checked={on.includes(t.id)} onChange={(e) => setOn(e.target.checked ? [...on, t.id] : on.filter((x) => x !== t.id))} /> <b>{t.name}</b> <span className="soft">{t.cat === 'essen' ? 'Essen' : 'Trinken'}</span></label>)}
        </>
      )}
    </Sheet>
  );
}

const vt = (x: Val | undefined, unit: string) => (x ? `${x.lt ? '< ' : ''}${de(x.v)} ${unit}` : '');
function Values(props: { f: D.Food }) {
  const { f } = props;
  const rows = D.NUTRIENTS.flatMap(([k, name, unit]) => { const t = vt(f.per100?.[k], unit); return t ? [[name, t]] : []; });
  return (
    <>
      {f.dish ? <p className="hint hint--left">Gericht: {f.dish.parts.map((a) => a.name).join(', ')} – für {de(f.dish.makes)} {f.dish.makes === 1 ? 'Portion' : 'Portionen'}</p> : rows.length > 0 && <p className="hint hint--left">Je 100 {f.base}: {rows.map(([n, t]) => `${n} ${t}`).join(' · ')}</p>}
      {(f.code || f.vol || f.extra?.length) && <p className="hint hint--left">{[f.code && `Strichcode ${f.code}`, f.vol && `Alkohol ${vt(f.vol, '% vol')}`, f.extra?.length && `${f.extra.length} weitere Nährwerte`].filter(Boolean).join(' · ')}</p>}
      {f.from === 'off' && <p className="hint hint--left soft">{OFF_CREDIT}</p>}
    </>
  );
}

/** TL6: Vorschau, dann Übernehmen mit Profilwahl; nichts geschieht von selbst. TL9: am fremden Gerät „Als Gast übernehmen“ */
export function ReceiveSheet(props: { state: D.State; share: S.Share; onClose: () => void; onGuest: () => void }) {
  const { state, share } = props;
  const guest = isGuest();
  const profiles = state.profiles;
  const [pid, setPid] = useState<string | null>(guest || profiles.length === 1 ? (profiles[0]?.id ?? null) : null);
  const [pick, setPick] = useState<Record<number, S.Choice>>({});
  const [done, setDone] = useState('');
  // A381 (Enrico 15:09 „In eigenen Kachelpool aufnehmen“): Auf dem iPhone hat die App vom Home-Bildschirm einen eigenen Speicher, getrennt von Safari.
  // Ohne Profil hier: Link kopieren, in der App unter Menü › „Geteilte Kachel einfügen“ – dann kommt die Kachel in den eigenen Pool.
  const link = S.codeFromHash(location.hash) ? location.href : ''; const [copied, setCopied] = useState('');
  // A382 (KT4): großer Knopf und zwei kurze Schritte als Bild; Schritt 1 bekommt nach dem Kopieren seinen Haken
  const toApp = async () => { try { await navigator.clipboard.writeText(link); setCopied('ok'); } catch { setCopied('Kopieren ging nicht. Halte die Adresse oben gedrückt › „Kopieren“ – dann weiter mit Schritt 2.'); } };
  const clashes = pid ? S.clashesOf(state, pid, share) : [];
  const take = () => {
    if (!pid || done) return;
    let took: string[] = [];
    update((s) => { const r = S.takeShare(s, pid, share, pick); took = r.took; return { ...r.state, active: pid }; });
    setDone(took.length ? `Übernommen ✓ ${took.join(', ')}` : 'Nichts übernommen – du behältst deine.');
    window.setTimeout(props.onClose, 1600);
  };
  return (
    <Sheet place="Geteilte Kachel" title={share.tiles.length === 1 ? 'Geteilte Kachel' : `${share.tiles.length} geteilte Kacheln`} sub={share.from ? `von ${share.from.name} – bitte prüfen` : S.CHECK} onClose={props.onClose}>
      <p className="hint hint--left sharenote" role="note"><Icon name="help" size={16} /> Diese Werte kommen {S.CHECK}. Übernommen wird erst, wenn du es antippst – als eigene Kopie.</p>
      {share.tiles.map((t, i) => {
        const f = share.foods.find((x) => x.id === t.ref);
        const c = clashes.find((x) => x.i === i);
        return (
          <div key={i} className="sharecard" data-fb="Geteilte Kachel">
            <h3>{t.name} <span className="soft">{t.cat === 'essen' ? 'Essen' : 'Trinken'}</span></h3>
            {f ? <Values f={f} /> : t.per && <p className="hint hint--left">Größe: {Object.entries(t.per).map(([u, v]) => `${u} = ${de(v)}`).join(', ')}</p>}
            {c && (
              <fieldset className="chips"><legend>{c.kind === 'code' ? `Diesen Strichcode hat schon „${c.with}“` : `Eine Kachel „${c.with}“ gibt es schon`}</legend>
                {(c.kind === 'code' ? [['mine', 'Meins behalten'], ['theirs', 'Geteiltes übernehmen']] : [['new', 'Trotzdem anlegen'], ['skip', 'Nicht anlegen']]).map(([k, n]) => (
                  <button key={k} type="button" className="chip" aria-pressed={(pick[i] ?? (c.kind === 'code' ? 'mine' : 'new')) === k} onClick={() => setPick({ ...pick, [i]: k as S.Choice })}>{n}</button>
                ))}
              </fieldset>
            )}
          </div>
        );
      })}
      {!profiles.length ? (
        <>
          <p className="hint hint--left">Hier gibt es kein Profil. Auf dem iPhone und iPad hat die App vom Home-Bildschirm einen eigenen Speicher, getrennt von Safari.</p>
          {link && <button type="button" className="shoot" autoFocus onClick={() => void toApp()}><Icon name="copy" size={26} /><span><b>{S.TO_APP}</b><small>Für deine ES-zen-App vom Home-Bildschirm – dort kommt die Kachel in deinen Kachelpool</small></span></button>}
          <ol className="steps" aria-label="So geht es weiter">
            <li data-done={copied === 'ok' || undefined}><b>1</b> <span>Link kopieren{copied === 'ok' ? ' ✓' : ''}</span></li>
            <li><b>2</b> <span>ES-zen vom Home-Bildschirm öffnen › „Neue Kachel“ › „Geteilte Kachel einfügen oder scannen“ › „Link einfügen“</span></li>
          </ol>
          {copied && copied !== 'ok' && <p className="took" role="status">{copied}</p>}
          <p className="hint hint--left soft">Noch kein ES-zen auf dem Home-Bildschirm? In Safari „Teilen“ › „Zum Home-Bildschirm“ – oder unten „Als Gast übernehmen“.</p>
        </>
      ) : !guest && profiles.length > 1 && (
        <fieldset className="chips"><legend>In welches Profil?</legend>
          {profiles.map((p) => <button key={p.id} type="button" className="chip" data-fb="Profil wählen" aria-pressed={pid === p.id} onClick={() => setPid(p.id)}>{p.name}</button>)}
        </fieldset>
      )}
      {pid && <button type="button" className="btn btn--wide" autoFocus onClick={take}><Icon name="check" size={18} /> {done || `Übernehmen${!guest && profiles.length > 1 ? ` in „${profiles.find((p) => p.id === pid)?.name}“` : ''}`}</button>}
      <p className="took" role="status">{done}</p>
      {!guest && <button type="button" className="btn btn--wide" onClick={props.onGuest}><Icon name="lock" size={18} /> <span>Als Gast übernehmen<small className="soft">Am fremden Gerät: ins eigene Profil, ohne Spuren hier</small></span></button>}
      <button type="button" className="btn btn--wide btn--quiet" onClick={props.onClose}><Icon name="close" size={18} /> Nicht übernehmen</button>
    </Sheet>
  );
}

/** Link mit `#kachel=…` beim Öffnen und beim Wechsel des Ankers lesen; angebotene Datei aus „Datei laden“ ebenso */
export function useReceived(): [S.Share | null, () => void] {
  const offered = useSyncExternalStore(S.subOffered, S.offeredShare);
  useEffect(() => {
    const read = () => { const c = S.codeFromHash(location.hash); if (c) void S.decodeShare(c).then((sh) => S.offerShare(sh)); };
    read(); window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const clear = () => { S.offerShare(null); if (S.codeFromHash(location.hash)) history.replaceState(null, '', location.pathname + location.search); };
  return [offered, clear];
}
