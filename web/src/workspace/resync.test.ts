import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as Sp from './sampleProject';
import * as M from './mspdi';
import * as Tr from './trello';
import * as Tf from './tableFiles';
import * as R from './resync';
import { createNote, notesOf, titleOf, updateNote } from './notes';
import type { Workspace } from './types';
import { projectsOf } from './projects';

const pid = Sp.SAMPLE_PROJECT;
const NOW = Date.parse('2026-11-30T12:00:00Z');
const sample = () => Sp.addSampleProject(W.defaultWorkspace(), 5);
const tasks = (ws: Workspace) => notesOf(ws).filter((n) => n.project === pid && n.state !== 'archived');
/** Blatt-Vorgang mit Dauer (kein Sammelvorgang, kein Meilenstein) */
const leaf = (ws: Workspace, k = 0) => tasks(ws).filter((n) => !n.milestone && !!n.foreign?.sent && !tasks(ws).some((c) => c.parent === n.id))[k];

/** Export wie die Oberfläche: Datei + gemerkter Stand */
function exported(ws: Workspace) {
  const e = M.exportMspdiStamped(ws, pid);
  return { xml: e.xml, ws: R.markExported(ws, pid, 'mspdi', e.xml, e.stamps, NOW) };
}
const plan = (ws: Workspace, kind: 'mspdi' | 'trello' | 'csv', text: string) => {
  const p = R.planResync(ws, pid, kind, text, NOW);
  if (!p.ok) throw new Error(p.error);
  return p;
};

describe('F-230 D Verlustfrei MS Project/iTaskX (V222)', () => {
  const T = (uid: number, extra: string) => `<Task><UID>${uid}</UID><ID>${uid}</ID>${extra}</Task>`;
  const xml = `<?xml version="1.0"?><Project xmlns="http://schemas.microsoft.com/project"><Title>Probe</Title><StartDate>2026-12-07T08:00:00</StartDate><MinutesPerDay>480</MinutesPerDay>
<Tasks><Task><UID>0</UID><ID>0</ID><Name>Probe</Name><OutlineLevel>0</OutlineLevel><Summary>1</Summary></Task>
${T(7, '<Name>Halbtag</Name><OutlineLevel>1</OutlineLevel><Duration>PT4H0M0S</Duration><ConstraintType>1</ConstraintType>')}
${T(9, '<Name>Ende fix</Name><OutlineLevel>1</OutlineLevel><Duration>PT16H0M0S</Duration><ConstraintType>6</ConstraintType><ConstraintDate>2026-12-18T17:00:00</ConstraintDate><PredecessorLink><PredecessorUID>7</PredecessorUID><Type>1</Type><LinkLag>2400</LinkLag><LagFormat>5</LagFormat></PredecessorLink>')}
${T(20, '<Name>MS</Name><OutlineLevel>1</OutlineLevel><Milestone>1</Milestone><Duration>PT0H0M0S</Duration><ConstraintType>2</ConstraintType><ConstraintDate>2026-12-21T08:00:00</ConstraintDate>')}
</Tasks><Resources><Resource><UID>3</UID><ID>1</ID><Name>Kabel</Name></Resource></Resources>
<Assignments><Assignment><UID>44</UID><TaskUID>9</TaskUID><ResourceUID>3</ResourceUID><Work>PT8H0M0S</Work></Assignment></Assignments></Project>`;
  const tag = (s: string, n: string) => [...s.matchAll(new RegExp(`<${n}>([\\s\\S]*?)</${n}>`, 'g'))].map((m) => m[1]);

  it('UIDs von Vorgängen, Ressourcen und Zuordnungen, Dauer in Stunden, Abstand und Einschränkungen bleiben', () => {
    const r = M.importMspdi(W.defaultWorkspace(), xml, { now: NOW });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const out = M.exportMspdi(r.ws, r.project);
    const ts = tag(out, 'Task');
    expect(ts.map((t) => tag(t, 'UID')[0])).toEqual(['0', '7', '9', '20']);
    expect(ts.map((t) => tag(t, 'ID')[0])).toEqual(['0', '1', '2', '3']);
    expect(ts[1]).toContain('<Duration>PT4H0M0S</Duration>');
    expect(ts[1]).toContain('<ConstraintType>1</ConstraintType>');
    expect(ts[2]).toContain('<ConstraintType>6</ConstraintType><ConstraintDate>2026-12-18T17:00:00</ConstraintDate>');
    expect(ts[2]).toContain('<LinkLag>2400</LinkLag><LagFormat>5</LagFormat>');
    expect(ts[3]).toContain('<ConstraintType>2</ConstraintType>');
    expect(tag(tag(out, 'Resource')[0], 'UID')[0]).toBe('3');
    expect(tag(tag(out, 'Assignment')[0], 'UID')[0]).toBe('44');
  });
  it('geänderte Werte gehen vor: andere Dauer und anderes „nicht vor“ schreiben E-Sources-Werte', () => {
    const r = M.importMspdi(W.defaultWorkspace(), xml, { now: NOW });
    if (!r.ok) return;
    const half = notesOf(r.ws).find((n) => n.title === 'Halbtag')!;
    const ms = notesOf(r.ws).find((n) => n.title === 'MS')!;
    let ws: Workspace = { ...r.ws, notes: r.ws.notes!.map((n) => (n.id === half.id ? { ...n, duration: 3 } : n)) };
    ws = updateNote(ws, ms.id, { notBefore: '2026-12-22' });
    const ts = tag(M.exportMspdi(ws, r.project), 'Task');
    expect(ts[1]).toContain('<Duration>PT24H0M0S</Duration>');
    expect(ts[3]).toContain('<ConstraintType>4</ConstraintType><ConstraintDate>2026-12-22T');
  });
  it('Vorgänge aus E-Sources: feste GUID aus der Id, neue UID über der höchsten', () => {
    const ws = sample();
    const n = leaf(exported(ws).ws);
    expect(M.guidOf(n.id)).toMatch(/^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/);
    expect(M.guidOf(n.id)).toBe(M.guidOf(n.id));
    expect(M.exportMspdi(ws, pid)).toContain(`<GUID>${M.guidOf(n.id)}</GUID>`);
    const e = exported(ws);
    const uid = e.ws.notes!.find((x) => x.id === n.id)!.foreign!.ms!.uid!;
    expect(uid).toBeGreaterThan(0);
    // neuer Vorgang am Anfang verschiebt die UIDs der anderen nicht
    const add = createNote(e.ws, { title: 'Neu davor', project: pid, duration: 1 });
    const again = M.exportMspdiStamped(add.ws, pid);
    expect(again.stamps.tasks.get(n.id)).toBe(uid);
    expect(again.stamps.tasks.get(add.id)).toBeGreaterThan(Math.max(...[...e.ws.notes!].map((x) => x.foreign?.ms?.uid ?? 0)));
  });
});

describe('F-230 D Abgleich MS Project (V222)', () => {
  it('Rundlauf ohne Änderung: keine Zeilen, alles gleich', () => {
    const e = exported(sample());
    const p = plan(e.ws, 'mspdi', e.xml);
    expect(p.items).toEqual([]);
    const sent = e.ws.notes!.filter((n) => n.project === pid && n.foreign?.sent?.mspdi);
    expect(sent.length).toBeGreaterThan(10);
    expect(p.same).toBe(sent.length);
  });
  it('nur in der Datei geändert → vorgewählt übernehmen; Zwischenprojekt verschwindet', () => {
    const e = exported(sample());
    const n = leaf(e.ws);
    const xml = e.xml.replace(`<Name>${titleOf(n)}</Name>`, '<Name>Neu benannt</Name>');
    const p = plan(e.ws, 'mspdi', xml);
    expect(p.items).toHaveLength(1);
    expect(p.items[0]).toMatchObject({ kind: 'changed', note: n.id, pick: true });
    expect(p.items[0].fields.map((f) => f.f)).toEqual(['name']);
    const a = R.applyResync(p, {}, e.ws, NOW);
    expect(a.changed).toBe(1);
    expect(a.ws.notes!.find((x) => x.id === n.id)!.title).toBe('Neu benannt');
    expect(projectsOf(a.ws).length).toBe(projectsOf(e.ws).length);
    expect(a.ws.notes!.length).toBe(e.ws.notes!.length);
    expect((a.ws.persons ?? []).length).toBe((e.ws.persons ?? []).length);
    // danach ist der Stand der Datei der gemeinsame: noch einmal einlesen = nichts
    expect(plan(a.ws, 'mspdi', xml).items).toEqual([]);
  });
  it('nur in E-Sources geändert → bleibt, wird nur gezählt', () => {
    const e = exported(sample());
    const n = leaf(e.ws);
    const ws = updateNote(e.ws, n.id, { title: 'Hier geändert' });
    const p = plan(ws, 'mspdi', e.xml);
    expect(p.items).toEqual([]);
    expect(p.mineOnly).toBe(1);
  });
  it('beide geändert → Konflikt, vorgewählt E-Sources; „Datei“ übernimmt', () => {
    const e = exported(sample());
    const n = leaf(e.ws);
    const ws = updateNote(e.ws, n.id, { title: 'Hier' });
    const xml = e.xml.replace(`<Name>${titleOf(n)}</Name>`, '<Name>Dort</Name>');
    const p = plan(ws, 'mspdi', xml);
    expect(p.items[0]).toMatchObject({ kind: 'conflict', note: n.id });
    expect(p.items[0].fields[0]).toMatchObject({ f: 'name', file: 'Dort', mine: 'Hier', conflict: true });
    expect(R.applyResync(p, {}, ws, NOW).ws.notes!.find((x) => x.id === n.id)!.title).toBe('Hier');
    const a = R.applyResync(p, { side: { [`${p.items[0].key}|name`]: 'file' } }, ws, NOW);
    expect(a.ws.notes!.find((x) => x.id === n.id)!.title).toBe('Dort');
    expect(a.conflicts).toBe(1);
  });
  it('neuer Vorgang in der Datei → angelegt im Projekt; gelöschter → angeboten, nicht vorgewählt, ins Archiv', () => {
    const e = exported(sample());
    const gone = leaf(e.ws, 1);
    const uidGone = e.ws.notes!.find((x) => x.id === gone.id)!.foreign!.ms!.uid!;
    let xml = e.xml.replace(new RegExp(`<Task><UID>${uidGone}</UID>[\\s\\S]*?</Task>`), '');
    xml = xml.replace('</Tasks>', '<Task><UID>900</UID><ID>99</ID><Name>Aus MS Project</Name><OutlineLevel>1</OutlineLevel><Duration>PT16H0M0S</Duration></Task></Tasks>');
    const p = plan(e.ws, 'mspdi', xml);
    const nw = p.items.find((i) => i.kind === 'new')!;
    const gn = p.items.find((i) => i.kind === 'gone')!;
    expect(nw).toMatchObject({ title: 'Aus MS Project', pick: true });
    expect(gn).toMatchObject({ note: gone.id, pick: false });
    const a0 = R.applyResync(p, {}, e.ws, NOW);
    expect(a0.added).toBe(1);
    expect(a0.archived).toBe(0);
    const added = a0.ws.notes!.find((x) => x.title === 'Aus MS Project')!;
    expect(added.project).toBe(pid);
    expect(added.duration).toBe(2);
    expect(projectsOf(a0.ws).find((x) => x.id === pid)!.order![''].includes(added.id)).toBe(true);
    const a1 = R.applyResync(p, { pick: { [gn.key]: true } }, e.ws, NOW);
    expect(a1.ws.notes!.find((x) => x.id === gone.id)!.state).toBe('archived');
  });
  it('Datei von diesem Projekt erkannt (Vorwahl „In dieses Projekt“)', () => {
    const e = exported(sample());
    expect(R.fromProject(e.ws, pid, 'mspdi', e.xml, NOW)).toBe(true);
    const other = W.defaultWorkspace();
    expect(R.fromProject(Sp.addSampleProject(other, 5), pid, 'mspdi', M.exportMspdi(sample(), pid).replace(/<GUID>[^<]*<\/GUID>/g, '').replace(/<UID>(\d+)<\/UID>/g, '<UID>9$1</UID>'), NOW)).toBe(false);
  });
});

describe('F-230 D Abgleich Trello und CSV (V222)', () => {
  it('Trello: Rundlauf ohne Änderung leer; geänderter Kartenname wird gefunden', () => {
    const ws0 = sample();
    const json = Tr.exportTrello(ws0, pid);
    const ws = R.markExported(ws0, pid, 'trello', json, undefined, NOW);
    expect(plan(ws, 'trello', json).items).toEqual([]);
    const n = leaf(ws);
    const b = JSON.parse(json) as { cards: { name: string }[] };
    const card = b.cards.find((c) => c.name === titleOf(n))!;
    card.name = 'Trello-Name';
    const p = plan(ws, 'trello', JSON.stringify(b));
    expect(p.items).toHaveLength(1);
    expect(p.items[0]).toMatchObject({ kind: 'changed', note: n.id });
    expect(R.applyResync(p, {}, ws, NOW).ws.notes!.find((x) => x.id === n.id)!.title).toBe('Trello-Name');
  });
  it('CSV: Spalte „E-Sources-Id“ findet die Zeile wieder', () => {
    const ws0 = sample();
    const csv = Tf.exportCsv(ws0, pid);
    const ws = R.markExported(ws0, pid, 'csv', csv, undefined, NOW);
    expect(plan(ws, 'csv', csv).items).toEqual([]);
    const n = leaf(ws);
    const p = plan(ws, 'csv', csv.replace(`;${titleOf(n)};`, ';CSV-Name;'));
    expect(p.items[0]).toMatchObject({ kind: 'changed', note: n.id });
    expect(p.items[0].byName).toBeUndefined();
  });
  it('Format erkennen', () => {
    expect(R.syncKindOf('a.xml', '<?xml?><Project/>')).toBe('mspdi');
    expect(R.syncKindOf('a.json', '{"cards":[]}')).toBe('trello');
    expect(R.syncKindOf('a.csv', 'Name;Dauer')).toBe('csv');
  });
});

describe('F-230 D Import merkt den Stand der Datei (V222)', () => {
  it('Import aus MS Project → später geänderte Datei: geändert, kein Konflikt; Trello ebenso', () => {
    const xml = M.exportMspdi(sample(), pid);
    const r = M.importMspdi(W.defaultWorkspace(), xml, { now: NOW });
    if (!r.ok) throw new Error('import');
    const ws = R.markImported(r.ws, r.project, 'mspdi', xml, NOW);
    const first = notesOf(ws).find((n) => n.project === r.project && n.foreign?.sent?.mspdi && !n.milestone)!;
    const p = R.planResync(ws, r.project, 'mspdi', xml.replace(`<Name>${titleOf(first)}</Name>`, '<Name>Später geändert</Name>'), NOW);
    if (!p.ok) throw new Error(p.error);
    expect(p.items.map((i) => i.kind)).toEqual(['changed']);
    const json = Tr.exportTrello(sample(), pid);
    const t = Tr.importTrello(W.defaultWorkspace(), json, { now: NOW });
    if (!t.ok) throw new Error('trello');
    const tw = R.markImported(t.ws, t.project, 'trello', json, NOW);
    const q = R.planResync(tw, t.project, 'trello', json, NOW);
    expect(q.ok && q.items).toEqual([]);
  });
  it('abgelehnte Änderung (Haken weg) bleibt beim nächsten Einlesen derselben Datei abgelehnt', () => {
    const e = exported(sample());
    const n = leaf(e.ws);
    const xml = e.xml.replace(`<Name>${titleOf(n)}</Name>`, '<Name>Nein danke</Name>');
    const p = plan(e.ws, 'mspdi', xml);
    const a = R.applyResync(p, { pick: { [p.items[0].key]: false } }, e.ws, NOW);
    expect(a.ws.notes!.find((x) => x.id === n.id)!.title).toBe(n.title);
    expect(plan(a.ws, 'mspdi', xml).items).toEqual([]);
  });
});
