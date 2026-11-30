/**
 * V215 (F-104): Zeile zum laufenden Sprint – Name, Ziel, Zeitraum, „n von m Points erledigt · k Stories offen“.
 * Gemeinsam für das Projekt-Board (ProjectKanban, auch ohne Board) und persönliche Kanban-Sheets auf einem gebundenen
 * Desk (Inside, Doc V211 S12) – überall gleicher Aufbau (NF-08). `extra` hängt einen Hinweis an (Zählung, Herkunft).
 */
import type { ReactNode } from 'react';
import type { Project, Sprint, Workspace } from '../workspace/types';
import * as Sp from '../workspace/sprints';
import { SCRUM_TEXT as ST, TERMS } from '../workspace/terms';
import { fmtDay } from './ProjectPsp';

const explain = (t: string) => t.split(' = ').slice(1).join(' = ') || t;

export function SprintLine({ ws, p, run, extra }: { ws: Workspace; p: Project; run: Sprint; extra?: ReactNode }) {
  const tasks = Sp.sprintTasks(ws, p.id, run.id);
  const sum = Sp.sumOf(tasks);
  const open = tasks.filter((n) => n.state !== 'done' && n.state !== 'archived').length;
  return (
    <p className="pkb__sprint" title={explain(TERMS.sprint ?? '')}>
      <strong>{ST.boardHead(run.name, run.goal, run.start ? fmtDay(run.start) : '…', run.end ? fmtDay(run.end) : '…')}</strong>
      <span>{ST.boardSum(sum.done, sum.points, open)}</span>
      {extra}
    </p>
  );
}
