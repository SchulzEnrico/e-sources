/**
 * A372 (Enrico 18.12. 07:54 „Bevor der Bericht erstellt wird, sollte man aus/abwählen können, was im Bericht alles aufgeführt werden soll“):
 * Fenster vor Bericht, Tagesbericht und Ansicht beim Arzttermin. Gewähltes steht immer im Bericht, ohne Eintrag mit „nichts eingetragen“.
 * Die Auswahl ist dieselbe wie unten im Überblick und bleibt im Profil (`view`) für das nächste Mal.
 */
import * as D from '../model/data';
import { agreed } from '../model/habits';
import * as Mi from '../model/mind';
import * as S from '../model/stats';
import { update } from '../model/store';
import { KINDS } from '../model/vitals';
import { PdfButton } from './PdfButton';
import { shut } from '../model/pin';
import { askPin } from './Pin';
import { Sheet } from './Sheet';

export function ReportSheet(props: { state: D.State; profile: D.Profile; days: string[]; go: 'pdf' | 'show'; onShow: () => void; onClose: () => void }) {
  const { state, profile: p, days } = props; const one = days.length === 1;
  const want = (c: S.CatId) => S.inReport(p, c);
  const edit = (f: (x: D.Profile) => D.Profile) => update((s) => D.editProfile(s, p.id, f));
  const cats = S.reportCats(p); const none = !cats.some((c) => want(c.id));
  const kinds = KINDS.filter((k) => p.vitals?.some((v) => v.kind === k.id));
  const { meds, rest } = S.habitChoices();
  const chips = (legend: string, l: { id: string; name: string }[], on: (id: string) => boolean, flip: (id: string) => void) => (
    <fieldset className="chips"><legend>{legend}</legend>{l.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={on(x.id)} onClick={() => flip(x.id)}>{x.name}</button>)}</fieldset>
  );
  const name = props.go === 'show' ? 'Beim Arzttermin zeigen' : one ? 'Tagesbericht als PDF' : 'Bericht als PDF';
  const foot = props.go === 'pdf'
    ? <PdfButton label={one ? 'Tagesbericht erstellen' : 'Bericht erstellen'} hint={none ? 'Wähl mindestens einen Bereich.' : 'Nicht verschlüsselt.'} off={none} make={(m) => m.healthPdf(state, p, days, want)} />
    : <button type="button" className="go" aria-disabled={none || undefined} onClick={() => !none && props.onShow()}>Jetzt zeigen</button>;
  return (
    <Sheet title="Was soll in den Bericht?" sub={`${name} · ${S.spanText(days)}`} place="Bericht wählen" onClose={props.onClose} foot={foot}>
      <p className="hint hint--left">Was hier gewählt ist, steht im Bericht, auch ohne Eintrag. Dann steht dort „nichts eingetragen“. Deine Auswahl bleibt für das nächste Mal.</p>
      {chips('Bereiche', cats, (id) => want(id as S.CatId), (id) => { const go = () => edit((x) => S.toggleCat(x, id as S.CatId)); if (S.isLocked(id as S.CatId) && shut(p)) askPin(() => { if (!p.view?.on?.includes(id)) go(); }); else go(); })}
      {want('mind') && chips('Fragebögen zum Befinden', [{ id: Mi.MIND_ANSWERS, name: 'Einzelne Antworten mitnehmen' }], () => Mi.mindAnswersOn(p), () => edit(Mi.toggleMindAnswers))}
      {want('mind') && <p className="hint hint--left">Ohne diesen Haken stehen nur Bogen, Tag, Summe und der Satz aus der Quelle im Bericht.</p>}
      {want('koerper') && kinds.length > 1 && chips('Welche Körperwerte?', kinds, (id) => S.vitalOn(p, id), (id) => edit((x) => S.toggleVital(x, id)))}
      {want('gewohn') && (agreed(p) ? <>
        {chips('Welche Medikamente?', meds, (id) => S.habitOn(p, id), (id) => edit((x) => S.toggleHabit(x, id)))}
        {chips('Welche Gewohnheiten?', rest, (id) => S.habitOn(p, id), (id) => edit((x) => S.toggleHabit(x, id)))}
      </> : <p className="hint hint--left">Gewohnheiten und Medikamente sind in ES-zen noch nicht eingerichtet. Im Bericht steht dann „nicht eingerichtet“. Einrichten kannst du sie unter Eintragen › Gewohnheiten.</p>)}
      <p className="hint hint--left">Medikamente, Notizen, Workbooks, Gewohnheiten, Fragebögen und „Was mir guttut“ sind ab Werk nicht dabei. Sie kommen nur in den Bericht, wenn du sie hier antippst.</p>
    </Sheet>
  );
}
