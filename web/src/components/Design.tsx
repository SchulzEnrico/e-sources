/**
 * F-174: Dialog „Design anpassen“ – Darstellung und Akzentfarbe an einer Stelle statt lose im
 * Einstellungsmenü. Später kommen Farben je Desk, Slot und Portal (F-161, F-162) und Farbregeln
 * (F-163) hinzu. Native <dialog> mit showModal: Fokus bleibt im Dialog, Esc schließt, danach geht
 * der Fokus zurück zum Auslöser (NF-03). Die Tour „Design“ (F-171) läuft in diesem Dialog.
 */
import { Icon } from './Icon';
import { ModeWheel } from './ModeWheel';
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { DialogFoot } from './DialogFoot';
import { type DesignSnap, designChanged } from '../workspace/reset';
import { ACCENTS, type Look, THEMES } from '../workspace/look';
import { helpById } from '../workspace/help';
import { DESIGN_TEXT, DESK_LOOK_TEXT, LANG_TEXT, LOOK_TEXT, TINT_TEXT, WIDTH_TEXT } from '../workspace/terms';
import { UI_LANGS, type UiLang, setUiLang, uiLang } from '../workspace/lang';
import { CONTENT_WIDTHS, type ContentWidth } from '../workspace/contentWidth';
import { backdropClose } from '../workspace/backdrop';
import { FIXED_TEXT } from '../workspace/terms';

interface Props {
  look: Look;
  /** Hinweis bei schwachem Kontrast der Akzentfarbe, sonst leer. */
  warning: string | null;
  onLook: (change: Partial<Look>) => void;
  /** F-161: Name des Desks, für den der Dialog gilt. */
  desk: string;
  /** F-161: Dialog gilt für den Main Desk. */
  main: boolean;
  /** F-161: Zusatz-Desk hat eigene Farben (sonst folgt er dem Main Desk). */
  own: boolean;
  /** F-161: Zusatz-Desk folgt wieder dem Main Desk. */
  onFollowMain: () => void;
  /** F-162: Wie viele Slots und Portale dieses Desks eigene Farben haben. */
  tinted: number;
  /** F-162: alle auf Desk-Farben zurücksetzen. */
  onResetTints: () => void;
  /** F-191: aktueller Stand (Desk-Farben, Slot- und Portalfarben) – der beim Öffnen wird gemerkt. */
  now: DesignSnap;
  /** F-191: „Zurücksetzen“ – Stand beim Öffnen wieder herstellen. */
  onRestore: (snap: DesignSnap) => void;
  onClose: () => void;
  onTour: () => void;
  /** V219: Inhaltsbreite dieses Geräts (Task Desk, Projekt-Ansicht, Pads). */
  width: ContentWidth;
  onWidth: (w: ContentWidth) => void;
  /** Tour, die im Dialog laufen soll (wird hineingereicht, damit sie über dem Dialog liegt). */
  children?: ReactNode;
  /** V313 (F-275): Abschnitt „Dokumentfarben“ (gilt für den Arbeitsstand, nicht je Desk). */
  docColors?: ReactNode;
  /** V313: Sprung vom Dokument-Chip – Fokus auf „Dokumentfarben“ statt auf das erste Rad; Zähler je Sprung. */
  focusDocs?: number;
}


/** V92 (Enrico): Rad = moderne Darstellungen, darunter die alten Systeme einzeln. */
const MODERN = THEMES.filter((t) => t.group === 'Modern');
const RETRO = THEMES.filter((t) => t.group === 'Retro');
export function Design({ look, warning, onLook, desk, main, own, onFollowMain, tinted, onResetTints, now, onRestore, onClose, onTour, width, onWidth, children, docColors, focusDocs }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  const first = useRef<HTMLDivElement>(null); // V83: Rad „Darstellung“ (erstes Bedienelement)
  // F-191: Stand beim Öffnen – „Zurücksetzen“ nur, wenn sich seitdem etwas geändert hat
  const [start] = useState(now);
  const [startWidth] = useState(width);
  // NF-04: vorgewählte Sprache (gilt erst nach „Übernehmen und neu laden“)
  const [langPick, setLangPick] = useState<UiLang>(uiLang);
  const [langGoing, setLangGoing] = useState(false);
  const changed = designChanged(start, now) || width !== startWidth || langPick !== uiLang();

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    if (!focusDocs) first.current?.querySelector<HTMLElement>('.mwheel')?.focus();
    return () => back?.focus?.();
  }, []);
  // V313 (F-275): vom Dokument-Chip – Abschnitt „Dokumentfarben“ zeigen, Fokus auf die erste Farbwahl
  useEffect(() => {
    if (!focusDocs) return;
    const sec = dlg.current?.querySelector<HTMLElement>('[data-doc-colors]');
    sec?.scrollIntoView({ block: 'start' });
    sec?.querySelector<HTMLElement>('[data-dcol][tabindex="0"]')?.focus({ preventScroll: true });
  }, [focusDocs]);

  return (
    <dialog
      ref={dlg}
      id="design"
      className="help design"
      aria-labelledby="design-title"
      aria-describedby="design-intro"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      {...backdropClose(onClose)}
    >
      <header className="help__head">
        <button type="button" className="help__x" onClick={onClose} title={LOOK_TEXT.closeTitle} aria-label={LOOK_TEXT.close}>
          <Icon name="close" size={14} />
        </button>
        <h2 id="design-title">
          {LOOK_TEXT.title} <span className="design__desk">· {DESK_LOOK_TEXT.scope(desk)}</span>
        </h2>
        <button type="button" className="design__tour" onClick={onTour} title={LOOK_TEXT.tourTitle} aria-label={LOOK_TEXT.tour}>
          {FIXED_TEXT.tour}
        </button>
      </header>
      <p id="design-intro" className="help__intro">
        {helpById('design')?.text}
      </p>
      {/* F-161: für welchen Desk die Wahl gilt und ob er dem Main Desk folgt */}
      <p className="design__scope">
        {main ? DESK_LOOK_TEXT.main : own ? DESK_LOOK_TEXT.own(desk) : DESK_LOOK_TEXT.follows(desk)}
        {!main && own && (
          <button type="button" className="design__follow" title={DESK_LOOK_TEXT.followTitle}
            onClick={() => {
              onFollowMain();
              // der Knopf verschwindet – Fokus auf die erste Wahl, damit er nicht verloren geht (NF-03)
              first.current?.querySelector<HTMLElement>('.mwheel')?.focus();
            }}
          >
            {DESK_LOOK_TEXT.follow}
          </button>
        )}
      </p>
      <div className="help__body">
        <section className="design__group design__theme" aria-labelledby="design-theme">
          <h3 id="design-theme" className="help__group">
            {DESIGN_TEXT.theme}
          </h3>
          {/* V92 (Enrico): Rad nur noch Dunkel · Hell · Wie System; die alten Systeme stehen darunter einzeln.
              Ist ein altes System gewählt, steht das Rad zwischen den Rasten auf dessen Namen. */}
          <div ref={first} className="design__wheel">
            <ModeWheel
              label={DESIGN_TEXT.theme}
              value={MODERN.some((t) => t.id === look.theme) ? look.theme : '-'}
              between={MODERN.some((t) => t.id === look.theme) ? undefined : { name: THEMES.find((t) => t.id === look.theme)?.label ?? '', after: MODERN.length - 1 }}
              onChange={(id) => onLook({ theme: id as Look['theme'] })}
              options={MODERN.map((t) => ({ id: t.id, name: t.label }))}
            />
          </div>
        </section>
        <section className="design__group design__oldsys" aria-labelledby="design-retro">
          <h3 id="design-retro" className="help__group">
            {DESIGN_TEXT.retroHead}
          </h3>
          <div className="design__retros" role="radiogroup" aria-labelledby="design-retro">
            {RETRO.map((t) => (
              <label key={t.id} className={`design__retro${look.theme === t.id ? ' is-on' : ''}`}>
                <input type="radio" name="design-retro" checked={look.theme === t.id} onChange={() => onLook({ theme: t.id })} />
                <span>{t.label}</span>
              </label>
            ))}
          </div>
        </section>
        <section className="design__group design__accent" aria-labelledby="design-accent">
          <h3 id="design-accent" className="help__group">
            {DESIGN_TEXT.accent}
          </h3>
          {/* V83 (F-216, U6): Akzentfarbe als Umschalt-Rad, ringsum – Farbpunkt + Name; „Eigene Farbe“ daneben */}
          <span className="design__wheel">
            <ModeWheel
              label={DESIGN_TEXT.accent}
              value={ACCENTS.some((a) => a.hex === look.accent) ? look.accent : '-'}
              between={ACCENTS.some((a) => a.hex === look.accent) ? undefined : { name: DESIGN_TEXT.own, after: 0 }}
              wrap
              onChange={(hex) => onLook({ accent: hex })}
              options={ACCENTS.map((a) => ({ id: a.hex, name: a.name, glyph: <span className="mwheel__dot" style={{ '--swatch': a.hex } as CSSProperties} /> }))}
            />
          </span>
          <label className="look__custom">
            {DESIGN_TEXT.own}
            <input type="color" value={look.accent} onChange={(e) => onLook({ accent: e.target.value })} />
          </label>
          {warning && (
            <p className="look__warn" role="status">
              {warning}
            </p>
          )}
        </section>
        {/* V219 (Enrico: 27"- und 49"-Monitor): Inhaltsbreite als Umschalt-Rad wie Darstellung und Akzentfarbe */}
        <section className="design__group design__width" aria-labelledby="design-width">
          <h3 id="design-width" className="help__group">
            {WIDTH_TEXT.head}
          </h3>
          <span className="design__wheel">
            <ModeWheel
              label={WIDTH_TEXT.wheel}
              value={width}
              onChange={(id) => onWidth(id as ContentWidth)}
              options={CONTENT_WIDTHS.map((w) => ({ id: w, name: WIDTH_TEXT.names[w], hint: WIDTH_TEXT.hints[w] }))}
            />
          </span>
          <p className="design__widthnote" id="design-widthnote">
            {WIDTH_TEXT.note}
          </p>
        </section>
        {/* NF-04 (Doc V231, EN2): Sprache je Gerät. Das Rad wählt nur vor – ein Wechsel lädt neu, darum erst
            „Übernehmen und neu laden“ (kein Neuladen durch versehentliches Scrollen über dem Rad). */}
        <section className="design__group design__lang" aria-labelledby="design-lang">
          <h3 id="design-lang" className="help__group">
            {LANG_TEXT.head}
          </h3>
          <span className="design__wheel">
            <ModeWheel
              label={LANG_TEXT.wheel}
              value={langPick}
              onChange={(id) => setLangPick(id as UiLang)}
              options={UI_LANGS.map((l) => ({ id: l, name: LANG_TEXT.names[l], hint: LANG_TEXT.hints[l] }))}
            />
          </span>
          {langPick !== uiLang() && (
            <p className="design__langgo" role="status">
              <button type="button" className="design__follow" onClick={() => { setLangGoing(true); setUiLang(langPick); }} disabled={langGoing}>
                {langGoing ? LANG_TEXT.reload : LANG_TEXT.apply(LANG_TEXT.names[langPick])}
              </button>
            </p>
          )}
          <p className="design__widthnote">{LANG_TEXT.note}</p>
        </section>
        {docColors}
        {/* F-162: Farben aller Slots und Portale dieses Desks zurücksetzen */}
        <section className="design__group design__tints" aria-labelledby="design-tints">
          <h3 id="design-tints" className="help__group">
            {TINT_TEXT.deskHead}
          </h3>
          <p className="colors__note">
            {tinted ? TINT_TEXT.deskSome(tinted) : TINT_TEXT.deskNone}
            {tinted > 0 && (
              <>
                {' '}
                <button type="button" className="design__follow" onClick={onResetTints}>
                  {TINT_TEXT.resetAll}
                </button>
              </>
            )}
          </p>
        </section>
      </div>
      <DialogFoot
        changed={changed}
        onReset={() => {
          onRestore(start);
          if (width !== startWidth) onWidth(startWidth);
          setLangPick(uiLang());
          dlg.current?.querySelector<HTMLButtonElement>('.dialog-foot__done')?.focus();
        }}
        onDone={onClose}
      />
      {children}
    </dialog>
  );
}
