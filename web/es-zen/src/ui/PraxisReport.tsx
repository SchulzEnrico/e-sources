/** A437 (Enrico 21.12. 09:24): Auswahlknöpfe für den Bericht – im Fenster „Was soll in den Bericht?“ und an jeder Praxis dieselben. */
import { useState } from 'react';
import * as D from '../model/data';
import { agreed } from '../model/habits';
import type { Praxis, PraxisReport } from '../model/meds';
import { putPraxis } from '../model/meds';
import * as Mi from '../model/mind';
import { shut } from '../model/pin';
import * as R from '../model/praxisReport';
import * as S from '../model/stats';
import { update } from '../model/store';
import { KINDS } from '../model/vitals';
import { askPin } from './Pin';
import { Sheet } from './Sheet';

const Chips = (props: { legend: string; l: readonly { id: string; name: string }[]; on: (id: string) => boolean; flip: (id: string) => void }) => (
  <fieldset className="chips"><legend>{props.legend}</legend>{props.l.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={props.on(x.id)} onClick={() => props.flip(x.id)}>{x.name}</button>)}</fieldset>
);

/** `profile` = Profil mit der Auswahl, die gerade gilt (allgemein oder für die Praxis) */
export function ReportChoice({ profile: p, one, edit }: { profile: D.Profile; /** Tagesbericht: dort stehen die Einträge ohnehin */ one?: boolean; edit: (f: (x: D.Profile) => D.Profile) => void }) {
  const want = (c: S.CatId) => S.inReport(p, c); const kinds = KINDS.filter((k) => p.vitals?.some((v) => v.kind === k.id)); const { meds, rest } = S.habitChoices();
  return (
    <>
      <Chips legend="Bereiche" l={S.reportCats(p)} on={(id) => want(id as S.CatId)} flip={(id) => { const go = () => edit((x) => S.toggleCat(x, id as S.CatId)); if (S.isLocked(id as S.CatId) && shut(p)) askPin(() => { if (!p.view?.on?.includes(id)) go(); }); else go(); }} />
      {want('mind') && <Chips legend="Fragebögen zum Befinden" l={[{ id: Mi.MIND_ANSWERS, name: 'Einzelne Antworten mitnehmen' }]} on={() => Mi.mindAnswersOn(p)} flip={() => edit(Mi.toggleMindAnswers)} />}
      {want('mind') && <p className="hint hint--left">Ohne diesen Haken stehen nur Bogen, Tag, Summe und der Satz aus der Quelle im Bericht.</p>}
      {want('koerper') && kinds.length > 1 && <Chips legend="Welche Körperwerte?" l={kinds} on={(id) => S.vitalOn(p, id)} flip={(id) => edit((x) => S.toggleVital(x, id))} />}
      {want('gewohn') && (agreed(p) ? <>
        <Chips legend="Welche Medikamente?" l={meds} on={(id) => S.habitOn(p, id)} flip={(id) => edit((x) => S.toggleHabit(x, id))} />
        <Chips legend="Welche Gewohnheiten?" l={rest} on={(id) => S.habitOn(p, id)} flip={(id) => edit((x) => S.toggleHabit(x, id))} />
      </> : <p className="hint hint--left">Gewohnheiten und Medikamente sind in ES-zen noch nicht eingerichtet. Im Bericht steht dann „nicht eingerichtet“. Einrichten kannst du sie unter Eintragen › Gewohnheiten.</p>)}
      {!one && <Chips legend="Wie ausführlich?" l={[{ id: S.DAY_LIST, name: 'Alle Einträge Tag für Tag anhängen' }]} on={() => S.dayListOn(p)} flip={() => edit(S.toggleDayList)} />}
      {!one && !S.dayListOn(p) && <p className="hint hint--left">Kurz gehalten: Werte, Kurven und Medikamente auf einen Blick. Notizen, Nährwerte und Workbooks stehen immer Tag für Tag, wenn du sie wählst.</p>}
    </>
  );
}
/** Zeitraum für diese Praxis – ohne Wahl gilt der Zeitraum, der im Überblick eingestellt ist */
export function ReportSpan({ value, onChange }: { value?: number; onChange: (days: number | undefined) => void }) {
  return <Chips legend="Welcher Zeitraum?" l={[{ id: '0', name: 'Wie im Überblick' }, ...R.REPORT_SPANS.map((x) => ({ id: String(x.days), name: x.name }))]} on={(id) => String(value ?? 0) === id} flip={(id) => onChange(Number(id) || undefined)} />;
}
export const saveReport = (id: string, x: Praxis, report: PraxisReport) => update((s) => D.editProfile(s, id, (y) => putPraxis(y, { ...x, report })));

/** An der Praxis selbst (Ärztliche Empfehlungen › Meine Praxen): festlegen, was dort im Bericht stehen soll */
export function PraxisReportSheet({ profile: p, x, onClose }: { profile: D.Profile; x: Praxis; onClose: () => void }) {
  const [r, setR] = useState<PraxisReport>(x.report ?? R.NO_REPORT); const none = !r.cats.length;
  return (
    <Sheet title="Was soll in den Bericht?" sub={`Für ${x.name}`} place="Bericht für Praxis" onClose={onClose} foot={<button type="button" className="go" aria-disabled={none || undefined} onClick={() => { if (none) return; saveReport(p.id, x, r); onClose(); }}>Speichern</button>}>
      <p className="hint hint--left">Tippe an, was du mit {x.name} besprochen hast. Im Überblick wählst du dann vor dem Termin nur noch „{x.name}“ aus.</p>
      <ReportChoice profile={R.withReport(p, r)} edit={(f) => setR((o) => R.readReport(f(R.withReport(p, o)), o.days))} />
      <ReportSpan value={r.days} onChange={(days) => setR((o) => { const { days: _d, ...rest } = o; return days ? { ...rest, days } : rest; })} />
    </Sheet>
  );
}
