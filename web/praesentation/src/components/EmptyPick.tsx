/**
 * F-241 (V171, Entscheidungs-Doc „V171 – Leere Pads: Auswahl wie im leeren Tab?“, Option B, L1–L9): Leiste eines
 * leeren Sheets im Pad – unter dem ES-Zeichen wie im leeren Tab (NF-08): Rad „Art“, bei Kanban „Vorlage“, Rad
 * „Vorhandenes“ (alle Sheets jeder Art, nach Pad) und „Übernehmen“; Enter auf einem Rad übernimmt die sichtbare Raste.
 * Meldung mit „Rückgängig“ am Reiter des Pads (F-214).
 */
import { type Dispatch, type KeyboardEvent, useState } from 'react';
import type { Action } from '../workspace/useWorkspace';
import type { NoteViewKind, Workspace } from '../workspace/types';
import * as No from '../workspace/notes';
import * as ES from '../workspace/emptySheet';
import { templatesOf } from '../workspace/boardTemplates';
import { padById, sheetTitle } from '../workspace/pads';
import { DOC_TEXT } from '../workspace/terms';
import { newId } from '../workspace/workspace';
import { flash } from '../workspace/flash';
import { EMPTY_PICK_TEXT as T } from '../workspace/terms';
import { ModeWheel } from './ModeWheel';
import { MoreLine } from './MoreLine';
import { Icon } from './Icon';
import { focusShown } from './Overflow';

const KINDS: NoteViewKind[] = ['block', 'todo', 'kanban', 'eisenhower'];

function Wheel({ label, w, children }: { label: string; w: string; children: React.ReactNode }) {
  return (
    <span className="layouts__label pj__wheel ppick__wheel" data-w={w}>
      <span aria-hidden="true">{label}</span>
      {children}
    </span>
  );
}

export function EmptyPick(p: { ws: Workspace; dispatch: Dispatch<Action>; padId: string; sheetId: string; say: (t: string) => void }) {
  const { ws } = p;
  const v = No.viewById(ws, p.sheetId);
  const [kind, setKind] = useState<NoteViewKind>(v?.kind ?? 'todo');
  const [tpl, setTpl] = useState('');
  const [take, setTake] = useState('');
  const [hint, setHint] = useState('');
  if (!v || !padById(ws, p.padId)) return null;
  const choices = ES.takeChoices(ws, p.sheetId);
  // V193 (F-148 D1, W8): Dokumente als Reiter holen – der Weg ohne Ziehen (Tastatur)
  const docChoices = ES.takeDocChoices(ws);
  const tpls = templatesOf(ws);

  const run = (over: { kind?: string; tpl?: string; take?: string } = {}) => {
    const k = (over.kind ?? kind) as NoteViewKind;
    const t = over.tpl ?? tpl;
    const tk = over.take ?? take;
    const choice: ES.EmptyChoice = tk ? { take: tk } : { kind: k, ...(k === 'kanban' && t ? { tpl: t } : {}), id: newId() };
    const r = ES.replaceEmpty(ws, p.padId, p.sheetId, choice);
    if (!r.ok) return setHint(r.reason === 'same' ? T.same : T.full);
    const name = sheetTitle(r.ws, r.id) ?? '';
    const text = tk ? T.taken(name) : T.changed(name);
    p.dispatch({ type: 'padEmptySwap', id: p.padId, sheet: p.sheetId, choice });
    p.say(text);
    // Meldung am Ort: am Reiter des neuen Sheets (Fokus dorthin, dann greift die Grundregel von notify)
    window.setTimeout(() => {
      focusShown(document.querySelector<HTMLElement>(`[data-pad-id="${p.padId}"] .pad__tab.is-on`));
      flash({
        text,
        action: {
          label: T.undo,
          run: () => {
            p.dispatch({ type: 'padEmptyUndo', undo: r.undo });
            p.say(T.undone);
          },
        },
      });
    }, 60);
  };

  const enter = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' || e.altKey || e.ctrlKey || e.metaKey || !(e.target as HTMLElement).closest('.ppick__wheel')) return;
    const bar = e.currentTarget as HTMLElement;
    const at = (w: string) => bar.querySelector<HTMLElement>(`.ppick__wheel[data-w="${w}"] [role="slider"]`)?.dataset.at;
    e.preventDefault();
    e.stopPropagation();
    run({ kind: at('kind') ?? kind, tpl: at('tpl') ?? tpl, take: at('take') ?? take });
  };

  const takeName = take ? sheetTitle(ws, take) : undefined;
  const what = takeName ? T.goTake(takeName) : T.goKind(No.VIEW_BASE[kind]);
  return (
    <div className="epick">
      <div className="ppick__bar" role="group" aria-label={T.group} onKeyDownCapture={enter}>
        <Wheel label={T.kind} w="kind">
          <ModeWheel label={T.kindHint} value={kind} onChange={(k) => (setKind(k as NoteViewKind), setHint(''))} options={KINDS.map((k) => ({ id: k, name: No.VIEW_BASE[k], hint: T.kindHint }))} />
        </Wheel>
        {kind === 'kanban' && (
          <Wheel label={T.tpl} w="tpl">
            <ModeWheel label={T.tplHint} value={tpl} onChange={(t) => (setTpl(t), setHint(''))} options={[{ id: '', name: T.tplEmpty, hint: T.tplHint }, ...tpls.map((t) => ({ id: t.id, name: t.name, hint: T.tplHint }))]} />
          </Wheel>
        )}
        {choices.length + docChoices.length > 0 && (
          <Wheel label={T.take} w="take">
            <ModeWheel
              label={T.takeHint}
              value={take}
              onChange={(t) => (setTake(t), setHint(''))}
              options={[{ id: '', name: T.takeNone, hint: T.takeNoneHint }, ...choices.map(({ view: x, pad }) => ({ id: x.id, name: x.name, hint: `${pad ? T.inPad(pad) : T.noPad} · ${No.VIEW_BASE[x.kind]} · ${No.countIn(ws, x)}` })), ...docChoices.map((d) => ({ id: d.id, name: d.name, hint: `${T.docKind(DOC_TEXT.kinds[d.kind] ?? d.kind)} · ${d.pad ? T.inPad(d.pad) : T.noPad}` }))]}
            />
          </Wheel>
        )}
        <button type="button" className="newin__btn ppick__go" onClick={() => run()} title={T.goHint(what)}>
          <Icon name="check" size={16} />
          {T.go}
        </button>
      </div>
      {hint && (
        <p className="ppick__msg" role="status">
          {hint}
        </p>
      )}
      <MoreLine store="emptyPick" className="win__hint ppick__more">{T.more}</MoreLine>
    </div>
  );
}
