/**
 * F-221 Bau 3 (V103, FB3/FB7/FB9/FB11, NF-08): Feedback „Ausarbeiten“ – Kartenfenster wie die Kanban-Karte
 * (S1, Trello): mittig, Hintergrund abgedunkelt, Esc/✕/Klick daneben schließt. Problemstellung nach Enricos
 * Vorlage in Gruppen (Anlass & Kontext · Lösungsansatz · Relevanz · Hypothesen · Bezüge · Bilder · Vermerke),
 * je Art nur die passenden Felder vorn („Alle Felder zeigen“), „Noch offen: …“ springt zum Feld.
 * Felder speichern beim Verlassen (und beim Schließen), „Gespeichert.“ steht am Feld (F-214).
 * Native <dialog> (Fokus bleibt drin, NF-03), vollständig per Tastatur bedienbar.
 */
import { uiLocale } from '../workspace/lang';
import { type ClipboardEvent, type Dispatch, useEffect, useRef, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { Feedback, FeedbackFieldDef, FeedbackKind, FeedbackSeverity, FeedbackState, Workspace } from '../workspace/types';
import * as Fb from '../workspace/feedback';
import * as Ps from '../workspace/persons';
import * as Pj from '../workspace/projects';
import * as Rk from '../workspace/risks';
import { noteById } from '../workspace/notes';
import { openSteer } from './ProjectSteer';
import { openDecision, prepareNames } from './ProjectDecisions';
import * as Dc from '../workspace/decisions';
import * as Pr from '../workspace/prepare';
import { getPic, putPic, shrinkImage } from '../workspace/imageStore';
import { isImageFile, withHeic } from '../workspace/heic';
import { newId } from '../workspace/workspace';
import { DECISION_TEXT as DT, FEEDBACK_CARD_TEXT as C, FEEDBACK_TEXT as T, PROJECT_FEEDBACK_TEXT as PF, STEER_TEXT as ST } from '../workspace/terms';
import { FEEDBACK_LABEL_TEXT } from '../workspace/terms';

/** F-225 (V106): „keine Auswahl“ im Rad eines eigenen Auswahl-Felds */
const NONE = '__none';
import { ModeWheel } from './ModeWheel';
import { Icon } from './Icon';
import { CrmFields } from './CrmView';
import { placeText } from './FeedbackQuick';
import { SpotFlash, findSpot } from './FeedbackSpot';
import { backdropClose } from '../workspace/backdrop';

type Field = Fb.FeedbackText;

/**
 * V103 (Enrico): Bezüge, Vermerke zur Weiterverarbeitung, „Behoben in“ und „Vermerk hinzufügen“ sind nur für
 * die Bearbeitung (unsere Seite) – Anwender sehen sie nicht. Schalter „Bearbeitung“ im Cockpit, je Gerät.
 */
const TRIAGE_KEY = 'esource.feedback.triage';
export function loadTriage(): boolean {
  try {
    return localStorage.getItem(TRIAGE_KEY) === '1';
  } catch {
    return false;
  }
}
export function saveTriage(on: boolean) {
  try {
    if (on) localStorage.setItem(TRIAGE_KEY, '1');
    else localStorage.removeItem(TRIAGE_KEY);
  } catch {
    /* privat/gesperrt: bleibt aus */
  }
}
type Group = keyof typeof C.groups;

/** Felder je Gruppe in der Reihenfolge der Problemstellung. */
const GROUPS: { g: Group; fields: Field[] }[] = [
  { g: 'context', fields: ['what', 'steps', 'expected', 'actual', 'affected'] },
  { g: 'solution', fields: ['goals', 'nonGoals', 'workaround'] },
  { g: 'relevance', fields: ['impact'] },
  { g: 'guess', fields: ['guess'] },
  { g: 'marks', fields: ['open', 'decision'] },
];

/** FB3: Was je Art vorn steht (der Rest unter „Alle Felder zeigen“). */
export const SHOWN: Record<FeedbackKind, readonly Field[]> = {
  bug: ['what', 'steps', 'expected', 'actual', 'affected', 'workaround', 'impact', 'guess', 'open', 'decision'],
  wish: ['what', 'affected', 'goals', 'nonGoals', 'workaround', 'impact', 'open', 'decision'],
  question: ['what', 'affected', 'guess', 'open', 'decision'],
  praise: ['what'],
};

const SEV_IDS = ['none', 'minor', 'hinders', 'blocks'] as const;
const fieldId = (id: string, k: string) => `fbc-${id}-${k}`;
const when = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString(uiLocale())} ${d.toLocaleTimeString(uiLocale(), { hour: '2-digit', minute: '2-digit' })}`;
};
/** Spur: „new → dropped: Grund“ in Klartext */
const stateLine = (t: string) => t.replace(/\b(new|seen|planned|done|dropped)\b/g, (s) => C.states[s] ?? s);

/** V148: Bilder verkleinern und ablegen (Board-Fenster und Blatt der Problemstellung); `pics` = neue Liste, `msg` = Hinweis. */
export async function storePics(have: string[], files: Blob[]): Promise<{ pics?: string[]; msg: string }> {
  const room = Fb.PICS_MAX - have.length;
  if (room <= 0) return { msg: C.picsFull(Fb.PICS_MAX) };
  const refs: string[] = [];
  for (const file of files.filter(isImageFile).slice(0, room)) {
    const sm = await shrinkImage(file);
    if (!sm) continue;
    const pid = newId();
    if (await putPic({ id: pid, blob: sm.blob, mime: sm.mime, w: sm.w, h: sm.h, at: Date.now() })) refs.push(pid);
  }
  if (!refs.length) return { msg: C.picsFailed };
  return { pics: [...have, ...refs], msg: files.length > room ? C.picsFull(Fb.PICS_MAX) : '' };
}

export function Thumb({ picRef, n, onRemove }: { picRef: string; n: number; onRemove: () => void }) {
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    let u: string | null = null;
    void getPic(picRef).then((p) => {
      if (!live) return;
      u = p ? URL.createObjectURL(p.blob) : null;
      setUrl(u);
    });
    return () => {
      live = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [picRef]);
  return (
    <li className="fbc__pic">
      {url ? (
        <a href={url} target="_blank" rel="noreferrer" title={C.picAlt(n)}>
          <img src={url} alt={C.picAlt(n)} />
        </a>
      ) : (
        <span className="fbc__picMissing">{url === null ? C.picMissing : '…'}</span>
      )}
      <button type="button" className="fbc__picX" onClick={onRemove} aria-label={C.picRemove(n)} title={C.picRemove(n)}>
        <Icon name="close" size={11} />
      </button>
    </li>
  );
}

/** V149: „Vermerk hinzufügen“ – im Board-Fenster und auf dem Blatt der Problemstellung gleich (NF-08). */
export function MarkAdd({ f, ws, dispatch, inputId, saved, onSaved }: { f: Feedback; ws: Workspace; dispatch: (a: Action) => void; inputId: string; saved?: boolean; onSaved: () => void }) {
  const [kind, setKind] = useState<'note' | 'decision' | 'ref'>('note');
  const [text, setText] = useState('');
  const add = () => {
    if (!text.trim()) return document.getElementById(inputId)?.focus();
    dispatch({ type: 'fbMark', id: f.id, kind, text, by: ws.profile?.name || undefined });
    setText('');
    onSaved();
  };
  return (
    <div className="fbc__mark">
      <span className="fbq__label">
        {C.markLabel}
        {saved && <span className="fbc__saved" role="status"> · {C.saved}</span>}
      </span>
      <div className="fbc__markRow">
        <ModeWheel label={C.markLabel} options={(['note', 'decision', 'ref'] as const).map((k) => ({ id: k, name: C.markKinds[k] }))} value={kind} onChange={(k) => setKind(k as typeof kind)} />
        <input id={inputId} type="text" value={text} placeholder={C.markPh} aria-label={C.markLabel} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} />
        <button type="button" onClick={add}>
          {C.markAdd}
        </button>
      </div>
    </div>
  );
}

/** V149: Spur der Meldung (neueste oben) – im Board-Fenster und auf dem Blatt gleich. */
export function MarkTrail({ f, label = true }: { f: Feedback; label?: boolean }) {
  return (
    <div className="fbc__trail">
      {label && <span className="fbq__label">{C.trail}</span>}
      {f.marks?.length ? (
        <ol>
          {[...f.marks].reverse().map((m, i) => (
            <li key={`${m.at}-${i}`}>
              <time dateTime={m.at}>{when(m.at)}</time> · <b>{C.trailKinds[m.kind]}</b>: {m.kind === 'state' ? stateLine(m.text) : m.text}
              {m.by ? ` (${m.by})` : ''}
            </li>
          ))}
        </ol>
      ) : (
        <span className="fbq__hint">{C.trailEmpty}</span>
      )}
    </div>
  );
}

export function FeedbackCard(props: {
  ws: Workspace;
  dispatch: Dispatch<Action>;
  id: string;
  onClose: () => void;
  /** andere Karte öffnen (verknüpfte Meldung) */
  onOpen?: (id: string) => void;
  /** Löschen – der Aufrufer zeigt „gelöscht“ mit Rückgängig am Ort */
  onRemove?: (id: string) => void;
  /** Bearbeitung (unsere Seite): Bezüge, Vermerke, „Behoben in“; fehlt = aus Gerätespeicher */
  triage?: boolean;
}) {
  const { ws, dispatch, id } = props;
  const f = Fb.feedbackById(ws, id);
  const dlg = useRef<HTMLDialogElement>(null);
  const draft = useRef<Partial<Record<Field, string>>>({});
  const [all, setAll] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [dropping, setDropping] = useState(false);
  const [dropWhy, setDropWhy] = useState('');
  const [dropMiss, setDropMiss] = useState(false);
  const [refsBad, setRefsBad] = useState('');
  const [picMsg, setPicMsg] = useState('');
  // V107 (F-225 P8, R7): „Wird zu …“ – Meldung am Ort mit Rückgängig
  const [become, setBecome] = useState<{ text: string; undo?: Rk.BecomeUndo; dcUndo?: Pr.DecisionBecomeUndo } | null>(null);
  const by = ws.profile?.name || undefined;
  // V105 (F-224): ohne Befugnis „Feedback bearbeiten“ nie Bearbeitung
  const triage = (props.triage ?? loadTriage()) && Ps.canTriage(ws);
  const timer = useRef(0);
  // V294: „Stelle zeigen“ rückwärts – Karte tritt kurz zur Seite, die gemeldete Stelle leuchtet auf
  const [flash, setFlash] = useState<Element | null>(null);
  const [spotMsg, setSpotMsg] = useState('');

  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
    d?.querySelector<HTMLElement>('.fbc__titleIn')?.focus();
    return () => window.clearTimeout(timer.current);
  }, []);
  // andere Karte (verknüpfte Meldung) im selben Fenster: Entwürfe der alten Karte sichern
  const shownId = useRef(id);
  useEffect(() => {
    if (shownId.current === id) return;
    draft.current = {};
    shownId.current = id;
    dlg.current?.querySelector<HTMLElement>('.fbc__titleIn')?.focus();
  }, [id]);

  if (!f) return null;

  const said = (k: string) => {
    setSavedAt(k);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSavedAt(null), 2200);
  };
  const edit = (patch: Fb.FeedbackPatch, k: string) => {
    dispatch({ type: 'fbEdit', id, patch });
    said(k);
  };
  const commit = (k: Field) => {
    const v = draft.current[k];
    if (v === undefined) return;
    delete draft.current[k];
    if (v.trim() === (f[k] ?? '')) return;
    edit({ [k]: v }, k);
  };
  const finish = () => {
    const patch: Fb.FeedbackPatch = {};
    for (const [k, v] of Object.entries(draft.current)) if (v !== undefined && v.trim() !== (f[k as Field] ?? '')) patch[k as Field] = v;
    draft.current = {};
    if (Object.keys(patch).length) dispatch({ type: 'fbEdit', id, patch });
    props.onClose();
  };

  // F-225 (V105, P4): Projektmeldung – Formular des Projekts (Felder aus, Pflicht)
  const proj = f.project ? Pj.projectById(ws, f.project) : undefined;
  const form = proj ? Fb.formOf(proj.feedbackForm) : undefined;
  const role = proj ? Pj.roleOf(proj, f.to) : undefined;
  const kn = (k: FeedbackKind) => (proj ? Fb.kindName(proj.feedbackForm, k, T.kinds) : T.kinds[k]);
  const missing = Fb.missingOf(f, form);
  const label = (k: Field | 'severity') => FEEDBACK_LABEL_TEXT.field[k];
  // V294: Pflichtfelder tragen * wie beim schnellen Erfassen (Regel „Pflicht sieht überall gleich aus“)
  const must = (k: Field | 'severity') => Fb.isMust(f.kind, k, form);
  const mustLabel = (k: Field | 'severity', text = label(k)) => (must(k) ? T.mustMark(text) : text);
  const jump = (k: Field | 'severity') => {
    if (k !== 'severity' && !SHOWN[f.kind].includes(k)) setAll(true);
    window.setTimeout(() => document.getElementById(fieldId(id, k))?.focus(), 0);
  };
  const shown = (k: Field) => !form?.off.includes(k) && (all || SHOWN[f.kind].includes(k) || !!f[k] || !!form?.required.includes(k));

  // F-225 (V106, P4): eigene Felder des Projekts – speichern beim Verlassen bzw. sofort (Datum, Auswahl, Ja/Nein)
  const custom = proj ? Fb.customOf(proj.feedbackForm) : [];
  const missCustom = proj ? Fb.missingCustom(f, proj.feedbackForm) : [];
  const setExtra = (cid: string, v: string | number | boolean | null) => edit({ extra: { [cid]: v } }, `x-${cid}`);
  const customField = (c: FeedbackFieldDef) => {
    const v = f.extra?.[c.id];
    const fid = fieldId(id, `x-${c.id}`);
    const head = (
      <span className="fbq__label">
        {c.name}
        {c.required && <span className="fbc__req" title={PF.requiredHint}> *</span>}
        {savedAt === `x-${c.id}` && <span className="fbc__saved" role="status"> · {C.saved}</span>}
      </span>
    );
    if (c.type === 'bool')
      return (
        <label key={`${id}-${c.id}`} className="fbc__field fbc__bool">
          <input id={fid} type="checkbox" checked={v === true} onChange={(e) => setExtra(c.id, e.target.checked ? true : null)} />
          {head}
        </label>
      );
    if (c.type === 'choice')
      return (
        <div key={`${id}-${c.id}`} className="fbc__field">
          {head}
          <span id={fid} tabIndex={-1}>
            <ModeWheel
              label={c.name}
              options={[{ id: NONE, name: PF.choiceNone }, ...(c.options ?? []).map((o) => ({ id: o, name: o }))]}
              value={typeof v === 'string' && c.options?.includes(v) ? v : NONE}
              onChange={(o) => setExtra(c.id, o === NONE ? null : o)}
            />
          </span>
        </div>
      );
    if (c.type === 'date')
      return (
        <label key={`${id}-${c.id}`} className="fbc__field">
          {head}
          <input id={fid} type="date" defaultValue={typeof v === 'string' ? v : ''} onBlur={(e) => e.target.value !== (v ?? '') && setExtra(c.id, e.target.value || null)} />
        </label>
      );
    if (c.type === 'number')
      return (
        <label key={`${id}-${c.id}`} className="fbc__field">
          {head}
          <input
            id={fid}
            type="number"
            inputMode="decimal"
            defaultValue={typeof v === 'number' ? String(v) : ''}
            onBlur={(e) => {
              const t = e.target.value.trim();
              const n = t === '' ? null : Number(t.replace(',', '.'));
              if (n !== null && !Number.isFinite(n)) return;
              if (n !== (v ?? null)) setExtra(c.id, n);
            }}
          />
        </label>
      );
    return (
      <label key={`${id}-${c.id}`} className="fbc__field">
        {head}
        <textarea
          id={fid}
          rows={2}
          maxLength={2000}
          defaultValue={typeof v === 'string' ? v : ''}
          onBlur={(e) => e.target.value.trim() !== (v ?? '') && setExtra(c.id, e.target.value.trim() || null)}
        />
      </label>
    );
  };

  const spotName = f.place?.spot;
  const showSpot = () => {
    if (!spotName) return;
    const el = findSpot(spotName);
    if (!el) return void setSpotMsg(C.spotGone(spotName));
    setSpotMsg('');
    dlg.current?.close();
    setFlash(el);
  };
  // Regel „Zurück landet beim Auslöser“: danach Fokus wieder auf „Stelle zeigen“
  const endFlash = () => {
    setFlash(null);
    const d = dlg.current;
    if (d && !d.open) d.showModal();
    requestAnimationFrame(() => d?.querySelector<HTMLElement>('.fbc__spotbtn')?.focus());
  };

  const textField = (k: Field) => {
    const long = k !== 'expected' && k !== 'actual';
    const ph = k === 'what' ? C.ph.what[f.kind] : (C.ph[k] as string);
    return (
      <label key={`${id}-${k}`} className="fbc__field">
        <span className="fbq__label">
          {mustLabel(k)}
          {savedAt === k && <span className="fbc__saved" role="status"> · {C.saved}</span>}
        </span>
        <textarea
          id={fieldId(id, k)}
          aria-required={must(k) || undefined}
          defaultValue={f[k] ?? ''}
          rows={long ? 3 : 2}
          maxLength={Fb.TEXT_MAX}
          placeholder={ph}
          onChange={(e) => (draft.current[k] = e.target.value)}
          onBlur={() => commit(k)}
        />
      </label>
    );
  };

  const setState = (s: FeedbackState) => {
    if (s === f.state) return;
    if (s === 'dropped') {
      setDropping(true);
      setDropMiss(false);
      return window.setTimeout(() => document.getElementById(`fbc-${id}-drop`)?.focus(), 0);
    }
    setDropping(false);
    dispatch({ type: 'fbState', id, state: s, by });
    said('state');
  };
  const drop = () => {
    if (!dropWhy.trim()) {
      setDropMiss(true);
      return document.getElementById(`fbc-${id}-drop`)?.focus();
    }
    dispatch({ type: 'fbState', id, state: 'dropped', why: dropWhy, by });
    setDropping(false);
    setDropWhy('');
    said('state');
  };

  const addPics = async (files: Blob[]) => {
    const r = await storePics(f.pics ?? [], files);
    setPicMsg(r.msg);
    if (r.pics) edit({ pics: r.pics }, 'pics');
  };
  const onPaste = (e: ClipboardEvent) => {
    const files = [...e.clipboardData.files].filter(isImageFile);
    if (!files.length) return;
    e.preventDefault();
    void addPics(files);
  };

  const others = Fb.feedbackOf(ws).filter((x) => x.id !== id);
  const related = (f.related ?? []).map((r) => Fb.feedbackById(ws, r)).filter((x): x is Feedback => !!x);
  const suggest = Fb.similarFeedback(ws, f.title, id).filter((x) => !f.related?.includes(x.id));
  const link = (other: string, on: boolean) => {
    const next = on ? [...(f.related ?? []), other] : (f.related ?? []).filter((r) => r !== other);
    edit({ related: next }, 'related');
  };


  return (
    <dialog
      ref={dlg}
      className="fbc"
      aria-label={C.label(f.title)}
      aria-describedby={`fbc-${id}-intro`}
      onCancel={(e) => {
        e.preventDefault();
        finish();
      }}
      {...backdropClose(finish)}
      onPaste={onPaste}
      // Esc schließt nur die Karte, nicht auch das Cockpit dahinter
      onKeyDown={(e) => e.key === 'Escape' && e.stopPropagation()}
    >
      <header className="cardwin__head">
        <button type="button" className="cardwin__x" onClick={finish} title={C.close} aria-label={C.close}>
          <Icon name="close" size={14} />
        </button>
        <span className="cardwin__where">
          <Icon name="feedback" size={13} /> {C.head} · {kn(f.kind)}{proj ? ` · ${proj.name}${role ? ` › ${role.name}` : ''}` : ''}{triage ? ` · ${C.states[f.state]}` : ''}
        </span>
      </header>
      <div className="fbc__body">
        <p id={`fbc-${id}-intro`} className="fbq__intro">{C.intro}</p>
        <label className="fbc__field fbq__title">
          <span className="fbq__label">
            {T.mustMark(C.titleLabel)}
            {savedAt === 'title' && <span className="fbc__saved" role="status"> · {C.saved}</span>}
          </span>
          <input
            key={`${id}-title`}
            className="fbc__titleIn"
            aria-required="true"
            type="text"
            defaultValue={f.title}
            maxLength={Fb.TITLE_MAX}
            onBlur={(e) => {
              const t = e.target.value.trim();
              if (!t) e.target.value = f.title;
              else if (t !== f.title) edit({ title: t }, 'title');
            }}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.currentTarget.blur())}
          />
        </label>

        <div className="fbc__wheels">
          <div className="fbc__wheel">
            <span className="fbq__label">{C.kindLabel}</span>
            <ModeWheel
              label={C.kindLabel}
              options={Fb.FEEDBACK_KINDS.map((k) => ({ id: k, name: kn(k), hint: T.kindHints[k] }))}
              value={f.kind}
              onChange={(k) => edit({ kind: k as FeedbackKind }, 'kind')}
            />
            <span className="fbq__hint">{T.kindHints[f.kind]}</span>
          </div>
          {/* V104 (Enrico): Zustand nur auf unserer Seite – mit „Bearbeitung“ */}
          {triage && <div className="fbc__wheel">
            <span className="fbq__label">
              {C.stateLabel}
              {savedAt === 'state' && <span className="fbc__saved" role="status"> · {C.saved}</span>}
            </span>
            <ModeWheel
              label={C.stateLabel}
              options={Fb.FEEDBACK_STATES.map((s) => ({ id: s, name: C.states[s], hint: C.stateHints[s] }))}
              value={dropping ? 'dropped' : f.state}
              onChange={(s) => setState(s as FeedbackState)}
            />
            <span className="fbq__hint">{C.stateHints[dropping ? 'dropped' : f.state]}</span>
          </div>}
          {/* V106 (F-225 P9): Eskalation – an eine andere Instanz des Projekts weitergeben, mit Spur */}
          {triage && proj && Pj.rolesOf(proj).length > 1 && (
            <div className="fbc__wheel">
              <span className="fbq__label">
                {PF.forward}
                {savedAt === 'to' && <span className="fbc__saved" role="status"> · {PF.forwarded(role?.name ?? '')}</span>}
              </span>
              <ModeWheel
                label={PF.forward}
                options={Pj.rolesOf(proj).map((r) => ({ id: r.id, name: r.name }))}
                value={role?.id ?? Pj.rolesOf(proj)[0].id}
                onChange={(to) => {
                  const next = Pj.roleOf(proj, to);
                  if (!next || next.id === role?.id) return;
                  dispatch({ type: 'fbTo', id, to, from: role?.name ?? PF.noRole, toName: next.name, by });
                  said('to');
                }}
              />
              <span className="fbq__hint">{PF.forwardHint}</span>
            </div>
          )}
          {/* V107 (F-225 P8, R7): Meldung wird zu Risiko bzw. Änderungsantrag des Projekts (ICB4) */}
          {triage && proj && (() => {
            // V108 (F-222 E2): Meldung wurde zu einer Entscheidung (Nutzwertanalyse)
            const madeDc = f.became?.type === 'decision' ? Dc.decisionsOf(ws).find((x) => x.id === f.became!.note) : undefined;
            if (madeDc)
              return (
                <div className="fbc__wheel fbc__become">
                  <span className="fbq__label">{DT.becameDecision}</span>
                  <span>
                    {madeDc.title}{' '}
                    <button type="button" className="help__run" onClick={() => (finish(), openDecision(madeDc.id))}>{DT.openIt}</button>
                  </span>
                  {become && (
                    <span className="fbc__saved" role="status">
                      {become.text}{' '}
                      <button type="button" className="note__undo" onClick={() => (dispatch(become.dcUndo ? { type: 'fbBecomeDecisionUndo', undo: become.dcUndo } : { type: 'fbBecomeUndo', undo: become.undo! }), setBecome(null))}>{ST.undo}</button>
                    </span>
                  )}
                </div>
              );
            const made = f.became && f.became.type !== 'decision' ? noteById(ws, f.became.note) : undefined;
            if (made && f.became && f.became.type !== 'decision')
              return (
                <div className="fbc__wheel fbc__become">
                  <span className="fbq__label">{ST.became[f.became.type]}</span>
                  <span>
                    <b>{Rk.steerCode(ws, made)}</b> {made.title}{' '}
                    <button type="button" className="help__run" onClick={() => (finish(), openSteer(proj.id, made.id, f.became!.type as Rk.SteerType))}>{ST.open}</button>
                  </span>
                  {become && (
                    <span className="fbc__saved" role="status">
                      {become.text}{' '}
                      <button type="button" className="note__undo" onClick={() => (dispatch({ type: 'fbBecomeUndo', undo: become.undo! }), setBecome(null))}>{ST.undo}</button>
                    </span>
                  )}
                </div>
              );
            const make = (k: Rk.SteerType) => {
              const note = newId();
              const at = Date.now();
              const label = ST.became[k];
              const r = Rk.becomeFromFeedback(ws, id, k, { id: note, label, now: at, by });
              if (!r) return;
              dispatch({ type: 'fbBecome', id, kind: k, note, label, at, by });
              setBecome({ text: ST.becameShort(k, r.code), undo: r.undo });
            };
            const makeDecision = () => {
              const decision = newId();
              const ids = Array.from({ length: 6 }, newId);
              const at = Date.now();
              const names = prepareNames();
              const r = Pr.becomeDecision(ws, id, { criterion: (n) => names.criterion[n - 1], option: (n) => names.option[n - 1], changeCriteria: names.changeCriteria, changeOptions: names.changeOptions }, { id: decision, ids, label: DT.becameDecision, now: at, by });
              if (!r) return;
              dispatch({ type: 'fbBecomeDecision', id, decision, ids, label: DT.becameDecision, at, by, names });
              setBecome({ text: DT.prepared(f.title), dcUndo: r.undo });
            };
            return (
              <div className="fbc__wheel fbc__become" role="group" aria-label={ST.become}>
                <span className="fbq__label">{ST.become}</span>
                <span>
                  <button type="button" className="help__run" onClick={() => make('risk')}>{ST.becomeRisk}</button>{' '}
                  <button type="button" className="help__run" onClick={() => make('change')}>{ST.becomeChange}</button>{' '}
                  <button type="button" className="help__run" title={DT.prepareHint} onClick={makeDecision}>{DT.becomeDecision}</button>
                </span>
                <span className="fbq__hint">{ST.becomeHint}</span>
              </div>
            );
          })()}
          {f.kind !== 'praise' && (
            <div className="fbc__wheel">
              <span className="fbq__label">
                {mustLabel('severity', C.sevLabel)}
                {savedAt === 'severity' && <span className="fbc__saved" role="status"> · {C.saved}</span>}
              </span>
              <ModeWheel
                id={fieldId(id, 'severity')}
                label={C.sevLabel}
                options={SEV_IDS.map((s) => ({ id: s, name: s === 'none' ? C.sevNone : C.sevs[s], hint: C.sevHints[s === 'none' ? '' : s] }))}
                value={f.severity ?? 'none'}
                onChange={(s) => edit({ severity: s === 'none' ? undefined : (s as FeedbackSeverity) }, 'severity')}
              />
              <span className="fbq__hint">{C.sevHints[f.severity ?? '']}</span>
            </div>
          )}
        </div>
        {f.kind !== 'praise' && <p className="fbc__explain">{C.sevExplain}</p>}

        {triage && dropping && (
          <div className="fbc__drop" role="group" aria-label={C.dropWhy}>
            <label>
              <span className="fbq__label">{C.dropWhy}</span>
              <input
                id={`fbc-${id}-drop`}
                type="text"
                value={dropWhy}
                maxLength={500}
                placeholder={C.dropWhyPh}
                aria-invalid={dropMiss || undefined}
                onChange={(e) => (setDropWhy(e.target.value), setDropMiss(false))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') (e.preventDefault(), drop());
                  if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), setDropping(false));
                }}
              />
            </label>
            <button type="button" onClick={() => setDropping(false)}>{C.dropCancel}</button>
            <button type="button" className="fbq__save" onClick={drop}>{C.dropOk}</button>
            {dropMiss && <p className="fbq__miss" role="alert">{C.dropMissing}</p>}
          </div>
        )}

        <div className="fbc__missing" role="status">
          {missing.length + missCustom.length ? (
            <>
              <span>{C.missing('')}</span>
              {missing.map((k, i) => (
                <button key={k} type="button" className={must(k) ? 'fbc__jump fbc__jump--must' : 'fbc__jump'} onClick={() => jump(k)} title={must(k) ? C.missingJumpMust(label(k)) : C.missingJump(label(k))}>
                  {mustLabel(k)}
                  {i < missing.length - 1 || missCustom.length ? ',' : ''}
                </button>
              ))}
              {missCustom.map((c, i) => (
                <button key={c.id} type="button" className="fbc__jump" onClick={() => document.getElementById(fieldId(id, `x-${c.id}`))?.focus()} title={C.missingJump(c.name)}>
                  {c.name}
                  {i < missCustom.length - 1 ? ',' : ''}
                </button>
              ))}
            </>
          ) : (
            <span>
              <Icon name="check" size={12} /> {C.missingNone}
            </span>
          )}
        </div>

        {GROUPS.filter((gr) => gr.g !== 'marks').map((gr) => {
          const fields = gr.fields.filter(shown);
          if (!fields.length) return null;
          return (
            <fieldset key={gr.g} className="fbc__group">
              <legend>{C.groups[gr.g]}</legend>
              {fields.map(textField)}
            </fieldset>
          );
        })}
        {custom.length > 0 && (
          <fieldset className="fbc__group fbc__custom">
            <legend>{PF.customLegend}</legend>
            {custom.map(customField)}
          </fieldset>
        )}
        <button type="button" className="fbc__all" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? C.fewFields : C.allFields}
        </button>

        {triage && (
        <fieldset className="fbc__group">
          <legend>{C.groups.refs}</legend>
          <label className="fbc__field">
            <span className="fbq__label">
              {C.refsLabel}
              {savedAt === 'refs' && <span className="fbc__saved" role="status"> · {C.saved}</span>}
            </span>
            <input
              key={`${id}-refs-${(f.refs ?? []).join()}`}
              id={fieldId(id, 'refs')}
              type="text"
              defaultValue={(f.refs ?? []).join(', ')}
              placeholder="F-206, NF-08"
              aria-describedby={`fbc-${id}-refsHint`}
              aria-invalid={refsBad ? true : undefined}
              onBlur={(e) => {
                const { refs, bad } = Fb.parseRefs(e.target.value);
                setRefsBad(bad.join(', '));
                if (refs.join() !== (f.refs ?? []).join()) edit({ refs }, 'refs');
              }}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.currentTarget.blur())}
            />
            <span id={`fbc-${id}-refsHint`} className="fbq__hint">{C.refsHint}</span>
          </label>
          {refsBad && <p className="fbq__miss" role="alert">{C.refsBad(refsBad)}</p>}
          <div className="fbc__field">
            <span className="fbq__label">
              {C.relatedLabel}
              {savedAt === 'related' && <span className="fbc__saved" role="status"> · {C.saved}</span>}
            </span>
            {related.length ? (
              <ul className="fbc__rel">
                {related.map((r) => (
                  <li key={r.id}>
                    {props.onOpen ? (
                      <button type="button" className="fbc__relOpen" onClick={() => (finish(), props.onOpen!(r.id))} title={C.relatedOpen(r.title)}>
                        {kn(r.kind)}: „{r.title}“
                      </button>
                    ) : (
                      <span>{kn(r.kind)}: „{r.title}“</span>
                    )}
                    <button type="button" className="fbc__relX" onClick={() => link(r.id, false)} aria-label={C.relatedRemove(r.title)} title={C.relatedRemove(r.title)}>
                      <Icon name="close" size={11} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <span className="fbq__hint">{C.relatedNone}</span>
            )}
            {suggest.length > 0 && (
              <div className="fbq__similar">
                <span>{C.relatedSuggest}</span>
                <ul>
                  {suggest.map((s) => (
                    <li key={s.id}>
                      <button type="button" className="fbc__relAdd" onClick={() => link(s.id, true)}>
                        <Icon name="plus" size={11} /> {C.relatedAdd(s.title)}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {others.length > related.length && (
              <select
                aria-label={C.relatedLabel}
                value=""
                onChange={(e) => e.target.value && link(e.target.value, true)}
              >
                <option value="">{C.relatedPick}</option>
                {others
                  .filter((o) => !f.related?.includes(o.id))
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {kn(o.kind)}: {o.title}
                    </option>
                  ))}
              </select>
            )}
          </div>
        </fieldset>
        )}

        <fieldset className="fbc__group">
          <legend>
            {C.groups.pics}
            {savedAt === 'pics' && <span className="fbc__saved" role="status"> · {C.saved}</span>}
          </legend>
          <p className="fbq__hint">{C.picsHint(Fb.PICS_MAX)}</p>
          {(f.pics ?? []).length > 0 && (
            <ul className="fbc__pics">
              {(f.pics ?? []).map((p, i) => (
                <Thumb key={p} picRef={p} n={i + 1} onRemove={() => edit({ pics: (f.pics ?? []).filter((x) => x !== p) }, 'pics')} />
              ))}
            </ul>
          )}
          {(f.pics ?? []).length < Fb.PICS_MAX && (
            <label className="fbc__picAdd">
              <Icon name="plus" size={12} /> {C.picsAdd}
              <input
                type="file"
                accept={withHeic('image/*')}
                multiple
                className="sr-only"
                onChange={(e) => {
                  const files = [...(e.target.files ?? [])];
                  e.target.value = '';
                  void addPics(files);
                }}
              />
            </label>
          )}
          {picMsg && <p className="fbq__miss" role="alert">{picMsg}</p>}
        </fieldset>

        {triage && (
        <fieldset className="fbc__group fbc__group--triage">
          <legend>{C.groups.marks}</legend>
          {GROUPS.find((g) => g.g === 'marks')!.fields.filter(shown).map(textField)}
          <label className="fbc__field fbc__fixed">
            <span className="fbq__label">
              {C.fixedLabel}
              {savedAt === 'fixed' && <span className="fbc__saved" role="status"> · {C.saved}</span>}
            </span>
            <input
              key={`${id}-fixed-${f.fixedIn ?? ''}`}
              type="text"
              defaultValue={f.fixedIn ?? ''}
              placeholder={C.fixedPh}
              maxLength={6}
              onBlur={(e) => e.target.value.trim() !== (f.fixedIn ?? '') && edit({ fixedIn: e.target.value }, 'fixed')}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.currentTarget.blur())}
            />
          </label>
          <MarkAdd f={f} ws={ws} dispatch={dispatch} inputId={`fbc-${id}-mark`} saved={savedAt === 'mark'} onSaved={() => said('mark')} />
          <MarkTrail f={f} />
        </fieldset>
        )}

        {!f.project && <CrmFields ws={ws} dispatch={dispatch} f={f} triage={!!props.triage} />}

        <div className="fbc__meta">
          <span className="fbq__label">{C.placeLabel}</span>
          <span>{placeText(f.place, f.env)}</span>
          {spotName && (
            <span className="fbc__spot">
              <button type="button" className="fbc__spotbtn" title={C.spotShowTip} onClick={showSpot}>
                <Icon name="spotlight" size={12} /> {C.spotShow}
              </button>
              {spotMsg && (
                <span className="fbc__spotmsg" role="status">
                  {spotMsg}
                </span>
              )}
            </span>
          )}
          <span className="fbq__hint">
            {C.at(when(f.at))}
            {f.ease ? ` · ${C.ease(f.ease)}` : ''}
          </span>
        </div>
      </div>
      <footer className="fbc__foot">
        {props.onRemove && (
          <button type="button" className="fbc__remove" title={C.removeTip} onClick={() => (draft.current = {}, props.onRemove!(id))}>
            <Icon name="trash" size={13} /> {C.remove}
          </button>
        )}
        <button type="button" className="fbq__save" onClick={finish}>
          {C.done}
        </button>
      </footer>
      {flash && spotName && <SpotFlash el={flash} name={spotName} onDone={endFlash} />}
    </dialog>
  );
}
