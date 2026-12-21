/**
 * A372 (Enrico 18.12. 07:54 „Bevor der Bericht erstellt wird, sollte man aus/abwählen können, was im Bericht alles aufgeführt werden soll“):
 * Fenster vor Bericht, Tagesbericht und Ansicht beim Arzttermin. Gewähltes steht immer im Bericht, ohne Eintrag mit „nichts eingetragen“.
 * A437 (Enrico 21.12. 09:24): oben „Für wen?“ – je Arzt, Praxis oder Institut eine gespeicherte Auswahl. „Allgemein“ ist die Auswahl wie bisher:
 * dieselbe wie unten im Überblick, bleibt im Profil (`view`).
 */
import { useState } from 'react';
import { Icon } from '../../../src/components/Icon';
import * as D from '../model/data';
import * as M from '../model/meds';
import * as R from '../model/praxisReport';
import * as S from '../model/stats';
import { update } from '../model/store';
import { focusSoon } from './focusSoon';
import { PraxisForm, useNote } from './Meds';
import { SameAsk, SamePart } from './MedSame';
import { PdfButton } from './PdfButton';
import { askPin } from './Pin';
import { ReportChoice, ReportSpan, saveReport } from './PraxisReport';
import { Sheet } from './Sheet';

export function ReportSheet(props: { state: D.State; profile: D.Profile; today: string; days: string[]; /** Tagesbericht von der Seite „Eintragen“: der Tag steht fest */ fixed?: boolean; go: 'pdf' | 'show'; onShow: (p: D.Profile, days: string[], wem?: string) => void; onClose: () => void }) {
  const { state, profile: p, today } = props;
  const [who, setWho] = useState(''); const [draft, setDraft] = useState<M.PraxisReport | null>(null); const [change, setChange] = useState(false); const [make, setMake] = useState(false); const [note, say] = useNote();
  const l = M.praxenOf(p); const px = l.find((x) => x.id === who); const saved = px?.report;
  const r = draft ?? saved ?? R.NO_REPORT; const q = px ? R.withReport(p, r) : p; const wem = px ? M.praxisName(p, px.id) : undefined;
  const days = px && !props.fixed ? R.reportDays(r, today, props.days) : props.days; const one = days.length === 1;
  const want = (c: S.CatId) => S.inReport(q, c); const none = !S.reportCats(q).some((c) => want(c.id));
  const fresh = !!px && (saved ? !!draft && !R.sameReport(draft, saved) : r.cats.length > 0); const open = !px || !saved || change;
  const choose = (id: string) => { setWho(id); setDraft(null); setChange(false); };
  const edit = (f: (x: D.Profile) => D.Profile) => { if (px) setDraft((d) => { const o = d ?? saved ?? R.NO_REPORT; return R.readReport(f(R.withReport(p, o)), o.days); }); else update((s) => D.editProfile(s, p.id, f)); };
  const span = (n: number | undefined) => setDraft((d) => { const { days: _d, ...rest } = d ?? saved ?? R.NO_REPORT; return n ? { ...rest, days: n } : rest; });
  const name = props.go === 'show' ? 'Beim Arzttermin zeigen' : one ? 'Tagesbericht als PDF' : 'Bericht als PDF';
  const off = none ? 'Wähl mindestens einen Bereich.' : '';
  const foot = props.go === 'pdf'
    ? <PdfButton key={who} /* A438: „PDF gesichert“ gilt nur für die Praxis, für die es erstellt wurde */ label={one ? 'Tagesbericht erstellen' : 'Bericht erstellen'} hint={off || 'Nicht verschlüsselt.'} off={none} make={(m) => m.healthPdf(state, q, days, want, wem)} />
    : <button type="button" className="go" aria-disabled={none || undefined} onClick={() => !none && props.onShow(q, days, wem)}>Jetzt zeigen</button>;
  const locked = px ? R.lockedIn(p, r) : [];
  return (
    <Sheet title="Was soll in den Bericht?" sub={`${name} · ${S.spanText(days)}`} place="Bericht wählen" onClose={props.onClose} foot={foot}>
      <fieldset className="chips forwhom"><legend>Für wen?</legend>
        <button type="button" className="chip" aria-pressed={!px} onClick={() => choose('')}>Allgemein</button>
        {l.map((x) => <button key={x.id} type="button" className="chip" data-who={x.id} aria-pressed={x.id === who} onClick={() => choose(x.id)}>{x.name}</button>)}
      </fieldset>
      <button type="button" className="btn" data-fb="Praxis für den Bericht anlegen" onClick={() => setMake(true)}><Icon name="plus" size={18} /> Arzt, Praxis oder Institut anlegen</button>
      {make && <PraxisForm profile={p} onClose={() => setMake(false)} onMade={(id) => { choose(id); focusSoon(`[data-who="${id}"]`); }} />}
      <p className="took forwhom__said" role="status">{note && <><Icon name="check" size={16} /> {note}</>}</p>
      {!open && px && (
        <div className="forwhom__is">
          <h3 id="forwhom-h" tabIndex={-1}>{px.name} sieht</h3>
          <p>{R.reportNames(p, r).join(', ')}</p>
          {!props.fixed && <p className="hint hint--left">Zeitraum: {R.spanName(r)} · {S.dayListOn(q) ? 'mit allen Einträgen Tag für Tag' : 'kurz, auf einen Blick'}</p>}
          <button type="button" className="btn" onClick={() => { setChange(true); focusSoon('#report-choice'); }}><Icon name="rename" size={16} /> Auswahl ändern</button>
        </div>
      )}
      {/* A439: vor dem Bericht sichtbar – sonst fällt eine zu kleine Zahl erst beim Arzt auf */}
      {want('medikation') && M.medsOk(p) && <><SameAsk profile={p} /><SamePart profile={p} /></>}
      {locked.length > 0 && <p className="hint hint--left">{locked.join(' und ')}: mit PIN gesperrt und deshalb nicht im Bericht. <button type="button" className="link" onClick={() => askPin(() => say('Entsperrt'))}>PIN eingeben</button></p>}
      {open && <>
        <h3 id="report-choice" tabIndex={-1}>{px ? `Was will ${px.name} sehen?` : 'Auswahl'}</h3>
        <p className="hint hint--left">{px ? 'Tippe an, was ihr besprochen habt, und speichere es. Vor dem nächsten Termin reicht es dann, oben den Namen anzutippen.' : 'Was hier gewählt ist, steht im Bericht, auch ohne Eintrag. Dann steht dort „nichts eingetragen“. Deine Auswahl bleibt für das nächste Mal.'}</p>
        <ReportChoice profile={q} one={one} edit={edit} />
        {px && !props.fixed && <ReportSpan value={r.days} onChange={span} />}
        {px && <>
          <button type="button" className="btn btn--go forwhom__save" aria-disabled={!fresh || !r.cats.length || undefined} onClick={() => { if (!fresh || !r.cats.length) return; saveReport(p.id, px, r); setDraft(null); setChange(false); say(`Gespeichert für ${px.name}`); focusSoon('#forwhom-h'); }}><Icon name="check" size={18} /> Für {px.name} speichern</button>
          {saved && <button type="button" className="btn" onClick={() => { setDraft(null); setChange(false); focusSoon('#forwhom-h'); }}>Nicht ändern</button>}
          {fresh && <p className="hint hint--left">Ohne Speichern gilt die Auswahl nur für diesen Bericht.</p>}
        </>}
        <p className="hint hint--left">Medikamente, Notizen, Workbooks, Gewohnheiten, Fragebögen und „Was mir guttut“ sind ab Werk nicht dabei. Sie kommen nur in den Bericht, wenn du sie hier antippst.</p>
      </>}
    </Sheet>
  );
}
