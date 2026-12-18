/**
 * A371 (F-282, N2): Strichcode – ein eigenes Produkt wiederfinden oder ein neues anlegen, auf Wunsch mit den Werten von
 * Open Food Facts. Fotografieren, ein Bild wählen oder die Ziffern eintippen führt zum selben Ergebnis.
 * A382 (Doc A381 KT3): Kamera und Bild lesen auch den QR-Code einer geteilten Kachel und öffnen die Vorschau „Geteilte Kachel“ –
 * ohne Safari, ohne Kopieren, ohne Netz. Übernommen wird nur dort, nach Antippen.
 */
import { type ChangeEvent, type FormEvent, type ReactNode, useRef, useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import { cleanCode, codeProblem, showCode } from '../model/barcode';
import * as D from '../model/data';
import { askOff, OFF_CREDIT, OFF_NAME, type OffFood, offWhy } from '../model/openFood';
import { isGuest } from '../model/keep';
import { artName, artOfFood } from '../model/scanArt';
import { decodeShare, offerShare, QR_BROKEN, QR_FOREIGN, qrShare } from '../model/share';
import { LiveScan } from './LiveScan';
import { canLive } from './scan';
import { Sheet } from './Sheet';

export function CodeSheet(props: { state: D.State; profile: D.Profile; /** A380: ohne = übergeordnet (Essen, Trinken oder Genussmittel) */ cat?: 'essen' | 'trinken'; onBack?: () => void; onClose: () => void;
  /** A380 (SC6): unter dem Treffer – Bereich von Hand wählen */ art?: (f: D.Food) => ReactNode; /** A380: anderer Treffer (Gewohnheits-Kachel) statt „noch kein eigenes Produkt“ */ other?: (code: string) => ReactNode | null;
  /** eigenes Produkt gefunden und gewählt: eintragen */ onEat?: (f: D.Food) => void; /** gefunden: Kachel an oder aus */ onTile: (f: D.Food) => void;
  onEdit: (f: D.Food) => void; /** neu anlegen, mit Werten von Open Food Facts, wenn geholt */ onNew: (code: string, off?: OffFood) => void }) {
  const [typed, setTyped] = useState('');
  const [tried, setTried] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [look, setLook] = useState<{ busy?: 'foto' | 'off'; msg: string }>({ msg: '' });
  const [live, setLive] = useState(false);
  const cam = canLive();
  const shot = useRef<HTMLInputElement>(null);
  const pick = useRef<HTMLInputElement>(null);
  const found = code ? D.foodByCode(props.state, code) : undefined;
  const isTile = found && props.profile.tiles.some((t) => t.ref === found.id);
  const problem = codeProblem(typed);

  const take = (c: string, how: string) => { setCode(c); setTyped(showCode(c)); setTried(false); setLook({ msg: `${how} ${showCode(c)}.` }); };
  /** A382: Kachel aus dem QR-Code – Fenster zu, Vorschau auf */
  const openShare = async (c: string) => {
    const sh = await decodeShare(c);
    if (!sh) { setLook({ msg: QR_BROKEN }); return; }
    props.onClose(); offerShare(sh);
  };
  const chosen = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setCode(null); setLook({ busy: 'foto', msg: 'Wird gelesen …' });
    try {
      const { readCodes } = await import('./scan');
      const list = await readCodes(file);
      if (list.length) { take(list[0]!, list.length > 1 ? `Mehrere Strichcodes im Bild, genommen ist der deutlichste:` : 'Gelesen:'); return; }
      const { readQrFile } = await import('./scan');
      const text = await readQrFile(file);
      if (text) { const q = qrShare(text); if (q !== 'fremd') { await openShare(q); return; } setLook({ msg: QR_FOREIGN }); return; }
      setLook({ msg: 'Im Bild war kein Strichcode zu lesen. Es hilft: nicht zu nah, etwa 25 cm Abstand, damit die Striche scharf sind; gerade halten, ohne Spiegelung, die Striche ganz im Bild. Du kannst die Ziffern auch unten eintippen.' });
    } catch { setLook({ msg: 'Das Bild ließ sich nicht lesen. Du kannst die Ziffern unten eintippen.' }); }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault(); setTried(true);
    const c = cleanCode(typed);
    if (c) take(c, 'Eingegeben:');
  };
  const ask = async () => {
    if (!code || look.busy) return;
    setLook({ busy: 'off', msg: `Frage bei ${OFF_NAME} nach …` });
    const r = await askOff(code);
    if (r.ok) props.onNew(code, r.food);
    else setLook({ msg: offWhy[r.why] });
  };

  return (
    <Sheet place="Strichcode" title="Strichcode" sub={props.cat ? 'Wiederfinden oder neu anlegen' : 'Essen, Trinken oder Genussmittel – wiederfinden oder neu anlegen'} onClose={props.onClose} onBack={props.onBack}>
      <input ref={shot} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void chosen(e)} />
      <input ref={pick} type="file" accept="image/*" hidden onChange={(e) => void chosen(e)} />
      {live ? <LiveScan onShare={(c) => { setLive(false); setLook({ msg: 'Geteilte Kachel erkannt …' }); void openShare(c); }} onCode={(c) => { setLive(false); take(c, 'Gelesen:'); }} onEnd={(m) => { setLive(false); setLook({ msg: m ?? '' }); }} /> : (<>
        {cam && <button type="button" className="shoot" aria-disabled={!!look.busy} onClick={() => { if (look.busy) return; setCode(null); setLook({ msg: '' }); setLive(true); }}><Icon name="barcode" size={26} /><span><b>{code ? 'Anderen Strichcode mit der Kamera lesen' : 'Strichcode mit der Kamera lesen'}</b><small>{isGuest() ? 'Live, ohne Foto, auch QR-Codes geteilter Kacheln. Als Gast: Fragt der Browser, wähle „Nur dieses Mal“, sonst merkt er sich die Freigabe.' : 'Live, ohne Foto – liest von selbst, auch den QR-Code einer geteilten Kachel. Das Bild bleibt auf dem Gerät.'}</small></span></button>}
        <button type="button" className={cam ? 'btn btn--wide' : 'shoot'} aria-busy={look.busy === 'foto'} onClick={() => !look.busy && shot.current?.click()}><Icon name={cam ? 'catPhoto' : 'barcode'} size={cam ? 18 : 26} /> <span>{cam ? '' : <b>{look.busy === 'foto' ? 'Wird gelesen …' : code ? 'Anderen Strichcode fotografieren' : 'Strichcode fotografieren'}</b>}{cam && (look.busy === 'foto' ? 'Wird gelesen …' : 'Strichcode fotografieren')}<small className={cam ? 'soft' : undefined}>Nah heran, die Striche ganz im Bild. Das Foto bleibt auf deinem Gerät und wird nicht gespeichert.</small></span></button>
        <button type="button" className="btn btn--wide" aria-disabled={!!look.busy} onClick={() => !look.busy && pick.current?.click()}><Icon name="image" size={18} /> <span>Bild oder Screenshot wählen<small className="soft">zum Beispiel ein Foto, das du schon gemacht hast, oder ein Bild vom QR-Code einer geteilten Kachel</small></span></button>
      </>)}
      {!live && <p className="looked" role="status">{look.msg}</p>}
      <form noValidate onSubmit={submit}>
        <label className="field">Oder die Ziffern unter den Strichen eintippen<input value={typed} onChange={(e) => { setTyped(e.target.value); setCode(null); }} inputMode="numeric" autoComplete="off" enterKeyHint="go" placeholder="z. B. 4 337256 949842" aria-invalid={tried && !!problem} /></label>
        {tried && problem && <p className="err" role="alert">{problem}</p>}
        {!code && <button className="btn btn--wide"><Icon name="search" size={18} /> Nachsehen</button>}
      </form>
      {code && found && (
        <div className="codehit" role="status">
          <p>Das ist <b data-fb="Strichcode: Produkt">{found.name}</b>{!props.cat ? ` (${artName(artOfFood(found))})` : found.cat !== props.cat ? ` (unter ${found.cat === 'essen' ? 'Essen' : 'Trinken'})` : ''}.</p>
          {props.art?.(found)}
          {props.onEat && <button type="button" className="go" data-fb="Strichcode: eintragen" onClick={() => props.onEat!(found)}>Eintragen</button>}
          <button type="button" className="btn btn--wide" data-fb="Strichcode: Kachel" aria-pressed={!!isTile} onClick={() => props.onTile(found)}><Icon name={isTile ? 'check' : 'plus'} size={18} /> {isTile ? 'Steht als Kachel – antippen nimmt sie weg' : 'Als Kachel zeigen'}</button>
          <button type="button" className="btn btn--wide" data-fb="Strichcode: Produkt ändern" onClick={() => props.onEdit(found)}><Icon name="rename" size={18} /> Produkt ansehen oder ändern</button>
        </div>
      )}
      {code && !found && props.other?.(code)}
      {code && !found && !props.other?.(code) && (
        <div className="codehit" role="status">
          <p>Zu dieser Nummer hast du noch kein eigenes Produkt.</p>
          <button type="button" className="go" aria-busy={look.busy === 'off'} onClick={() => void ask()}>{look.busy === 'off' ? 'Frage nach …' : `Bei ${OFF_NAME} nachsehen`}</button>
          <p className="hint hint--left">Dabei geht nur diese Nummer ins Internet, nichts aus deinem Profil. Die Werte dort tragen Menschen selbst ein. Du vergleichst sie vor dem Speichern mit der Packung.</p>
          <button type="button" className="btn btn--wide" onClick={() => props.onNew(code)}><Icon name="plus" size={18} /> <span>Selbst anlegen<small className="soft">per Foto der Nährwerttabelle oder von Hand</small></span></button>
          <p className="hint hint--left soft">{OFF_CREDIT}</p>
        </div>
      )}
    </Sheet>
  );
}
