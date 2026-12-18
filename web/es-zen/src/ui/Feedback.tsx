/** A353 (Enrico 17:12): Feedback-Fenster – Aufbau wie in E-Sources (Art, Titel, Pflichtfelder *, Stelle zeigen, letzte Schritte, Bilder). */
import { type ClipboardEvent, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../../src/components/Icon';
import { activeProfile, newId } from '../model/data';
import { EMPTY_FORM, type FbField, type FbForm, type FbKind, type Feedback as Fb, KINDS, LABEL, MUST, PICS_MAX, SEVERITY, envText, makeFeedback, markdown, missing, stampOf } from '../model/feedback';
import { setFeedback, toBox, useBoxed, useFeedback } from '../model/feedbackStore';
import { useFolder } from './FolderSheet';
import { ownerOf, postProblem, sendAll, subPost } from '../model/post';
import { useZen } from '../model/store';
import { useSync } from './SyncSheet';
import { OPEN_EVENT, nameOf, placeNow, shrink, startTrail, trailNow } from './fbTools';
import { GrowText } from './GrowText';
import { Chips, Sheet } from './Sheet';
import { ModeDial } from './Wheel';
import { usePickMode, useTopLayer } from './pickMode';
import { keep } from '../model/keep';

const DRAFT = 'esource.zen.fbdraft.v1';
const loadDraft = (): FbForm => { try { const d = JSON.parse(keep.get(DRAFT) ?? 'null') as Partial<FbForm> | null; return d && KINDS.some((k) => k.id === d.kind) ? { ...EMPTY_FORM, ...d, pics: Array.isArray(d.pics) ? d.pics : [] } : EMPTY_FORM; } catch { return EMPTY_FORM; } };
const keepDraft = (f: FbForm) => { try { if (JSON.stringify(f) === JSON.stringify(EMPTY_FORM)) keep.remove(DRAFT); else keep.set(DRAFT, JSON.stringify(f)); } catch { /* Bilder zu groß – der Text steht noch im Fenster */ } };
const env = () => envText({ ua: navigator.userAgent, w: innerWidth, h: innerHeight, theme: document.documentElement.dataset.theme ?? 'dark', app: matchMedia('(display-mode: standalone)').matches, host: location.hostname });

/** Kommt das Feedback von selbst im Ordner am Rechner an? `own` = dieser Rechner hat den Ordner */
function useWay(): { on: boolean; own: boolean; by: string; pid?: string; auto: (f: Fb) => boolean } {
  const s = useZen(); const p = activeProfile(s); const folder = useFolder(p?.id ?? ''); const sync = useSync(p?.id ?? '');
  const own = folder.status !== 'off' && folder.fb; const on = own || (sync.status !== 'off' && !!p?.post?.on);
  return { on, own, by: p?.post?.by ?? '', pid: p?.id, auto: (f) => on && !!p && ownerOf(f.pid, s.profiles) === p.id && !(f.sent && !f.pid) };
}

/** Immer da: hört auf den Knopf und Alt/⌥+F, merkt sich still die letzten Schritte */
export function FeedbackHost() {
  const [ctx, setCtx] = useState<{ place: string; steps: string } | null>(null);
  useEffect(() => {
    startTrail();
    void toBox();
    const open = () => setCtx((c) => c ?? { place: placeNow(), steps: trailNow() });
    const key = (e: KeyboardEvent) => { if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyF') { e.preventDefault(); open(); } };
    window.addEventListener(OPEN_EVENT, open);
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener(OPEN_EVENT, open); window.removeEventListener('keydown', key); };
  }, []);
  return ctx && <Window {...ctx} onClose={() => setCtx(null)} />;
}

function Window(props: { place: string; steps: string; onClose: () => void }) {
  const all = useFeedback(); const way = useWay();
  const [view, setView] = useState<'new' | 'list'>('new');
  const [edit, setEdit] = useState<Fb | null>(null);
  const [form, setForm] = useState<FbForm>(loadDraft);
  const [tried, setTried] = useState(false);
  const [said, setSaid] = useState('');
  const [picking, setPicking] = useState(false);
  const pic = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const set = (p: Partial<FbForm>) => setForm((f) => { const n = { ...f, ...p }; if (!edit) keepDraft(n); return n; });
  const miss = tried ? missing(form) : [];
  const open = all.filter((f) => !f.sent).length;

  const addPics = async (files: File[]) => {
    const room = PICS_MAX - form.pics.length;
    const got = (await Promise.all(files.filter((f) => f.type.startsWith('image/')).slice(0, room).map(shrink))).filter((p): p is string => !!p);
    if (got.length) set({ pics: [...form.pics, ...got] });
    setSaid(got.length ? '' : room ? 'Dieses Bild kann der Browser nicht lesen – ein Bildschirmfoto geht.' : `Höchstens ${PICS_MAX} Bilder.`);
  };
  const paste = (e: ClipboardEvent) => { const f = [...e.clipboardData.files].filter((x) => x.type.startsWith('image/')); if (f.length) { e.preventDefault(); void addPics(f); } };
  const save = () => {
    setTried(true);
    const m = missing(form);
    if (m.length) { requestAnimationFrame(() => body.current?.querySelector<HTMLElement>(`[data-f="${m[0]}"] :is(input, textarea, button)`)?.focus()); return; }
    const f = makeFeedback(form, edit ? { id: edit.id, at: edit.at, place: edit.place, env: edit.env, steps: edit.steps || props.steps } : { id: newId(), at: new Date().toISOString(), place: props.place, env: env(), steps: props.steps });
    Object.assign(f, { pid: edit?.pid ?? way.pid, arrived: edit?.arrived });
    const ok = setFeedback((l) => (edit ? l.map((x) => (x.id === edit.id ? { ...f, changed: new Date().toISOString() } : x)) : [...l, f]));
    if (!ok) { setSaid('Der Speicher ist voll – bitte Bilder weglassen oder alte Meldungen löschen.'); return; }
    if (!edit) keepDraft(EMPTY_FORM);
    setForm(EMPTY_FORM); setEdit(null); setTried(false); setSaid(''); setView('list');
  };
  if (picking) return <SpotPick onPick={(spot) => { set({ spot }); setPicking(false); }} onCancel={() => setPicking(false)} />;
  const text = (k: 'what' | 'expected' | 'goals') => {
    const label = LABEL[form.kind][k];
    if (!label) return null;
    const must = MUST[form.kind].includes(k);
    return <div key={`${k}${edit?.id ?? ''}`} data-f={k}><GrowText instant label={must ? `${label} *` : label} value={form[k]} onChange={(t) => set({ [k]: t })} />{miss.includes(k as FbField) && <p className="err" role="alert">Bitte ausfüllen: {label}</p>}</div>;
  };
  return (
    <div className="fb-own" onPaste={paste}>
      <Sheet own title="Feedback zu ES-zen" sub={edit ? 'Meldung ändern' : undefined} onClose={props.onClose} onBack={edit ? () => { setEdit(null); setForm(loadDraft()); setTried(false); setView('list'); } : undefined}
        foot={view === 'new' ? <button type="button" className="go" onClick={save}>{edit ? 'Änderung speichern' : 'Meldung speichern'}</button> : undefined}>
        <div ref={body}>
          {!edit && <ModeDial small label="Ansicht" options={[{ id: 'new', name: 'Neu melden' }, { id: 'list', name: `Meldungen (${all.length})` }]} value={view} onChange={setView} />}
          {view === 'list' ? <List all={all} open={open} onEdit={(f) => { setEdit(f); setForm({ ...EMPTY_FORM, ...f, useSteps: !!f.steps || f.kind !== 'bug' }); setTried(false); setView('new'); }} /> : (
            <>
              <h3>Art der Meldung</h3>
              <ModeDial small label="Art der Meldung" options={KINDS} value={form.kind} onChange={(kind: FbKind) => set({ kind })} />
              <div data-f="title"><label className="field">Titel *<input data-first="" value={form.title} placeholder={KINDS.find((k) => k.id === form.kind)!.title} onChange={(e) => set({ title: e.target.value })} autoComplete="off" aria-invalid={miss.includes('title')} /></label>{miss.includes('title') && <p className="err" role="alert">Bitte einen Titel eingeben – ein paar Wörter reichen.</p>}</div>
              {text('what')}{text('expected')}{text('goals')}
              {form.kind === 'bug' && <div data-f="severity"><Chips label={`${LABEL.bug.severity} *`} options={SEVERITY} value={form.severity} onChange={(severity) => set({ severity })} />{miss.includes('severity') && <p className="err" role="alert">Bitte auswählen: Wie stark stört es?</p>}</div>}
              <h3>Stelle und Bilder</h3>
              <div className="fb-row">
                <button type="button" className="btn" onClick={() => setPicking(true)}><Icon name="spotlight" size={18} /> {form.spot ? 'Andere Stelle zeigen …' : 'Stelle zeigen …'}</button>
                <button type="button" className="btn" onClick={() => pic.current?.click()}><Icon name="image" size={18} /> Bildschirmfoto …</button>
                <input ref={pic} type="file" accept="image/*" multiple hidden onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; void addPics(f); }} />
              </div>
              {form.spot && <p className="fb-spot">Gezeigte Stelle: <b>{form.spot}</b> <button type="button" className="link" onClick={() => set({ spot: '' })}>entfernen</button></p>}
              {form.pics.length > 0 && <ul className="fb-pics">{form.pics.map((p, i) => <li key={p.slice(-40) + i}><img src={p} alt={`Bild ${i + 1}`} /><button type="button" className="round" aria-label={`Bild ${i + 1} entfernen`} onClick={() => set({ pics: form.pics.filter((_, k) => k !== i) })}><Icon name="close" size={16} /></button></li>)}</ul>}
              <p className="err" role="status">{said}</p>
              {form.kind === 'bug' && (edit?.steps || props.steps) && <><label className="check"><input type="checkbox" checked={form.useSteps} onChange={(e) => set({ useSteps: e.target.checked })} /> Meine letzten Schritte mitgeben</label><pre className="fb-steps">{edit?.steps || props.steps}</pre></>}
              <p className="hint hint--left">Kommt automatisch mit: {edit ? `${edit.place} · ${edit.env}` : `${props.place} · ${env()}`}. Aus deinen Einträgen geht nichts von selbst mit – auf Bildschirmfotos und in deinem Text steht nur, was du selbst mitgibst.</p>
              {way.on && <p className="hint hint--left">{way.own ? 'Nach dem Speichern liegt die Meldung in deinem verbundenen Ordner.' : `Nach dem Speichern geht die Meldung verschlüsselt an deinen Rechner${way.by ? ` (${way.by})` : ''} und liegt dort in deinem verbundenen Ordner.`} Im Ordner ist sie nicht verschlüsselt.</p>}
            </>
          )}
        </div>
      </Sheet>
    </div>
  );
}

const toFile = (url: string, name: string): File => { const b = atob(url.split(',')[1]!); return new File([Uint8Array.from(b, (c) => c.charCodeAt(0))], name, { type: 'image/jpeg' }); };
function List(props: { all: Fb[]; open: number; onEdit: (f: Fb) => void }) {
  const { all } = props;
  const boxed = useBoxed(); const way = useWay(); const bad = useSyncExternalStore(subPost, postProblem);
  useEffect(() => { if (way.on) void sendAll(); }, [way.on]);
  const there = (f: Fb) => f.arrived === stampOf(f); const going = all.filter((f) => way.auto(f) && !there(f)).length;
  const [said, setSaid] = useState('');
  const [gone, setGone] = useState<{ f: Fb; i: number } | null>(null);
  const t = useRef(0);
  useEffect(() => () => window.clearTimeout(t.current), []);
  const fresh = all.filter((f) => !f.sent && !there(f));
  const send = fresh.length ? fresh : all;
  const say = (s: string) => { setSaid(s); window.clearTimeout(t.current); t.current = window.setTimeout(() => setSaid(''), 2000); };
  const mark = () => { const ids = new Set(send.map((f) => f.id)); const at = new Date().toISOString(); setFeedback((l) => l.map((f) => (ids.has(f.id) ? { ...f, sent: at } : f))); };
  const copy = async () => { try { await navigator.clipboard.writeText(markdown(send)); mark(); say('Kopiert ✓ – jetzt in den Chat einfügen'); } catch { say('Kopieren ist hier nicht erlaubt.'); } };
  const files = send.flatMap((f, i) => f.pics.map((p, k) => toFile(p, `Meldung-${i + 1}-Bild-${k + 1}.jpg`)));
  const canShare = typeof navigator.share === 'function';
  const share = async () => {
    const data: ShareData = { title: 'Feedback zu ES-zen', text: markdown(send), ...(files.length && navigator.canShare?.({ files }) ? { files } : {}) };
    try { await navigator.share(data); mark(); } catch { /* abgebrochen – bleibt „noch nicht gesendet“ */ }
  };
  const manual = (
    <>
      <p className="hint hint--left">{fresh.length ? `${fresh.length} noch nicht gesendet.` : 'Alle gesendet.'} Gesammelt senden reicht: in den Chat mit Claude einfügen.</p>
      {!way.on && <p className="hint hint--left">Soll es von selbst ankommen? Richte im Menü „Auf allen meinen Geräten“ ein und verbinde am Rechner den Ordner.</p>}
      {canShare && <button type="button" className="btn btn--wide" onClick={() => void share()}><Icon name="share" size={18} /> {fresh.length ? 'An Claude senden …' : 'Noch einmal senden …'}{files.length ? ` (mit ${files.length} ${files.length === 1 ? 'Bild' : 'Bildern'})` : ''}</button>}
      <button type="button" className="btn btn--wide" onClick={() => void copy()}><Icon name="copy" size={18} /> {said || 'Als Text kopieren'}</button>
      {files.length > 0 && <p className="hint hint--left">Beim Kopieren kommen Bilder nicht mit.</p>}
    </>
  );
  if (!all.length && !gone) return <p className="hint">Noch keine Meldungen.</p>;
  return (
    <>
      {way.on && !boxed && all.some(way.auto) && <p className="took" role="status"><Icon name={going ? 'sync' : 'check'} size={18} /> <span>{!going ? 'Deine Meldungen sind im Ordner am Rechner angekommen. Du musst nichts senden.' : way.own ? `${going} ${going === 1 ? 'Meldung wird' : 'Meldungen werden'} gleich im Ordner abgelegt.` : `${going === 1 ? '1 Meldung ist unterwegs. Sie kommt' : `${going} Meldungen sind unterwegs. Sie kommen`} an, sobald ES-zen am Rechner offen ist.`}</span></p>}
      {way.on && going > 0 && bad && <p className="err" role="alert">{bad}</p>}
      {!all.length ? null : way.on && !boxed && all.every((f) => way.auto(f) || f.sent) ? <details className="more"><summary>Lieber selbst senden</summary>{manual}</details> : boxed ? <p className="took"><Icon name="check" size={18} /> Alle Meldungen liegen schon im Projektordner – Claude liest sie dort. Du musst nichts senden.</p> : manual}
      <p className="sr" role="status">{said}</p>
      <ul className="rows fb-list">
        {gone && <li className="row row--gone"><span>„{gone.f.title}“ gelöscht</span><button type="button" className="btn" onClick={() => { const g = gone; setGone(null); setFeedback((l) => [...l.slice(0, g.i), { ...g.f }, ...l.slice(g.i)]); }}><Icon name="undo" size={16} /> Rückgängig</button></li>}
        {[...all].reverse().map((f) => (
          <li key={f.id} className="row fb-item">
            <button type="button" onClick={() => props.onEdit(f)} aria-label={`${f.title} ändern`}><span className="row__what"><b>{f.title}</b><small>{KINDS.find((k) => k.id === f.kind)!.name} · {f.place}{f.pics.length ? ` · ${f.pics.length} ${f.pics.length === 1 ? 'Bild' : 'Bilder'}` : ''}{boxed ? '' : there(f) ? ' · liegt im Ordner ✓' : way.auto(f) ? ' · unterwegs' : f.sent ? ' · gesendet' : ' · noch nicht gesendet'}</small></span></button>
            <button type="button" className="round" aria-label={`${f.title} löschen`} title="Löschen" onClick={() => { const i = all.findIndex((x) => x.id === f.id); setFeedback((l) => l.filter((x) => x.id !== f.id)); setGone({ f, i }); window.setTimeout(() => setGone((g) => (g?.f.id === f.id ? null : g)), 2000); }}><Icon name="trash" size={16} /></button>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Stelle zeigen: das Formular tritt zur Seite, der nächste Klick übernimmt nur den Namen – nichts wird ausgelöst. */
function SpotPick(props: { onPick: (n: string) => void; onCancel: () => void }) {
  const [hit, setHit] = useState<{ r: DOMRect; name: string } | null>(null);
  const host = useTopLayer();
  usePickMode(true, {
    own: '.fb-own',
    show: (t) => { const p = nameOf(t); setHit(p ? { r: p.el.getBoundingClientRect(), name: p.name } : null); },
    pick: (t) => { const p = nameOf(t); if (p) props.onPick(p.name); },
    cancel: props.onCancel,
  });
  return host && createPortal(
    <>
      <div className="fb-own fb-strip" role="region" aria-label="Stelle zeigen"><span role="status">{hit ? hit.name : 'Tippe auf die Stelle, um die es geht – nichts wird ausgelöst.'}</span><button type="button" className="btn" onClick={props.onCancel}>Abbrechen</button></div>
      {hit && <div className="fb-ring" aria-hidden="true" style={{ left: hit.r.left - 4, top: hit.r.top - 4, width: hit.r.width + 8, height: hit.r.height + 8 }} />}
    </>, host);
}
