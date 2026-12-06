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

export function SortWheel(p: { kind: 'notes' | 'docs'; value: string; onChange: (id: string) => void }) {
  const ids: readonly string[] = p.kind === 'notes' ? LS.NOTE_SORTS : LS.DOC_SORTS;
  const names = p.kind === 'notes' ? LIB_TEXT.sortNotes : LIB_TEXT.sortDocs;
  const hints = p.kind === 'notes' ? LIB_TEXT.sortNotesHint : LIB_TEXT.sortDocsHint;
  return (
    <span className="list__sort" title={LIB_TEXT.sortHint}>
      <span className="list__sortlabel" aria-hidden="true">
        {LIB_TEXT.sortLabel}
      </span>
      <ModeWheel label={p.kind === 'notes' ? LIB_TEXT.sortWheelNotes : LIB_TEXT.sortWheelDocs} value={p.value} onChange={p.onChange} options={ids.map((id) => ({ id, name: names[id], hint: hints[id] }))} />
    </span>
  );
}
