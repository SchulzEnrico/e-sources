/** A353 (F-282): Fenster wie die Pads in E-Sources – X oben links, Esc schließt, Fokus kehrt zum Auslöser zurück. */
import { ToTop } from './ToTop';
import { RunBar } from './TrainClock';
import { type ReactNode, useId, useLayoutEffect, useRef } from 'react';
import { Icon } from '../../../src/components/Icon';
import { askFeedback } from './fbTools';
import { GuideButton } from './guideTools';

/**
 * A431 (F-282, beim Prüfen von A430, Lehre 296/297): Öffnet ein Fenster ein anderes (Hilfe → „Was mir guttut“ →
 * „Ärztliche Empfehlungen“, Kachel-Menü → Anpassen …), merkt `rememberFocus` den Knopf, von dem man kam – je Fenster
 * (`data-place`). Kommt man mit Zurück wieder in dieses Fenster, setzt `Sheet` den Fokus auf genau diesen Knopf (nicht
 * aufs X). `forgetFocus` beim Schließen, damit ein später frisch geöffnetes Fenster wieder beim X beginnt.
 */
const backAt = new Map<string, string>();
const labelOf = (e: Element): string => (e.getAttribute('aria-label') ?? e.textContent ?? '').replace(/\s+/g, ' ').trim();
export function rememberFocus(): void {
  const a = document.activeElement;
  const place = a?.closest<HTMLElement>('dialog.sheet[data-place]')?.dataset.place;
  if (a && place) backAt.set(place, labelOf(a));
}
export function forgetFocus(): void { backAt.clear(); }

export function Sheet(props: { title: string; sub?: string; onClose: () => void; onBack?: () => void; foot?: ReactNode; /** A449: feste Leiste unter dem Kopf; ohne Angabe die laufende Trainingsuhr */ bar?: ReactNode; /** Name fürs Feedback, ohne Inhalte */ place?: string; /** A434: wechselt die Ansicht im selben Fenster (Liste → Bogen → Ergebnis), führt Zurück auf den Knopf, aus dem man kam */ view?: string; own?: boolean; /** ohne Fragezeichen: das Hilfe-Fenster selbst */ plain?: boolean; /** breiter, zum Lesen am Rechner */ wide?: boolean; /** A425: Fenster am rechten Rand („Oft genutzt“), auf dem Handy volle Breite */ side?: boolean; /** Knopf im Kopf vor Fragezeichen und Feedback (A377, z. B. „Als Gast“ im Menü) */ head?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const down = useRef(false);
  // A434 (Lehre 296/300): Ansichten im selben Fenster. `trail` = Weg hierher mit dem Knopf, der weiterführte; neue Ansicht → `[data-view-start]` oder der Titel
  const seen = useRef(props.view); const trail = useRef<{ view: string; label: string }[]>([]); const hit = useRef('');
  useLayoutEffect(() => {
    const was = seen.current; const now = props.view; if (was === now) return;
    seen.current = now; const label = hit.current; hit.current = ''; if (!was || !now) { trail.current = []; return; }
    const d = ref.current!; const at = trail.current.findIndex((x) => x.view === now); const want = at >= 0 ? trail.current[at]!.label : '';
    if (at >= 0) trail.current.length = at; else trail.current.push({ view: was, label });
    const back = want ? [...d.querySelectorAll<HTMLElement>('.sheet__body button, .sheet__foot button')].find((e) => labelOf(e) === want) : undefined;
    const to = back ?? d.querySelector<HTMLElement>('[data-view-start]') ?? d.querySelector<HTMLElement>('h2')!;
    if (to.tabIndex < 0) to.tabIndex = -1;
    to.focus({ preventScroll: true }); if (back) back.scrollIntoView({ block: 'nearest' }); else d.querySelector('.sheet__body')?.scrollTo?.({ top: 0 });
  }, [props.view]);
  useLayoutEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    d.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); // z. B. das Rad „Menge“ statt X
    const place = d.dataset.place; const want = place ? backAt.get(place) : undefined; // A431: Zurück aus einem Unterfenster
    if (place && want) {
      backAt.delete(place);
      const t = [...d.querySelectorAll<HTMLElement>('button, a[href], [tabindex]:not([tabindex="-1"])')].find((e) => labelOf(e) === want);
      if (t) { t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'nearest' }); }
    }
    // A427 (Enrico 19:26 „an das x zum Schließen kommt man nicht dran … Am Besten bleibt der Header der Anwendung auch bestehen“): Fenster an der Seite beginnt unter dem Kopf der App
    const top = () => { if (!props.side) return; const h = document.querySelector('.pad__head--main')?.getBoundingClientRect().bottom ?? 0; d.style.setProperty('--top', `${Math.max(0, Math.round(h))}px`); };
    top(); window.addEventListener('resize', top);
    return () => { window.removeEventListener('resize', top); d.close(); };
  }, []);
  return (
    <dialog
      ref={ref}
      className={props.side ? 'sheet sheet--side' : props.wide ? 'sheet sheet--wide' : 'sheet'}
      data-place={props.own ? undefined : (props.place ?? props.title)}
      aria-labelledby={id}
      onCancel={(e) => { if (e.target !== ref.current) return; e.preventDefault(); (props.onBack ?? props.onClose)(); }}
      onPointerDown={(e) => { down.current = e.target === ref.current; }}
      onClickCapture={(e) => { const b = props.view ? (e.target as Element).closest?.('.sheet__body button, .sheet__foot button') : null; if (b) hit.current = labelOf(b); }}
      onClick={(e) => { if (e.target === ref.current && down.current) props.onClose(); }}
    >
      <div className="sheet__in">
        <header className="pad__head">
          <button type="button" className="round" aria-label="Schließen" title="Schließen (Esc)" onClick={props.onClose}><Icon name="close" size={18} /></button>
          {props.onBack && <button type="button" className="round" aria-label="Zurück" title="Zurück" onClick={props.onBack}><Icon name="arrowLeft" size={18} /></button>}
          <div className="pad__title"><h2 id={id}>{props.title}</h2>{props.sub && <p>{props.sub}</p>}</div>
          {props.head}
          {!props.own && !props.plain && <GuideButton />}
          {!props.own && <button type="button" className="round fb-own" aria-label="Feedback geben" title="Feedback geben (Alt/⌥+F)" onClick={askFeedback}><Icon name="feedback" size={18} /></button>}
        </header>
        {props.bar ?? <RunBar />}
        <div className="sheet__body">{props.children}</div>
        <ToTop inSheet />
        {props.foot && <div className="sheet__foot">{props.foot}</div>}
      </div>
    </dialog>
  );
}

/** Auswahl mit Erklärung je Möglichkeit – für alles, was ohne Beispiel jeder anders versteht */
export function Choices<T extends string>(props: { label: string; sub?: string; options: readonly { id: T; name: string; hint: string }[]; value: T | undefined; onChange: (v: T | undefined) => void }) {
  return (
    <fieldset className="choices">
      <legend>{props.label}</legend>
      {props.sub && <p className="hint hint--left">{props.sub}</p>}
      {props.options.map((o) => (
        <button key={o.id} type="button" className="pick" aria-pressed={props.value === o.id} onClick={() => props.onChange(props.value === o.id ? undefined : o.id)}>
          <span>{o.name}<small>{o.hint}</small></span>{props.value === o.id && <Icon name="check" size={18} />}
        </button>
      ))}
    </fieldset>
  );
}

/** Auswahl aus wenigen Möglichkeiten; noch einmal tippen nimmt sie zurück */
export function Chips(props: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <fieldset className="chips chips--even">
      <legend>{props.label}</legend>
      {props.options.map((o) => (
        <button key={o} type="button" className="chip" aria-pressed={props.value === o} onClick={() => props.onChange(props.value === o ? '' : o)}>{o}</button>
      ))}
    </fieldset>
  );
}
