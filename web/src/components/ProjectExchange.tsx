/**
 * F-230 (V118 Bauplan 4, V119 Bauplan 5, F10): Export und Import „ohne Verlust“ für MS Project, iTaskX und andere Planer
 * (MSPDI-XML) sowie Trello (Board als JSON-Datei, F3). Im Steckbrief neben „Eigener Desk“ und im ⋮ am Desk.
 * „Exportieren …“ fragt am Ort nach dem Format (vorgewählt: woher das Projekt kam); „Importieren …“ erkennt XML bzw.
 * Trello-JSON selbst. Import legt immer ein neues Projekt an (F4); gibt es Personen schon, fragt E-Sources am Ort, ob
 * zusammengeführt wird (F5). .mpp-Dateien: Hinweis „In MS Project als XML speichern“ (F8).
 * Meldungen am Ort mit Rückgängig (#perfekte Fokussierung), alles mit der Tastatur bedienbar.
 */
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { Workspace } from '../workspace/types';
import * as Mx from '../workspace/mspdi';
import * as Tr from '../workspace/trello';
import * as Tf from '../workspace/tableFiles';
import { APP_VERSION } from '../workspace/feedback';
import { projectById } from '../workspace/projects';
import { EXCHANGE_TEXT as T } from '../workspace/terms';
import { MIRROR_TEXT } from '../workspace/terms';

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
type Kind = 'mspdi' | 'trello' | 'csv' | 'ics' | 'asana' | 'jira';
const EXT: Record<Kind, string> = { mspdi: '.xml', trello: '.trello.json', csv: '.csv', ics: '.ics', asana: '.asana.csv', jira: '.jira.csv' };
const fileName = (s: string, kind: Kind) => `${s.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'Projekt'}${EXT[kind]}`;

/** V120 (F-230 Schritt 3): Meldung eines Imports mit Rückgängig (stellt den Stand vor dem Import her – Projekt und Desk weg). */
export type ImportMsg = { text: string; undo: () => void };

type Ask = { kind: Kind; text: string; name: string; clashes: string[]; merge: Set<string> };

/**
 * Export/Import mit Rückfrage am Ort. `tell(text, undo?)` zeigt die Meldung dort, wo bedient wurde;
 * `onImported` bekommt das neue Projekt (z. B. zeigen, eigener Desk).
 */
export function useExchange(ws: Workspace, dispatch: (a: Action) => void, tell: (text: string, undo?: () => void) => void, onImported?: (pid: string, name: string, sheet?: string, msg?: ImportMsg) => void) {
  const input = useRef<HTMLInputElement>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  /** Formatwahl beim Export (Projekt-Id) */
  const [pick, setPick] = useState<string | null>(null);

  const exportAs = (pid: string, kind: Kind) => {
    setPick(null);
    const p = projectById(ws, pid);
    if (!p) return;
    const gen = `E-Sources ${APP_VERSION}`;
    const name = fileName(p.name, kind);
    if (kind === 'trello') download(name, Tr.exportTrello(ws, pid, { generator: gen }), 'application/json');
    else if (kind === 'csv') download(name, Tf.exportCsv(ws, pid), 'text/csv;charset=utf-8');
    else if (kind === 'ics') download(name, Tf.exportIcs(ws, pid, { generator: gen }), 'text/calendar;charset=utf-8');
    else if (kind === 'asana') download(name, Tf.exportAsanaCsv(ws, pid), 'text/csv;charset=utf-8');
    else if (kind === 'jira') download(name, Tf.exportJiraCsv(ws, pid), 'text/csv;charset=utf-8');
    else download(name, Mx.exportMspdi(ws, pid, { generator: gen }), 'application/xml');
    // V216 (F-104): beim XML-Export sagen, in welchen Feldern Sprint und Story Points stehen
    const sf = kind === 'mspdi' ? Mx.mspdiScrumFields(ws, pid) : null;
    const scrumSaid = sf && (sf.sprint || sf.points) ? ` ${T.exportedScrum(sf.sprint && Mx.fieldLabel(sf.sprint.field), sf.points && Mx.fieldLabel(sf.points.field))}` : '';
    tell(kind === 'asana' ? T.exportedAsana(name) : kind === 'jira' ? T.exportedJira(name) : kind === 'trello' ? T.exportedTrello(name) : kind === 'csv' ? T.exportedCsv(name) : kind === 'ics' ? T.exportedIcs(name) : T.exported(name) + scrumSaid);
  };
  const exportProject = (pid: string) => {
    setAsk(null);
    setPick(pid);
  };
  const run = (a: Pick<Ask, 'kind' | 'text' | 'name'>, merge: string[]) => {
    setAsk(null);
    const before = ws;
    // V141 (F-230 F7): CSV/Excel und iCal – neues Projekt; V148: gleiche Namen nur nach Rückfrage zusammen
    if (a.kind === 'csv' || a.kind === 'ics') {
      const r = a.kind === 'csv' ? Tf.importCsv(ws, a.text, { name: a.name, merge }) : Tf.importIcs(ws, a.text, { name: a.name });
      if (!r.ok) return tell(T.error[r.error]);
      dispatch({ type: 'exchange', ws: r.ws });
      const pj = projectById(r.ws, r.project)!;
      const said = T.importedTable(pj.name, r.tasks, r.links, r.persons, a.kind) + (r.skipped ? ` ${T.skipped(r.skipped)}` : '') + (r.sprints || r.stories ? ` ${T.scrumIn(r.sprints ?? 0, r.stories ?? 0)}` : '');
      const undo = () => dispatch({ type: 'exchange', ws: before });
      tell(said, undo);
      onImported?.(r.project, pj.name, undefined, { text: said, undo });
      return;
    }
    if (a.kind === 'trello') {
      const r = Tr.importTrello(ws, a.text, { merge, name: a.name });
      if (!r.ok) return tell(T.error[r.error] + (r.detail ? ` (${r.detail})` : ''));
      dispatch({ type: 'exchange', ws: r.ws });
      const pj = projectById(r.ws, r.project)!;
      const over = r.notes.find((n) => n.startsWith('listsOver:'));
      const said = T.importedTrello(pj.name, r.cards, r.lists, r.checklists, r.persons, r.merged.length, r.kept) + (over ? ` ${T.listsOver(Number(over.split(':')[1]))}` : '') + mirrorSaid(r.notes);
      const undo = () => dispatch({ type: 'exchange', ws: before });
      tell(said, undo);
      // V120 (F-230 Schritt 3): Meldung samt Rückgängig geht mit auf den neuen Desk
      onImported?.(r.project, pj.name, r.view, { text: said, undo });
      return;
    }
    const r = Mx.importMspdi(ws, a.text, { merge, name: a.name });
    if (!r.ok) return tell(T.error[r.error] + (r.detail ? ` (${r.detail})` : ''));
    dispatch({ type: 'exchange', ws: r.ws });
    const pj = projectById(r.ws, r.project)!;
    const tooMany = r.notes.find((n) => n.startsWith('calTooMany:'));
    const said = T.imported(pj.name, r.tasks, r.links, r.persons, r.merged.length, r.kept) + (tooMany ? ` ${T.calTooMany(Number(tooMany.split(':')[1]))}` : '') + (r.sprints || r.stories ? ` ${T.scrumIn(r.sprints, r.stories)}` : '');
    const undo = () => dispatch({ type: 'exchange', ws: before });
    tell(said, undo);
    onImported?.(r.project, pj.name, undefined, { text: said, undo });
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (/\.mpp$/i.test(f.name)) return tell(T.mpp);
    const text = await f.text();
    const kind: Kind = Tf.isIcs(text) || /\.ics$/i.test(f.name) ? 'ics' : /\.(csv|tsv|txt)$/i.test(f.name) ? 'csv' : /\.json$/i.test(f.name) || Tr.isTrello(text) ? 'trello' : 'mspdi';
    if (kind === 'ics') return run({ kind, text, name: f.name }, []);
    // V148: auch CSV fragt bei gleichnamigen Personen nach (wie XML/Trello, F5)
    const clashes = kind === 'csv' ? Tf.csvNameClashes(ws, text) : kind === 'trello' ? Tr.trelloNameClashes(ws, text) : Mx.mspdiNameClashes(ws, text);
    if (clashes.length) return setAsk({ kind, text, name: f.name, clashes, merge: new Set(clashes) });
    run({ kind, text, name: f.name }, []);
  };
  const esc = (close: () => void) => (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  };

  const from = pick ? projectById(ws, pick)?.foreign?.from?.kind : undefined;
  const node: ReactNode = (
    <>
      <input
        ref={input}
        type="file"
        hidden
        accept=".xml,.mpp,.json,.csv,.tsv,.ics,application/xml,text/xml,application/json,text/csv,text/calendar"
        aria-label={T.import}
        onChange={(e) => {
          void onFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {pick && (
        <div className="pjx__ask" role="group" aria-label={T.pickHead} onKeyDown={esc(() => (setPick(null), tell(T.exportCancelled)))}>
          <p className="fbq__label">{T.pickHead}</p>
          <span className="pjx__btns pjx__btns--col">
            <button type="button" className={`help__run${from !== 'trello' ? ' lc__primary' : ''}`} autoFocus={from !== 'trello'} title={T.exportMspdiHint} onClick={() => exportAs(pick, 'mspdi')}>
              {T.pickMspdi}
            </button>
            <button type="button" className={`help__run${from === 'trello' ? ' lc__primary' : ''}`} autoFocus={from === 'trello'} title={T.exportTrelloHint} onClick={() => exportAs(pick, 'trello')}>
              {T.pickTrello}
            </button>
            <button type="button" className="help__run" title={T.exportCsvHint} onClick={() => exportAs(pick, 'csv')}>
              {T.pickCsv}
            </button>
            <button type="button" className="help__run" title={T.exportIcsHint} onClick={() => exportAs(pick, 'ics')}>
              {T.pickIcs}
            </button>
            <button type="button" className="help__run" title={T.exportAsanaHint} onClick={() => exportAs(pick, 'asana')}>
              {T.pickAsana}
            </button>
            <button type="button" className="help__run" title={T.exportJiraHint} onClick={() => exportAs(pick, 'jira')}>
              {T.pickJira}
            </button>
          </span>
          <p className="lc__muted">{T.pickHint}</p>
          <span className="pjx__btns">
            <button type="button" className="help__run" onClick={() => (setPick(null), tell(T.exportCancelled))}>
              {T.askCancel}
            </button>
          </span>
        </div>
      )}
      {ask && (
        <div className="pjx__ask" role="group" aria-label={T.askHead} onKeyDown={esc(() => (setAsk(null), tell(T.cancelled)))}>
          <p className="fbq__label">{T.askHead}</p>
          <ul className="pjx__list">
            {ask.clashes.map((n) => (
              <li key={n}>
                <label>
                  <input
                    type="checkbox"
                    checked={ask.merge.has(n)}
                    onChange={(e) => {
                      const merge = new Set(ask.merge);
                      if (e.target.checked) merge.add(n);
                      else merge.delete(n);
                      setAsk({ ...ask, merge });
                    }}
                  />{' '}
                  {T.askOne(n)}
                </label>
              </li>
            ))}
          </ul>
          <p className="lc__muted">{T.askHint}</p>
          <span className="pjx__btns">
            <button type="button" className="help__run lc__primary" autoFocus onClick={() => run(ask, [...ask.merge])}>
              {T.askGo}
            </button>
            <button type="button" className="help__run" onClick={() => (setAsk(null), tell(T.cancelled))}>
              {T.askCancel}
            </button>
          </span>
        </div>
      )}
    </>
  );
  return { exportProject, pickImport: () => (setPick(null), input.current?.click()), node };
}

/** V127 (F-231 K9): Spiegelkarten in der Import-Meldung nennen. */
function mirrorSaid(notes: string[]): string {
  const n = (k: string) => Number(notes.find((x) => x.startsWith(`${k}:`))?.split(':')[1] ?? 0);
  return (n('mirrors') ? ` ${MIRROR_TEXT.imported(n('mirrors'))}` : '') + (n('mirrorsOpen') ? ` ${MIRROR_TEXT.importedOpen(n('mirrorsOpen'))}` : '');
}
