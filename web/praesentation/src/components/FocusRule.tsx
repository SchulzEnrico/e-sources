/**
 * F-29 Rest: Dialog „Fokusanzeige anpassen“ – Grenzen für Grün, Gelb, Orange und das Gewicht
 * weiterer Tabs. Ein Feld gilt beim Verlassen oder mit Enter; unpassende Werte werden geordnet
 * (jede Grenze über der vorigen) und das wird angesagt. Native <dialog> wie die Hilfe (NF-03).
 */
import { Icon } from './Icon';
import { useEffect, useRef, useState } from 'react';
import { FOCUS_MAX, FOCUS_RULE, TAB_WEIGHTS, type FocusRule as Rule, fixRule, focusLevel, colorOfLevel, colorWord, pointsText, ruleText } from '../workspace/focus';
import { DIALOG_TEXT, FOCUS_SHOW_TEXT as FS, TERMS } from '../workspace/terms';
import { DialogFoot } from './DialogFoot';
import { sameSnap } from '../workspace/reset';
import { loadColor } from '../workspace/workspace';
import { backdropClose } from '../workspace/backdrop';

interface Props {
  rule: Rule;
  /** Punkte gerade (Gesamtfokus), für die Vorschau. */
  points: number;
  onChange: (r: Partial<Rule> | null) => void;
  onClose: () => void;
}

type Edge = 'greenMax' | 'yellowMax' | 'orangeMax';
const EDGES: { key: Edge; level: number }[] = [
  { key: 'greenMax', level: 4 },
  { key: 'yellowMax', level: 6 },
  { key: 'orangeMax', level: 7 },
];

export function FocusRule({ rule, points, onChange, onClose }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<Record<Edge, string>>({ greenMax: String(rule.greenMax), yellowMax: String(rule.yellowMax), orangeMax: String(rule.orangeMax) });
  const [said, setSaid] = useState('');
  // F-191: Stand beim Öffnen – „Zurücksetzen“ nur, wenn sich seitdem etwas geändert hat
  const [start] = useState(rule);
  const changed = !sameSnap(start, rule);
  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    d.querySelector<HTMLInputElement>('input')?.focus();
    return () => (back?.isConnected ? back : document.querySelector<HTMLElement>('button.tb-gear'))?.focus?.();
  }, []);
  // Regel von außen (z. B. Voreinstellung) → Felder nachziehen
  useEffect(() => setDraft({ greenMax: String(rule.greenMax), yellowMax: String(rule.yellowMax), orangeMax: String(rule.orangeMax) }), [rule.greenMax, rule.yellowMax, rule.orangeMax]);

  const level = focusLevel(points, rule);
  const now = FS.now(pointsText(points), colorWord(colorOfLevel(level)));

  const apply = (key: Edge) => {
    const n = Number(draft[key].replace(',', '.'));
    if (!Number.isFinite(n) || draft[key].trim() === '') {
      setDraft((d) => ({ ...d, [key]: String(rule[key]) }));
      return setSaid(FS.numberBad);
    }
    if (Math.round(n) === rule[key]) return;
    const next = fixRule({ ...rule, [key]: n });
    onChange({ [key]: n });
    const moved = EDGES.filter((e) => (e.key === key ? next[e.key] !== Math.round(n) : next[e.key] !== rule[e.key]));
    setDraft({ greenMax: String(next.greenMax), yellowMax: String(next.yellowMax), orangeMax: String(next.orangeMax) });
    setSaid(FS.newSaid(ruleText(next), moved.map((e) => FS.edgeName[e.key])));
  };

  return (
    <dialog
      ref={dlg}
      className="help focusrule"
      aria-labelledby="focusrule-title"
      aria-describedby="focusrule-intro"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      {...backdropClose(onClose)}
    >
      <header className="help__head">
        <button type="button" className="help__x" onClick={onClose} title={FS.closeTitle} aria-label={FS.closeLabel}>
          <Icon name="close" size={14} />
        </button>
        <h2 id="focusrule-title">{FS.title}</h2>
      </header>
      <p className="help__intro" id="focusrule-intro">
        {FS.intro(TERMS.focus)}
      </p>
      <div className="help__body focusrule__body">
        {EDGES.map((e) => (
          <label key={e.key} className="focusrule__row">
            <span className="focusrule__dot" style={{ background: loadColor(e.level) }} aria-hidden="true" />
            <span className="focusrule__label">{FS.edge[e.key]}</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={FOCUS_MAX}
              step={1}
              value={draft[e.key]}
              onChange={(ev) => setDraft((d) => ({ ...d, [e.key]: ev.target.value }))}
              onBlur={() => apply(e.key)}
              onKeyDown={(ev) => ev.key === 'Enter' && apply(e.key)}
            />
            <span>{FS.points}</span>
          </label>
        ))}
        <p className="focusrule__row">
          <span className="focusrule__dot" style={{ background: loadColor(9) }} aria-hidden="true" />
          <span className="focusrule__label">{FS.red}</span>
          <span>{FS.above}</span>
        </p>
        <label className="focusrule__row">
          <span className="focusrule__dot" aria-hidden="true" />
          <span className="focusrule__label">{FS.tab}</span>
          <select value={rule.tabWeight} onChange={(ev) => onChange({ tabWeight: Number(ev.target.value) })}>
            {TAB_WEIGHTS.map((w) => (
              <option key={w} value={w}>
                {w === 0 ? FS.tabZero : FS.tabPoints(pointsText(w))}
              </option>
            ))}
          </select>
        </label>
        <p className="focusrule__now" style={{ borderColor: loadColor(level) }}>
          {now}
        </p>
        <p className="focusrule__default">
          <button
            type="button"
            onClick={() => {
              onChange(null);
              setSaid(FS.presetSaid(ruleText(FOCUS_RULE)));
            }}
          >
            {FS.preset}
          </button>
        </p>
      </div>
      <DialogFoot
        changed={changed}
        onReset={() => {
          onChange(sameSnap(start, FOCUS_RULE) ? null : start);
          setSaid(DIALOG_TEXT.resetDone);
          dlg.current?.querySelector<HTMLButtonElement>('.dialog-foot__done')?.focus();
        }}
        onDone={onClose}
      />
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </dialog>
  );
}
