/**
 * V302 (Leitsatz „gleicher Aufbau“): Rad „Sortieren“ – eine Bauart für die Notiz-Bibliothek und die Dokumente-Liste,
 * Glasknopf wie alle Umschalter (ModeWheel: Hover + Scrollen, Klick oder Pfeiltasten), mit sichtbarer Beschriftung.
 * Die Wahl gilt je Liste und Gerät.
 */
import { useState } from 'react';
import { ModeWheel } from './ModeWheel';
import { LIB_TEXT } from '../workspace/terms';
import * as LS from '../workspace/listSort';

export function useNoteSort(): [LS.NoteSort, (v: LS.NoteSort) => void] {
  const [v, setV] = useState<LS.NoteSort>(() => LS.readSort().notes ?? 'created');
  return [v, (x) => (setV(x), LS.saveSort({ notes: x }))];
}
export function useDocSort(): [LS.DocSort, (v: LS.DocSort) => void] {
  const [v, setV] = useState<LS.DocSort>(() => LS.readSort().docs ?? 'saved');
  return [v, (x) => (setV(x), LS.saveSort({ docs: x }))];
}

/** V307: dasselbe Rad für „Alle Aufgaben“ (Task Desk, schmale Leiste) */
export function useTaskSort(): [LS.TaskSort, (v: LS.TaskSort) => void] {
  const [v, setV] = useState<LS.TaskSort>(() => LS.readSort().tasks ?? 'due');
  return [v, (x) => (setV(x), LS.saveSort({ tasks: x }))];
}

export function SortWheel(p: { kind: 'notes' | 'docs' | 'tasks'; value: string; onChange: (id: string) => void }) {
  const ids: readonly string[] = p.kind === 'notes' ? LS.NOTE_SORTS : p.kind === 'docs' ? LS.DOC_SORTS : LS.TASK_SORTS;
  const names = p.kind === 'notes' ? LIB_TEXT.sortNotes : p.kind === 'docs' ? LIB_TEXT.sortDocs : LIB_TEXT.sortTasks;
  const hints = p.kind === 'notes' ? LIB_TEXT.sortNotesHint : p.kind === 'docs' ? LIB_TEXT.sortDocsHint : LIB_TEXT.sortTasksHint;
  return (
    <span className="list__sort" title={LIB_TEXT.sortHint}>
      <span className="list__sortlabel" aria-hidden="true">
        {LIB_TEXT.sortLabel}
      </span>
      <ModeWheel label={p.kind === 'notes' ? LIB_TEXT.sortWheelNotes : p.kind === 'docs' ? LIB_TEXT.sortWheelDocs : LIB_TEXT.sortWheelTasks} value={p.value} onChange={p.onChange} options={ids.map((id) => ({ id, name: names[id], hint: hints[id] }))} />
    </span>
  );
}
