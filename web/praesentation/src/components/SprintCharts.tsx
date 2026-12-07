/**
 * V213 (F-104 S8): Burndown und Velocity als Grafik – in der Ansicht „Backlog“ und in „Kennzahlen“ des Projekt-Boards.
 *
 * Wie Jira: Burndown = Rest-Points je Arbeitstag (ideal gestrichelt, Ist durchgezogen), Velocity = zugesagte und
 * erledigte Points der letzten abgeschlossenen Sprints als Säulenpaare. Zahlen stehen immer als Text an der Grafik
 * (Farbe trägt nie allein), Linien unterscheiden sich zusätzlich in der Strichart. Jede Grafik hat eine Kurzbeschreibung
 * (role="img") und darunter die Werte als Tabelle zum Aufklappen – für Bildschirmleser und zum Nachlesen.
 * Texte bleiben innerhalb der Zeichenfläche (Leitlinie „Texte in Grafiken nie über Feldränder“). Rechnung in sprints.ts.
 */
import { uiLocale } from '../workspace/lang';
import type { Project, Workspace } from '../workspace/types';
import * as Sp from '../workspace/sprints';
import { SCRUM_TEXT as T } from '../workspace/terms';
import { dayOf } from '../workspace/notes';
import { fmtDay } from './ProjectPsp';

const W = 560;
const H = 200;
const PAD = { l: 34, r: 12, t: 14, b: 30 };
const short = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.`;
const num = (v: number) => v.toLocaleString(uiLocale(), { maximumFractionDigits: 1 });
/** höchstens so viele Tagesbeschriftungen, damit nichts übereinander steht */
const MAX_LABELS = 8;

export function BurndownChart({ ws, p, sid, today = dayOf() }: { ws: Workspace; p: Project; sid: string; today?: string }) {
  const s = Sp.sprintById(p, sid);
  const bd = Sp.burndown(ws, p.id, sid, today);
  if (!s) return null;
  const head = T.burnHead(s.name);
  if (!bd || !bd.points.length) return (
    <figure className="sbc" aria-label={head}>
      <figcaption className="karch__sub">{head}</figcaption>
      <p className="lc__muted sbc__none">{T.burnNoDates}</p>
    </figure>
  );
  if (!bd.total) return (
    <figure className="sbc" aria-label={head}>
      <figcaption className="karch__sub">{head}</figcaption>
      <p className="lc__muted sbc__none">{T.burnNoPoints}</p>
    </figure>
  );
  const pts = bd.points;
  const n = pts.length;
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  // Punkt i liegt am Ende des Tages i; links steht der Anfang (Umfang voll)
  const x = (i: number) => PAD.l + (iw * (i + 1)) / n;
  const x0 = PAD.l;
  const y = (v: number) => PAD.t + ih * (1 - v / bd.total);
  const ideal = `${x0},${y(bd.total)} ${pts.map((q, i) => `${x(i)},${y(q.ideal)}`).join(' ')}`;
  const act = pts.map((q, i) => ({ q, i })).filter(({ q }) => q.actual !== undefined);
  const actual = act.length ? `${x0},${y(bd.total)} ${act.map(({ q, i }) => `${x(i)},${y(q.actual!)}`).join(' ')}` : '';
  const last = act[act.length - 1]?.q;
  const step = Math.max(1, Math.ceil(n / MAX_LABELS));
  const ticks = [0, Math.round(bd.total / 2), bd.total].filter((v, i, a) => a.indexOf(v) === i);
  const desc = T.burnAria(s.name, bd.total, last?.actual, last ? fmtDay(last.day) : undefined, last?.ideal);
  return (
    <figure className="sbc" aria-label={head}>
      <figcaption className="karch__sub">{head}</figcaption>
      <svg className="sbc__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={desc} preserveAspectRatio="xMidYMid meet">
        {ticks.map((v) => (
          <g key={v}>
            <line className="sbc__grid" x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} />
            <text className="sbc__tick" x={PAD.l - 6} y={y(v) + 4} textAnchor="end">{v}</text>
          </g>
        ))}
        {pts.map((q, i) =>
          i % step === step - 1 || i === n - 1 ? (
            <text key={q.day} className="sbc__tick" x={Math.min(x(i), W - PAD.r - 16)} y={H - 10} textAnchor="middle">{short(q.day)}</text>
          ) : null,
        )}
        <polyline className="sbc__ideal" points={ideal} />
        {actual && <polyline className="sbc__actual" points={actual} />}
        {act.map(({ q, i }) => (
          <circle key={q.day} className="sbc__dot" cx={x(i)} cy={y(q.actual!)} r={3} />
        ))}
        {last && (() => {
          // Zahl rechts oberhalb des letzten Punkts, am rechten Rand links davon – nie über den Rand
          const lx = x(act[act.length - 1].i);
          const right = lx > W - PAD.r - 40;
          return (
            <text className="sbc__val" x={right ? lx - 7 : lx + 7} y={Math.max(y(last.actual!) - 6, PAD.t + 10)} textAnchor={right ? 'end' : 'start'}>{num(last.actual!)}</text>
          );
        })()}
      </svg>
      <p className="sbc__legend">
        <span className="sbc__key sbc__key--actual" aria-hidden="true" /> {T.burnActual}
        <span className="sbc__key sbc__key--ideal" aria-hidden="true" /> {T.burnIdeal}
        <span className="lc__muted"> · {T.burnTotal(bd.total)}</span>
      </p>
      <details className="sbc__table">
        <summary>{T.asTable}</summary>
        <table className="pc__table">
          <thead>
            <tr><th scope="col">{T.colDay}</th><th scope="col">{T.burnIdeal}</th><th scope="col">{T.burnActual}</th></tr>
          </thead>
          <tbody>
            {pts.map((q) => (
              <tr key={q.day}><th scope="row">{fmtDay(q.day)}</th><td>{num(q.ideal)}</td><td>{q.actual !== undefined ? num(q.actual) : '–'}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

export function VelocityChart({ p }: { p: Project }) {
  const vel = Sp.velocity(p);
  if (!vel.rows.length) return <p className="sb__vel">{T.velocity(0, 0)}</p>;
  const n = vel.rows.length;
  const max = Math.max(1, ...vel.rows.map((r) => Math.max(r.committed, r.done)));
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b - 10;
  const slot = iw / n;
  const bw = Math.min(28, slot / 3);
  const y = (v: number) => PAD.t + 10 + ih * (1 - v / max);
  const avgY = y(vel.average);
  const label = (t: string) => (t.length > 12 ? `${t.slice(0, 11)}…` : t);
  const desc = T.velAria(vel.average, n, vel.rows.map((r) => T.velRow(r.name, r.committed, r.done)).join('; '));
  return (
    <figure className="sbc" aria-label={T.velHead}>
      <figcaption className="karch__sub">{T.velocity(vel.average, n)}</figcaption>
      <svg className="sbc__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={desc} preserveAspectRatio="xMidYMid meet">
        <line className="sbc__grid" x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} />
        <text className="sbc__tick" x={PAD.l - 6} y={y(max) + 4} textAnchor="end">{max}</text>
        <text className="sbc__tick" x={PAD.l - 6} y={y(0) + 4} textAnchor="end">0</text>
        {vel.rows.map((r, i) => {
          const cx = PAD.l + slot * i + slot / 2;
          return (
            <g key={r.id}>
              <rect className="sbc__bar sbc__bar--committed" x={cx - bw - 2} y={y(r.committed)} width={bw} height={Math.max(0, y(0) - y(r.committed))} />
              <rect className="sbc__bar sbc__bar--done" x={cx + 2} y={y(r.done)} width={bw} height={Math.max(0, y(0) - y(r.done))} />
              <text className="sbc__val" x={cx - bw / 2 - 2} y={y(r.committed) - 4} textAnchor="middle">{r.committed}</text>
              <text className="sbc__val" x={cx + bw / 2 + 2} y={y(r.done) - 4} textAnchor="middle">{r.done}</text>
              <text className="sbc__tick" x={cx} y={H - 10} textAnchor="middle">{label(r.name)}</text>
            </g>
          );
        })}
        <line className="sbc__avg" x1={PAD.l} x2={W - PAD.r} y1={avgY} y2={avgY} />
      </svg>
      <p className="sbc__legend">
        <span className="sbc__key sbc__key--committed" aria-hidden="true" /> {T.velCommitted}
        <span className="sbc__key sbc__key--done" aria-hidden="true" /> {T.velDone}
        <span className="sbc__key sbc__key--avg" aria-hidden="true" /> {T.velAvg(vel.average)}
      </p>
      <details className="sbc__table">
        <summary>{T.asTable}</summary>
        <table className="pc__table">
          <thead>
            <tr><th scope="col">{T.colSprintName}</th><th scope="col">{T.velCommitted}</th><th scope="col">{T.velDone}</th></tr>
          </thead>
          <tbody>
            {vel.rows.map((r) => (
              <tr key={r.id}><th scope="row">{r.name}</th><td>{r.committed}</td><td>{r.done}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** Für „Kennzahlen“ im Projekt-Board: Burndown des laufenden (sonst zuletzt abgeschlossenen) Sprints und Velocity. */
export function SprintStats({ ws, p }: { ws: Workspace; p: Project }) {
  if (!Sp.scrumOn(p) || !Sp.sprintsOf(p).length) return null;
  const closed = Sp.sprintsOf(p).filter((s) => s.state === 'closed' && s.closed).sort((a, b) => b.closed!.at - a.closed!.at);
  const s = Sp.activeSprint(p) ?? closed[0];
  return (
    <section className="sbc__pair" aria-label={T.statsHead}>
      {s && <BurndownChart ws={ws} p={p} sid={s.id} />}
      <VelocityChart p={p} />
    </section>
  );
}
