/**
 * F-253 Schritt 2 (V226, Doc V225 R3/R4, entschieden 08:06): Fenster „Gliederung“ einer Formular-Vorlage.
 * Je Blatt eine Zeile: Nummer, Titel, Untertitel, ICB-Bezug, Format, Haken „im Bericht“. Ziehen oder Alt/⌥+Pfeil
 * hoch/runter verschiebt, Alt/⌥+Pfeil rechts/links rückt ein und aus; Rad „Nummern“ Automatisch · Eigene.
 * Mitgelieferte Vorlagen zuerst kopieren („Kopie anlegen und anpassen“). Meldungen und Rückgängig am Ort (tell).
 */
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import type { FormDef, FormTemplate, Project, Workspace } from '../workspace/types';
import * as Fk from '../workspace/formKit';
import * as Ol from '../workspace/outline';
import * as Oi from '../workspace/outlineImport';
import { readZip } from '../workspace/zipRead';
import { readDocx } from '../workspace/docxRead';
import { newId } from '../workspace/workspace';
import { wrongFile } from '../workspace/fileKind';
import { OUTLINE_TEXT as T } from '../workspace/terms';
import { ModeWheel } from './ModeWheel';
import { Icon } from './Icon';

type Run = (o: Fk.FormOp | Ol.OutlineAction) => void;

export function OutlinePanel({ id, ws, p, run, tell, onClose }: { id: string; ws: Workspace; p: Project; run: Run; tell: (t: string, undo?: () => void) => void; onClose: () => void }) {
  const tid = p.forms?.template ?? Fk.GPM_D_ID;
  const tpl: FormTemplate = Fk.templatesOf(ws).find((t) => t.id === tid) ?? Fk.GPM_D;
  const builtIn = Ol.isBuiltIn(tpl.id);
  const nums = Fk.outlineNumbers(tpl);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  // Nach Verschieben steht der Fokus wieder auf derselben Zeile (NF-03)
  useEffect(() => {
    if (!focusId) return;
    listRef.current?.querySelector<HTMLElement>(`[data-ol="${CSS.escape(focusId)}"]`)?.focus();
    setFocusId(null);
  }, [focusId, tpl]);

  const snap = (): FormTemplate => JSON.parse(JSON.stringify(tpl)) as FormTemplate;
  const edit = (e: Ol.OutlineOp, msg: string, keep?: string) => {
    if (!Ol.editOutline(ws, tpl.id, e)) return;
    const before = snap();
    run({ op: 'outline', tid: tpl.id, edit: e });
    tell(msg, () => (run({ op: 'outlineUndo', template: before, at: Date.now() }), tell(T.undone)));
    if (keep) setFocusId(keep);
  };
  const copy = () => {
    if ((ws.formTemplates?.length ?? 0) >= Fk.TEMPLATES_MAX) return tell(T.copyFull);
    const name = Ol.copyName(ws, tpl.name);
    const nid = newId();
    run({ op: 'copyTemplate', pid: p.id, from: tpl.id, name, id: nid, at: Date.now() });
    tell(T.copied(name), () => (run({ op: 'outlineUndo', template: { ...snap(), id: nid, name }, pid: p.id, prevTemplate: tpl.id, at: Date.now() }), tell(T.undone)));
  };
  const rowKey = (e: KeyboardEvent<HTMLLIElement>, f: FormDef) => {
    if (builtIn || !e.altKey || e.target !== e.currentTarget) return;
    const map: Record<string, () => void> = {
      ArrowUp: () => edit({ kind: 'move', form: f.id, by: -1 }, T.moved(f.name), f.id),
      ArrowDown: () => edit({ kind: 'move', form: f.id, by: 1 }, T.moved(f.name), f.id),
      ArrowRight: () => edit({ kind: 'indent', form: f.id, by: 1 }, T.indented(f.name, Math.min(2, (f.depth ?? 0) + 1)), f.id),
      ArrowLeft: () => edit({ kind: 'indent', form: f.id, by: -1 }, T.indented(f.name, Math.max(0, (f.depth ?? 0) - 1)), f.id),
    };
    const go = map[e.key];
    if (!go) return;
    e.preventDefault();
    e.stopPropagation();
    go();
  };
  const commitText = (f: FormDef, key: 'name' | 'sub' | 'chapter', v: string) => {
    if ((key === 'name' && (!v.trim() || v.trim() === f.name)) || (key === 'sub' && v.trim() === (f.sub ?? '')) || (key === 'chapter' && v.trim() === f.chapter)) return;
    edit({ kind: 'text', form: f.id, [key]: v }, T.changed(key === 'name' ? v.trim() : f.name));
  };
  const enterBlur = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') (e.preventDefault(), e.currentTarget.blur());
  };
  const first = tpl.forms.findIndex((f) => f.id !== 'cover');
  // F-253 Schritt 4 B (V228): Vorlage als Datei sichern und einlesen
  const fileRef = useRef<HTMLInputElement>(null);
  const save = () => {
    const url = URL.createObjectURL(new Blob([Ol.templateFile(tpl)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = Ol.templateFileName(tpl);
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    tell(T.exported(tpl.name));
  };
  const load = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const text = await file.text();
    const r = Ol.readTemplateFile(ws, text, newId());
    if ('error' in r) return tell(wrongFile(text, 'outline') ?? T.importError[r.error]);
    const t = r.template;
    run({ op: 'importTemplate', pid: p.id, template: t, at: Date.now() });
    tell(T.imported(t.name, t.forms.length), () => (run({ op: 'outlineUndo', template: t, pid: p.id, prevTemplate: tpl.id, at: Date.now() }), tell(T.undone)));
  };

  // F-253 Schritt 4 A (V229): Gliederung aus einem Dokument (PDF, Word, Markdown) – Vorschlag prüfen, dann als Vorlage anlegen
  const docRef = useRef<HTMLInputElement>(null);
  const docBtn = useRef<HTMLButtonElement>(null);
  const propHead = useRef<HTMLParagraphElement>(null);
  const [prop, setProp] = useState<{ file: string; pr: Oi.OutlineProposal } | null>(null);
  const [reading, setReading] = useState(false);
  const readDoc = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const kind = Oi.importKind(file.name, file.type);
    if (!kind) return tell(T.docError.kind);
    setReading(true);
    tell(T.docReading(file.name));
    try {
      let heads: Oi.Heading[] = [];
      let source: Oi.ImportSource = 'markdown';
      let title = '';
      if (kind === 'pdf') {
        const r = await Oi.headingsFromPdf(new Uint8Array(await file.arrayBuffer()));
        if (typeof r === 'string') return tell(T.docError[r]);
        ({ heads, source, title } = r);
      } else if (kind === 'word') {
        const w = Oi.headingsFromWord(await readDocx(readZip(await file.arrayBuffer())));
        heads = w.heads;
        source = w.styles ? 'word-styles' : 'word-text';
      } else {
        const text = await file.text();
        heads = Oi.headingsFromMarkdown(text);
        source = /^\s{0,3}#{1,6}\s/m.test(text) ? 'markdown' : 'text';
      }
      const pr = Oi.proposeOutline(heads, title || Oi.baseName(file.name), source);
      if (!pr.items.length) return tell(T.docError.empty);
      setProp({ file: file.name, pr });
      tell(T.docFound(file.name, pr.items.length, T.docSource[source] ?? ''));
      window.setTimeout(() => propHead.current?.focus(), 0);
    } catch {
      tell(T.docError.broken);
    } finally {
      setReading(false);
    }
  };
  const setItem = (k: number, patch: Partial<Oi.OutlineItem>) =>
    setProp((x) => (x ? { ...x, pr: { ...x.pr, items: x.pr.items.map((it, i) => (i === k ? { ...it, ...patch } : it)) } } : x));
  const dropProp = () => {
    setProp(null);
    tell(T.propDropped);
    window.setTimeout(() => docBtn.current?.focus(), 0);
  };
  const createProp = () => {
    if (!prop) return;
    const t = Oi.templateFromProposal(ws, prop.pr, newId());
    if (typeof t === 'string') return tell(T.docError[t]);
    run({ op: 'importTemplate', pid: p.id, template: t, at: Date.now() });
    setProp(null);
    tell(T.propCreated(t.name, t.forms.length - 1), () => (run({ op: 'outlineUndo', template: t, pid: p.id, prevTemplate: tpl.id, at: Date.now() }), tell(T.undone)));
    window.setTimeout(() => docBtn.current?.focus(), 0);
  };
  const sheets = Oi.assignableSheets();

  return (
    <div id={id} className="pjf__panel ol" role="group" aria-labelledby={`${id}-h`} onKeyDown={(e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      // offener Vorschlag geht nicht durch Esc verloren – Esc springt zu seiner Überschrift
      if (prop) propHead.current?.focus();
      else onClose();
    }}>
      <p id={`${id}-h`} className="ol__head">{T.head(tpl.name)}</p>
      <p className="help__text">{T.term}</p>
      {builtIn ? (
        <p className="ol__builtin">
          {T.builtIn(tpl.name)}{' '}
          <button type="button" className="fbq__save" onClick={copy}>{T.copy}</button>
        </p>
      ) : (
        <div className="ol__bar">
          <label className="ol__name">
            <span className="fbq__label">{T.name}</span>
            <input type="text" key={tpl.name} defaultValue={tpl.name} maxLength={60} onKeyDown={enterBlur} onBlur={(e) => {
              const v = e.currentTarget.value.trim();
              if (v && v !== tpl.name && !Fk.templatesOf(ws).some((t) => t.id !== tpl.id && t.name.toLowerCase() === v.toLowerCase())) edit({ kind: 'rename', name: v }, T.renamed(v));
              else e.currentTarget.value = tpl.name;
            }} />
          </label>
          <span className="layouts__label pj__wheel" title={T.numbersHint}>
            <span aria-hidden="true">{T.numbers}</span>
            <ModeWheel label={T.numbers} wrap={false} value={tpl.auto ? 'auto' : 'own'}
              onChange={(v) => edit({ kind: 'auto', on: v === 'auto' }, v === 'auto' ? T.numbersNowAuto : T.numbersNowOwn)}
              options={[{ id: 'auto', name: T.numbersAuto, hint: T.numbersHint }, { id: 'own', name: T.numbersOwn, hint: T.numbersHint }]} />
          </span>
        </div>
      )}
      {!builtIn && <p className="menu__hint ol__keys">{T.keysHint}</p>}
      <div className="ol__cols" aria-hidden="true">
        <span>{T.colNo}</span><span>{T.colTitle} · {T.colSub}</span><span>{T.colIcb}</span><span>{T.colFormat}</span><span>{T.colShown}</span>
      </div>
      <ol ref={listRef} className="ol__list" aria-label={T.head(tpl.name)}>
        {tpl.forms.map((f, i) => {
          const no = f.off ? '–' : nums.get(f.id) ?? f.chapter;
          const cover = f.id === 'cover';
          const fixed = builtIn || cover;
          return (
            <li key={f.id} data-ol={f.id} tabIndex={0} className={`ol__row is-d${f.depth ?? 0}${f.off ? ' is-off' : ''}${drag === f.id ? ' is-drag' : ''}`}
              aria-label={`${T.rowLabel(no, f.name)}${f.off ? ` – ${T.colShown}: nein` : ''}`}
              aria-keyshortcuts={fixed ? undefined : 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight'}
              draggable={!fixed}
              onKeyDown={(e) => rowKey(e, f)}
              onDragStart={(e) => (setDrag(f.id), e.dataTransfer.setData('text/plain', f.id), (e.dataTransfer.effectAllowed = 'move'))}
              onDragEnd={() => setDrag(null)}
              onDragOver={(e) => drag && drag !== f.id && !cover && e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const from = tpl.forms.findIndex((x) => x.id === drag);
                const g = tpl.forms[from];
                setDrag(null);
                if (from < 0 || !g || from === i) return;
                edit({ kind: 'move', form: g.id, by: i - from }, T.moved(g.name), g.id);
              }}
            >
              <span className="ol__grip" aria-hidden="true">{fixed ? '' : '⠿︎'}</span>
              {tpl.auto || fixed ? (
                <span className="ol__no">{no}</span>
              ) : (
                <input className="ol__no" type="text" key={`n${f.chapter}`} defaultValue={f.chapter} maxLength={12} aria-label={`${T.colNo} – ${f.name}`} onKeyDown={enterBlur} onBlur={(e) => commitText(f, 'chapter', e.currentTarget.value)} />
              )}
              <span className="ol__texts">
                {fixed ? <span className="ol__title">{cover ? `${f.name} (${T.cover})` : f.name}</span> : (
                  <input className="ol__title" type="text" key={`t${f.name}`} defaultValue={f.name} maxLength={80} aria-label={`${T.colTitle} – ${no}`} onKeyDown={enterBlur} onBlur={(e) => commitText(f, 'name', e.currentTarget.value)} />
                )}
                {fixed ? (f.sub ? <span className="ol__sub">{f.sub}</span> : null) : (
                  <input className="ol__sub" type="text" key={`s${f.sub ?? ''}`} defaultValue={f.sub ?? ''} maxLength={160} placeholder={T.subPlaceholder} aria-label={`${T.colSub} – ${f.name}`} onKeyDown={enterBlur} onBlur={(e) => commitText(f, 'sub', e.currentTarget.value)} />
                )}
              </span>
              <span className="ol__icb" title={T.icbHint}>{f.icb ?? ''}</span>
              <span className="ol__fmt">{T.formats[f.figure ? 'figure' : Ol.formatOf(f)] ?? ''}</span>
              <span className="ol__shown">
                <input type="checkbox" checked={!f.off} disabled={fixed} aria-label={`${T.colShown} – ${f.name}`}
                  onChange={(e) => edit({ kind: 'off', form: f.id, off: !e.target.checked }, e.target.checked ? T.shown(f.name) : T.hidden(f.name))} />
              </span>
              {!fixed && (
                <span className="ol__btns">
                  <button type="button" className="help__run" aria-label={`${T.up} – ${f.name}`} title={`${T.up} (Alt/⌥+↑)`} disabled={i <= first} onClick={() => edit({ kind: 'move', form: f.id, by: -1 }, T.moved(f.name), f.id)}><Icon name="chevronUp" size={12} /></button>
                  <button type="button" className="help__run" aria-label={`${T.down} – ${f.name}`} title={`${T.down} (Alt/⌥+↓)`} disabled={i === tpl.forms.length - 1} onClick={() => edit({ kind: 'move', form: f.id, by: 1 }, T.moved(f.name), f.id)}><Icon name="chevronDown" size={12} /></button>
                  <button type="button" className="help__run" aria-label={`${T.outdent} – ${f.name}`} title={`${T.outdent} (Alt/⌥+←)`} disabled={!f.depth} onClick={() => edit({ kind: 'indent', form: f.id, by: -1 }, T.indented(f.name, Math.max(0, (f.depth ?? 0) - 1)), f.id)}>‹︎</button>
                  <button type="button" className="help__run" aria-label={`${T.indent} – ${f.name}`} title={`${T.indent} (Alt/⌥+→)`} disabled={(f.depth ?? 0) >= 2} onClick={() => edit({ kind: 'indent', form: f.id, by: 1 }, T.indented(f.name, Math.min(2, (f.depth ?? 0) + 1)), f.id)}>›︎</button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <div className="ol__file" role="group" aria-labelledby={`${id}-fh`}>
        <p id={`${id}-fh`} className="ol__filehead">{T.fileHead}</p>
        <p className="help__text">{T.fileTerm}</p>
        <button type="button" className="help__run" title={T.exportHint} onClick={save}>
          <Icon name="download" size={13} /> {T.exportBtn}
        </button>
        <button type="button" className="help__run" title={T.importHint} onClick={() => fileRef.current?.click()}>
          <Icon name="upload" size={13} /> {T.importBtn}
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden aria-hidden="true" tabIndex={-1} onChange={(e) => void load(e.currentTarget)} />
      </div>
      <div className="ol__file" role="group" aria-labelledby={`${id}-dh`}>
        <p id={`${id}-dh`} className="ol__filehead">{T.docHead}</p>
        <p className="help__text">{T.docTerm}</p>
        <button ref={docBtn} type="button" className="help__run" title={T.docHint} disabled={reading} aria-busy={reading || undefined} onClick={() => docRef.current?.click()}>
          <Icon name="upload" size={13} /> {T.docBtn}
        </button>
        <input ref={docRef} type="file" accept=".pdf,application/pdf,.docx,.docm,.md,.markdown,.txt,text/markdown,text/plain" hidden aria-hidden="true" tabIndex={-1} onChange={(e) => void readDoc(e.currentTarget)} />
        {prop && (() => {
          const items = prop.pr.items;
          const taken = items.filter((x) => x.take).length;
          const usedBy = new Map(items.map((x, i) => [x.take ? x.sheet : undefined, i] as const).filter(([s]) => !!s));
          const all = taken === items.length;
          return (
            <div className="oli" role="group" aria-labelledby={`${id}-ph`}>
              <p id={`${id}-ph`} ref={propHead} tabIndex={-1} className="ol__filehead oli__head">{T.propHead(taken, items.length)} · {prop.file}</p>
              <label className="ol__name">
                <span className="fbq__label">{T.propName}</span>
                <input type="text" value={prop.pr.name} maxLength={54} onChange={(e) => setProp({ ...prop, pr: { ...prop.pr, name: e.currentTarget.value } })} />
              </label>
              <p className="menu__hint">{T.propKeys} {T.propNumbers(prop.pr.numbered)}</p>
              <label className="oli__all">
                <input type="checkbox" checked={all} ref={(el) => el && (el.indeterminate = !all && taken > 0)}
                  onChange={(e) => setProp({ ...prop, pr: { ...prop.pr, items: items.map((x) => ({ ...x, take: e.currentTarget.checked })) } })} />
                {' '}{T.propAll}
              </label>
              <ol className="oli__list" aria-label={T.propHead(taken, items.length)}>
                {items.map((it, k) => (
                  <li key={k} className={`oli__row is-d${it.depth}${it.take ? '' : ' is-off'}`}>
                    <input type="checkbox" checked={it.take} aria-label={`${T.propTake} – ${it.chapter} ${it.title}`.trim()} onChange={(e) => setItem(k, { take: e.currentTarget.checked })} />
                    {prop.pr.numbered ? (
                      <input className="oli__no" type="text" value={it.chapter} maxLength={12} aria-label={`${T.colNo} – ${it.title}`} onChange={(e) => setItem(k, { chapter: e.currentTarget.value })} />
                    ) : <span className="oli__no" aria-hidden="true" />}
                    <input className="oli__title" type="text" value={it.title} maxLength={80} aria-label={`${T.colTitle} – ${it.chapter || k + 1}`} onChange={(e) => setItem(k, { title: e.currentTarget.value })} />
                    <span className="oli__btns">
                      <button type="button" className="help__run" aria-label={`${T.outdent} – ${it.title}`} title={T.outdent} disabled={!it.depth} onClick={() => setItem(k, { depth: Math.max(0, it.depth - 1) as 0 | 1 | 2 })}>‹︎</button>
                      <button type="button" className="help__run" aria-label={`${T.indent} – ${it.title}`} title={T.indent} disabled={it.depth >= 2 || k === 0 || it.depth > items[k - 1].depth} onClick={() => setItem(k, { depth: Math.min(2, it.depth + 1) as 0 | 1 | 2 })}>›︎</button>
                    </span>
                    <label className="oli__sheet">
                      <span className="sr-only">{T.propSheet} – {it.title}</span>
                      <span aria-hidden="true" className="fbq__label">{T.propSheet}</span>
                      <select value={it.sheet ?? ''} disabled={!it.take} onChange={(e) => setItem(k, { sheet: e.currentTarget.value || undefined })}>
                        <option value="">{T.propText}</option>
                        {sheets.map((f) => {
                          const other = usedBy.get(f.id);
                          const busy = other !== undefined && other !== k;
                          return <option key={f.id} value={f.id} disabled={busy}>{`${f.chapter} ${f.name}${busy ? ` ${T.propUsed}` : ''}`}</option>;
                        })}
                      </select>
                    </label>
                  </li>
                ))}
              </ol>
              <div className="oli__bar">
                <button type="button" className="fbq__save" title={T.propCreateHint} disabled={!taken} onClick={createProp}>{T.propCreate}</button>
                <button type="button" className="help__run" onClick={dropProp}>{T.propDrop}</button>
              </div>
            </div>
          );
        })()}
      </div>
      <button type="button" className="help__run" onClick={onClose}>{T.close}</button>
    </div>
  );
}
