/**
 * F-221 Bau 2 (V102, FB3–FB6, FB12): Feedback „Schnell erfassen“ – Fenster am Ort des Geschehens (F-214),
 * direkt am Knopf bzw. Menü, das es geöffnet hat. Nur Art + Titel, Ort und Umgebung kommen automatisch mit
 * (nichts aus Notizen oder Seiten). Nach dem Speichern bleibt das Fenster kurz als Meldung am Ort stehen:
 * „gespeichert“ mit Rückgängig und – abschaltbar – „War das Melden einfach?“ 1–5.
 * Native <dialog> (Fokus bleibt drin, Esc schließt, NF-03); vollständig per Tastatur bedienbar.
 */
import { FIXED_TEXT } from '../workspace/terms';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import * as Dr from '../workspace/drafts';
import { DraftMark } from './DraftMark';
import type { FeedbackEnv, FeedbackKind, FeedbackPlace, Workspace } from '../workspace/types';
import { FEEDBACK_KINDS, kindName, mustMissing, mustOf, similarFeedback, type FeedbackText } from '../workspace/feedback';
import type { FeedbackSeverity } from '../workspace/types';
import { FEEDBACK_CARD_TEXT as TC, FEEDBACK_TEXT as T } from '../workspace/terms';
import { ModeWheel } from './ModeWheel';
import * as Pj from '../workspace/projects';
import { personById } from '../workspace/persons';

const APP = 'app';
import { Icon } from './Icon';
import { backdropClose } from '../workspace/backdrop';
import { SpotPick, takeTrail } from './FeedbackSpot';
import { trailText } from '../workspace/feedbackTrail';

export type Anchor = { top: number; left: number; bottom: number; right: number };

/** F-221 (FB4): aus einem ⋮-Menü (Portal, Pad) heraus öffnen – App hört darauf. */
export const FEEDBACK_EVENT = 'esource:feedback';
/** V303: Schlüssel des Entwurfs im Gerätespeicher (workspace/drafts.ts). */
export const FB_DRAFT = 'feedback:quick';

export function askFeedback(kind?: FeedbackKind) {
  // Anker = Knopf des gerade offenen Menüs (Safari fokussiert geklickte Knöpfe nicht)
  const from = document.querySelector('.menu > button[aria-expanded="true"]') ?? document.activeElement;
  window.dispatchEvent(new CustomEvent(FEEDBACK_EVENT, { detail: { from, kind } }));
}

const W = 380; // Breite des Fensters (px)
const GAP = 8;
const SAVED_MS = 8000; // so lange bleibt die Meldung am Ort, wenn nichts mehr bedient wird

/** Platz am Anker: darunter, sonst darüber; waagerecht so, dass es im Fenster bleibt (rein). */
export function placeAt(a: Anchor, h: number, vw: number, vh: number): { top: number; left: number } {
  const left = Math.max(GAP, Math.min(vw - W - GAP, a.right - W));
  const below = a.bottom + GAP;
  const top = below + h <= vh - GAP ? below : Math.max(GAP, a.top - GAP - h);
  return { top: Math.round(top), left: Math.round(left) };
}

export function placeText(place: FeedbackPlace | undefined, env: FeedbackEnv | undefined): string {
  const p = [
    place?.mode,
    place?.view,
    place?.menu,
    place?.spot ? `„${place.spot}“` : undefined,
    place?.desk !== undefined ? place.desk || T.mainDesk : undefined,
  ].filter(Boolean);
  const e = [env?.version, env?.device, env?.browser, env?.screen].filter(Boolean);
  return [p.join(' › '), e.join(' · ')].filter(Boolean).join(' — ') || T.placeNone;
}

export function FeedbackQuick(props: {
  ws: Workspace;
  anchor: Anchor | null;
  place?: FeedbackPlace;
  env?: FeedbackEnv;
  askEase: boolean;
  /** Art beim Öffnen (z. B. aus „Fehler melden …“) */
  kind?: FeedbackKind;
  onSave: (v: { kind: FeedbackKind; title: string; project?: string; to?: string; spot?: string } & Partial<Record<FeedbackText, string>> & { severity?: FeedbackSeverity }) => string | null;
  /** F-225 (V105, P2): Projekt beim Öffnen (Project Desk: das offene Projekt); fehlt = an E-Sources */
  project?: string;
  onUndo: (id: string) => void;
  onEase: (id: string, n: number) => void;
  onNeverAsk: () => void;
  /** Stufe 2 öffnen (Bau 3); fehlt = Knopf ausgeblendet */
  onElaborate?: (id: string) => void;
  /** Bau 4: Cockpit „Feedback“ mit allen Meldungen öffnen */
  onAll?: () => void;
  onClose: () => void;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<FeedbackKind>(props.kind ?? 'bug');
  const kindInit = useRef(true);
  // V303: ungespeicherte Eingaben überleben das Neuladen (Entwurf „feedback:quick“: Art, Titel, Pflichtfelder)
  const kept0 = useRef<{ kind?: FeedbackKind; title?: string; vals?: Record<string, string> } | null>(null);
  if (kept0.current === null) {
    try {
      kept0.current = JSON.parse(Dr.draftOf(FB_DRAFT)?.v ?? '{}');
    } catch {
      kept0.current = {};
    }
  }
  const [restored, setRestored] = useState(() => !!(kept0.current?.title || Object.values(kept0.current?.vals ?? {}).some((x) => x)));
  const [title, setTitle] = useState(kept0.current?.title ?? '');
  // F-225 (P2/P3): Rad „An“ – E-Sources oder ein Projekt, im Projekt die Instanz
  const targets = Pj.reportableProjects(props.ws);
  const [to, setTo] = useState<string>(props.project && Pj.projectById(props.ws, props.project) ? props.project : APP);
  const toProject = to === APP ? undefined : Pj.projectById(props.ws, to);
  const roles = Pj.rolesOf(toProject);
  const [role, setRole] = useState<string>(roles[0]?.id ?? '');
  const roleNow = roles.some((r) => r.id === role) ? role : roles[0]?.id ?? '';
  const [miss, setMiss] = useState(false);
  // V293: Stelle zeigen (wie Erklär-Modus) und die letzten Schritte zum Nachstellen
  const [spot, setSpot] = useState('');
  const [picking, setPicking] = useState(false);
  const pickingRef = useRef(false);
  const [trail] = useState(() => takeTrail());
  const [useTrail, setUseTrail] = useState(true);
  const trailShown = kind === 'bug' && trail.length > 0;
  const stepsOf = () => trailText(trail, { click: T.stepClick, key: T.stepKey, times: T.stepTimes });
  const startPick = () => {
    pickingRef.current = true;
    dlg.current?.close();
    setPicking(true);
  };
  const endPick = (name: string | null) => {
    setPicking(false);
    if (name) setSpot(name);
    const d = dlg.current;
    if (d && !d.open) d.showModal();
    pickingRef.current = false;
    backToSpot.current = true;
  };
  // Regel „Zurück landet beim Auslöser“: nach dem Zeigen Fokus auf „Stelle zeigen“ – erst nach dem Zeichnen,
  // sonst setzt showModal() ihn auf das erste Element (X)
  const backToSpot = useRef(false);
  useEffect(() => {
    if (picking || !backToSpot.current) return;
    backToSpot.current = false;
    requestAnimationFrame(() => dlg.current?.querySelector<HTMLElement>('.fbq__spotbtn')?.focus());
  }, [picking, spot]);
  // V293: Pflichtfelder je Art (feedback.ts MUST) – Werte bleiben beim Wechsel der Art erhalten
  const [vals, setVals] = useState<Partial<Record<FeedbackText | 'severity', string>>>(() => (kept0.current?.vals ?? {}) as Partial<Record<FeedbackText | 'severity', string>>);
  useEffect(() => {
    if (kindInit.current && kept0.current?.kind && !props.kind) setKind(kept0.current.kind);
    kindInit.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (kindInit.current) return;
    const has = title.trim() || Object.values(vals).some((x) => (x ?? '').trim());
    Dr.keepDraft(FB_DRAFT, has ? JSON.stringify({ kind, title, vals }) : '');
  }, [kind, title, vals]);
  const discardDraft = () => (Dr.dropDraft(FB_DRAFT), setRestored(false), setTitle(''), setVals({}));
  const must = mustOf(kind, toProject?.feedbackForm);
  const missing = mustMissing(kind, vals, toProject?.feedbackForm);
  const setVal = (k: FeedbackText | 'severity', v: string) => setVals((o) => ({ ...o, [k]: v }));
  const fieldLabel = (k: FeedbackText) => (k === 'what' ? TC.ph.what[kind] : (TC.ph as Record<string, unknown>)[k] as string);
  const [saved, setSaved] = useState<{ id: string; title: string } | null>(null);
  const [eased, setEased] = useState(false);
  const [undone, setUndone] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const similar = title.trim().length >= 4 ? similarFeedback(props.ws, title) : [];

  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
    titleRef.current?.focus();
  }, []);

  // am Ort: neben den Anker setzen, nach jeder Größenänderung des Fensters neu
  useLayoutEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const h = d.getBoundingClientRect().height || 280;
    const a = props.anchor ?? { top: 56, bottom: 56, left: innerWidth - GAP, right: innerWidth - GAP };
    setPos(placeAt(a, h, innerWidth, innerHeight));
  }, [props.anchor, saved, similar.length, undone]);
  // V293 (Regel „Ein Fenster am Ort bleibt ganz im Bild“): wächst das Fenster (Pflichtfelder, Meldungen, Art
  // gewechselt), wird es neu gesetzt; höher als das Browserfenster rollt es in sich (CSS max-height)
  useEffect(() => {
    const d = dlg.current;
    if (!d || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const a = props.anchor ?? { top: 56, bottom: 56, left: innerWidth - GAP, right: innerWidth - GAP };
      const h = d.getBoundingClientRect().height;
      if (h) setPos((o) => {
        const n = placeAt(a, h, innerWidth, innerHeight);
        return o && o.top === n.top && o.left === n.left ? o : n;
      });
    });
    ro.observe(d);
    return () => ro.disconnect();
  }, [props.anchor]);

  // Meldung am Ort schließt sich von selbst, solange nichts mehr bedient wird
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(props.onClose, SAVED_MS);
    return () => clearTimeout(t);
  }, [saved, eased, undone]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = (then: 'close' | 'elaborate') => {
    const t = title.trim();
    if (!t || missing.length) {
      // V293: Meldung am Feld, Fokus auf das erste leere Pflichtfeld
      setMiss(true);
      if (!t) titleRef.current?.focus();
      else {
        const el = dlg.current?.querySelector<HTMLElement>(`[data-must="${missing[0]}"]`);
        (el?.matches('textarea') ? el : el?.querySelector<HTMLElement>('[role="slider"], [tabindex="0"]'))?.focus();
      }
      return;
    }
    const extra: Partial<Record<FeedbackText, string>> & { severity?: FeedbackSeverity } = {};
    for (const k of must) {
      const v = (vals[k] ?? '').trim();
      if (k === 'severity') extra.severity = v as FeedbackSeverity;
      else extra[k] = v;
    }
    if (trailShown && useTrail && !extra.steps) extra.steps = stepsOf();
    const id = props.onSave({ kind, title: t, ...extra, ...(spot ? { spot } : {}), ...(toProject ? { project: toProject.id, ...(roleNow ? { to: roleNow } : {}) } : {}) });
    if (!id) return;
    if (then === 'elaborate' && props.onElaborate) return props.onElaborate(id);
    setSaved({ id, title: t });
    Dr.dropDraft(FB_DRAFT);
    setRestored(false);
    // Fokus auf die Meldung, damit Rückgängig und 1–5 per Tastatur erreichbar sind
    setTimeout(() => dlg.current?.querySelector<HTMLElement>('.fbq__saved button')?.focus(), 0);
  };

  const onKey = (e: KeyboardEvent) => {
    if (saved) return;
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      save('elaborate');
    } else if (e.key === 'Enter' && e.target === titleRef.current) {
      e.preventDefault();
      save('close');
    }
  };

  const style = (pos ? { top: pos.top, left: pos.left, width: W } : { visibility: 'hidden', width: W }) as CSSProperties;

  return (
    <>
    <dialog
      ref={dlg}
      className="fbq"
      style={style}
      aria-labelledby="fbq-head"
      aria-describedby={saved ? undefined : 'fbq-intro'}
      // V294 (Regel „Ein Schließen-Ereignis schließt nur, was noch zu ist“): das „close“ vom kurzen Zur-Seite-Treten
      // kann in einer gedrosselten Seite erst nach dem Wiederöffnen ankommen – dann ist das Fenster offen und bleibt es
      onClose={(e) => !pickingRef.current && !e.currentTarget.open && props.onClose()}
      onKeyDown={onKey}
      {...backdropClose(props.onClose)}
    >
      <header className="fbq__head">
        <button type="button" className="help__x" onClick={props.onClose} title={T.closeEsc} aria-label={T.close}>
          ×
        </button>
        <Icon name="feedback" size={16} />
        <h2 id="fbq-head">{T.head}</h2>
      </header>
      {!saved ? (
        <div className="fbq__body">
          {restored && <DraftMark onDiscard={discardDraft} />}
          <p id="fbq-intro" className="fbq__intro">{T.intro}</p>
          <div className="fbq__kind">
            <span className="fbq__label" id="fbq-kind">{T.kindLabel}</span>
            <ModeWheel
              label={T.kindLabel}
              options={FEEDBACK_KINDS.map((k) => ({ id: k, name: toProject ? kindName(toProject.feedbackForm, k, T.kinds) : T.kinds[k], hint: T.kindHints[k] }))}
              value={kind}
              onChange={(id) => setKind(id as FeedbackKind)}
            />
            <span className="fbq__hint">{T.kindHints[kind]}</span>
          </div>
          {(targets.length > 0 || toProject) && (
            <div className="fbq__kind fbq__to">
              <span className="fbq__label">{T.toLabel}</span>
              <ModeWheel
                label={T.toLabel}
                options={[{ id: APP, name: T.toApp, hint: T.toAppHint }, ...targets.map((p) => ({ id: p.id, name: p.name, hint: T.toProjectHint }))]}
                value={to}
                onChange={setTo}
              />
              {toProject && (
                <>
                  <span className="fbq__label">{T.roleLabel}</span>
                  <ModeWheel
                    label={T.roleLabel}
                    options={roles.map((r) => ({ id: r.id, name: r.name, hint: personById(props.ws, r.person)?.name ?? T.roleNobody }))}
                    value={roleNow}
                    onChange={setRole}
                  />
                </>
              )}
              <span className="fbq__hint">{toProject ? T.toRoleHint(personById(props.ws, roles.find((r) => r.id === roleNow)?.person)?.name) : T.toAppHint}</span>
            </div>
          )}
          <label className="fbq__title">
            <span className="fbq__label">{T.mustMark(T.titleLabel)}</span>
            <input
              ref={titleRef}
              type="text"
              value={title}
              maxLength={200}
              placeholder={T.titlePh[kind]}
              aria-required="true"
              aria-invalid={miss && !title.trim() ? true : undefined}
              aria-describedby={miss && !title.trim() ? 'fbq-miss' : undefined}
              onChange={(e) => {
                setTitle(e.target.value);
                if (e.target.value.trim()) setMiss(false);
              }}
            />
          </label>
          {miss && !title.trim() && (
            <p id="fbq-miss" className="fbq__miss" role="alert">
              {T.titleMissing}
            </p>
          )}
          {/* V293: Pflichtfelder je Art – ohne sie lässt sich eine Meldung nicht bearbeiten */}
          {must.map((k) => {
            const bad = miss && missing.includes(k);
            if (k === 'severity') {
              return (
                <div key={k} className="fbq__kind fbq__must" data-must="severity">
                  <span className="fbq__label" id="fbq-sev">
                    {T.mustMark(TC.sevLabel)}
                  </span>
                  <ModeWheel
                    label={T.mustMark(TC.sevLabel)}
                    options={[{ id: '', name: TC.sevNone, hint: TC.sevHints[''] }, ...(['minor', 'hinders', 'blocks'] as const).map((v) => ({ id: v, name: TC.sevs[v], hint: TC.sevHints[v] }))]}
                    value={vals.severity ?? ''}
                    onChange={(id) => setVal('severity', id)}
                  />
                  {bad && (
                    <p className="fbq__miss" role="alert">
                      {T.mustMissing(TC.sevLabel)}
                    </p>
                  )}
                </div>
              );
            }
            const lab = fieldLabel(k);
            return (
              <label key={k} className="fbq__title fbq__must">
                <span className="fbq__label">{T.mustMark(lab)}</span>
                <textarea
                  data-must={k}
                  rows={2}
                  maxLength={2000}
                  value={vals[k] ?? ''}
                  required
                  aria-required="true"
                  aria-invalid={bad ? true : undefined}
                  aria-describedby={bad ? `fbq-miss-${k}` : undefined}
                  onChange={(e) => setVal(k, e.target.value)}
                />
                {bad && (
                  <span id={`fbq-miss-${k}`} className="fbq__miss" role="alert">
                    {T.mustMissing(lab)}
                  </span>
                )}
              </label>
            );
          })}
          {similar.length > 0 && (
            <div className="fbq__similar" role="status">
              <span>{T.similar}</span>
              <ul>
                {similar.map((f) => (
                  <li key={f.id}>
                    {T.kinds[f.kind]}: „{f.title}“
                  </li>
                ))}
              </ul>
            </div>
          )}
          {/* V293: Stelle zeigen – wie im Erklär-Modus anklicken, nichts wird ausgelöst */}
          <div className="fbq__spot">
            <span className="fbq__label">{T.spotLabel}</span>
            <span className="fbq__where">{spot ? `„${spot}“` : T.spotNone}</span>
            <span className="fbq__spotacts">
              <button type="button" className="fbq__spotbtn" onClick={startPick} title={T.spotTip}>
                {spot ? T.spotAgain : T.spotBtn}
              </button>
              {spot && (
                <button type="button" onClick={() => setSpot('')}>
                  {T.spotRemove}
                </button>
              )}
            </span>
          </div>
          {trailShown && (
            <div className="fbq__trail">
              <label className="fbq__trailuse">
                <input type="checkbox" checked={useTrail} onChange={(e) => setUseTrail(e.target.checked)} /> {T.stepsUse}
              </label>
              <span className="fbq__label">{T.stepsLabel}</span>
              <ol className="fbq__steps" aria-label={T.stepsLabel}>
                {trail.map((st, i) => (
                  <li key={i}>
                    {st.k === 'click' ? T.stepClick(st.name, st.where) : T.stepKey(st.name)}
                    {st.n && st.n > 1 ? ` ${T.stepTimes(st.n)}` : ''}
                  </li>
                ))}
              </ol>
              <span className="fbq__hint">{T.stepsHint}</span>
            </div>
          )}
          <div className="fbq__place">
            <span className="fbq__label">{T.placeLabel}</span>
            <span className="fbq__where">{placeText(props.place, props.env)}</span>
            <span className="fbq__privacy">{T.placePrivacy}</span>
          </div>
          <div className="fbq__foot">
            {props.onAll && (
              <button type="button" className="fbq__all" onClick={props.onAll} title={T.allTip}>
                {T.all}
              </button>
            )}
            <button type="button" className="fbq__cancel" onClick={props.onClose}>
              {T.cancel}
            </button>
            {props.onElaborate && (
              <button type="button" onClick={() => save('elaborate')} title={T.elaborateTip}>
                {T.elaborate}
              </button>
            )}
            <button type="button" className="fbq__save" onClick={() => save('close')} title={T.saveTip}>
              {T.save}
            </button>
          </div>
        </div>
      ) : (
        <div className="fbq__body fbq__saved" role="status" aria-live="polite">
          {undone ? (
            <p>{T.undone}</p>
          ) : (
            <>
              <p>
                <Icon name="check" size={14} /> {T.saved(saved.title)}{' '}
                <button
                  type="button"
                  className="fbq__undo"
                  onClick={() => {
                    props.onUndo(saved.id);
                    setUndone(true);
                  }}
                >
                  {T.undo}
                </button>
              </p>
              {props.askEase && !eased && (
                <fieldset className="fbq__ease">
                  <legend>{T.easeQ}</legend>
                  <div className="fbq__easeRow">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-label={FIXED_TEXT.ofFive(n)}
                        onClick={() => {
                          props.onEase(saved.id, n);
                          setEased(true);
                        }}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <span className="fbq__hint">{T.easeScale}</span>
                  <button
                    type="button"
                    className="fbq__never"
                    onClick={() => {
                      props.onNeverAsk();
                      setEased(true);
                    }}
                  >
                    {T.easeNever}
                  </button>
                </fieldset>
              )}
              {eased && <p>{T.easeThanks}</p>}
              {props.onAll && (
                <p>
                  <button type="button" className="fbq__all" onClick={props.onAll} title={T.allTip}>
                    {T.all}
                  </button>
                </p>
              )}
            </>
          )}
        </div>
      )}
    </dialog>
    {picking && <SpotPick onPick={(n) => endPick(n)} onCancel={() => endPick(null)} />}
    </>
  );
}

/** FB5/FB6: Ort aus der Oberfläche – Namen der umgebenden Fenster/Bereiche (aria-label), keine Inhalte. */
export function domPlace(from: Element | null): { view?: string; menu?: string } {
  const labels: string[] = [];
  let menu: string | undefined;
  for (let el: Element | null = from; el && el !== document.body; el = el.parentElement) {
    const role = el.getAttribute('role');
    if (!menu && (role === 'menu' || el.classList.contains('menu'))) menu = el.getAttribute('aria-label') ?? undefined;
    const isArea = el.tagName === 'DIALOG' || el.tagName === 'SECTION' || el.tagName === 'ASIDE' || role === 'dialog' || role === 'region' || role === 'tabpanel';
    const name = isArea ? el.getAttribute('aria-label') ?? labelOf(el) : null;
    if (name && !labels.includes(name)) labels.unshift(name.slice(0, 60));
  }
  if (!menu) {
    const open = document.querySelector('[role="menu"]:not([hidden])');
    if (open) menu = open.getAttribute('aria-label') ?? undefined;
  }
  return { ...(labels.length ? { view: labels.slice(-2).join(' › ') } : {}), ...(menu ? { menu } : {}) };
}

function labelOf(el: Element): string | null {
  const by = el.getAttribute('aria-labelledby');
  if (!by) return null;
  const t = by
    .split(/\s+/)
    .map((id) => document.getElementById(id)?.textContent?.trim())
    .filter(Boolean)
    .join(' ');
  return t || null;
}

/** Ansicht im Hauptbereich: erster sichtbarer Bereich, benannt über aria-label bzw. seine erste Überschrift. */
export function mainView(main: Element | null): string | undefined {
  if (!main) return undefined;
  for (const el of main.querySelectorAll('[role="region"], section, aside')) {
    const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 40 || getComputedStyle(el).visibility === 'hidden') continue;
    const name = el.getAttribute('aria-label') ?? el.querySelector('h1, h2, h3')?.textContent?.trim();
    if (name) return name.slice(0, 60);
  }
  return undefined;
}
