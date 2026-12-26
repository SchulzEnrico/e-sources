/**
 * V175 (F-157, Option B): Schema-Bild zu einem Begriff – gezeichnet, keine Bilddatei. Das erklärte Teil trägt
 * `is-hi` (Akzentfarbe), alle anderen Teile bleiben ruhig. Nummern im Bild, die Legende steht darunter als Liste
 * (B6, lesbar auf dem Telefon, für Bildschirmleser als Liste). Farben nur über Design-Variablen (App.css `.tpic`),
 * damit hell, dunkel, Kontrast und die Akzentfarbe von selbst gelten.
 */
import { useId } from 'react';
import { type PicPart, type TermPic as Pic, PIC_TEXT, picAlt, picLegend, picNumber } from '../workspace/termPics';

interface Props {
  pic: Pic;
  /** Begriff, zu dem das Bild gehört (für die Bildunterschrift) */
  term: string;
}

export function TermPic({ pic, term }: Props) {
  const id = useId();
  const legend = picLegend(pic);
  const c = (p: PicPart, base = 'tpic__part') => (p === pic.hi ? `${base} is-hi` : base);
  const no = (p: PicPart) => legend.find((l) => l.part === p)?.n ?? 0;
  const num = (p: PicPart, x: number, y: number) => (
    <g className={p === pic.hi ? 'tpic__num is-hi' : 'tpic__num'}>
      <circle cx={x} cy={y} r="8" />
      <text x={x} y={y + 3.5} textAnchor="middle">
        {no(p)}
      </text>
    </g>
  );
  return (
    <figure className="tpic" aria-labelledby={`${id}-cap`}>
      <svg viewBox="0 0 320 200" role="img" aria-label={picAlt(pic)} className="tpic__svg" focusable="false">
        {pic.kind === 'chain' && (
          <>
            <rect className={c('desk')} x="4" y="4" width="312" height="192" rx="8" />
            <rect className={c('slot', 'tpic__slot')} x="12" y="28" width="92" height="160" rx="6" />
            <rect className="tpic__slot" x="112" y="28" width="100" height="160" rx="6" />
            <rect className="tpic__slot" x="220" y="28" width="88" height="160" rx="6" />
            <rect className={c('portal')} x="118" y="36" width="88" height="144" rx="6" />
            <rect className={c('tab')} x="124" y="48" width="24" height="12" rx="3" />
            <rect className="tpic__part" x="151" y="48" width="24" height="12" rx="3" />
            <rect className="tpic__part" x="178" y="48" width="24" height="12" rx="3" />
            <rect className={c('source', 'tpic__fill')} x="124" y="66" width="76" height="106" rx="4" />
            <rect className="tpic__part" x="234" y="44" width="68" height="112" rx="6" />
            <rect className={c('stack', 'tpic__part tpic__solid')} x="226" y="56" width="68" height="112" rx="6" />
            {num('desk', 18, 16)}
            {num('slot', 26, 42)}
            {num('stack', 240, 70)}
            {num('portal', 206, 180)}
            {num('tab', 136, 42)}
            {num('source', 162, 122)}
          </>
        )}
        {pic.kind === 'modes' && (
          <>
            {/* V195: vier Desk-Ansichten in der Reihenfolge des Rads – Sources · Notes & Docs · Tasks · Projects (A531) */}
            <g>
              <rect className={c('deskMode')} x="6" y="24" width="74" height="140" rx="6" />
              <rect className="tpic__slot" x="11" y="32" width="30" height="124" rx="4" />
              <rect className="tpic__slot" x="45" y="32" width="30" height="124" rx="4" />
              <rect className="tpic__part tpic__solid" x="23" y="70" width="40" height="44" rx="4" />
              {num('deskMode', 43, 180)}
            </g>
            <g>
              <rect className={c('notesMode')} x="84" y="24" width="74" height="140" rx="6" />
              <rect className="tpic__part tpic__solid" x="89" y="32" width="30" height="124" rx="4" />
              <rect className="tpic__part tpic__solid" x="123" y="32" width="30" height="124" rx="4" />
              {num('notesMode', 121, 180)}
            </g>
            <g>
              <rect className={c('taskMode')} x="162" y="24" width="74" height="140" rx="6" />
              <rect className="tpic__part" x="167" y="32" width="64" height="10" rx="3" />
              <rect className="tpic__part tpic__solid" x="167" y="46" width="38" height="110" rx="4" />
              <rect className="tpic__part" x="170" y="52" width="9" height="40" rx="2" />
              <rect className="tpic__part" x="181" y="52" width="9" height="28" rx="2" />
              <rect className="tpic__part" x="192" y="52" width="9" height="20" rx="2" />
              <rect className="tpic__part tpic__solid" x="209" y="46" width="22" height="110" rx="4" />
              <line className="tpic__line" x1="213" y1="58" x2="227" y2="58" />
              <line className="tpic__line" x1="213" y1="70" x2="227" y2="70" />
              <line className="tpic__line" x1="213" y1="82" x2="224" y2="82" />
              {num('taskMode', 199, 180)}
            </g>
            <g>
              <rect className={c('projectMode')} x="240" y="24" width="74" height="140" rx="6" />
              <rect className="tpic__part" x="245" y="32" width="22" height="124" rx="4" />
              <line className="tpic__line" x1="249" y1="44" x2="263" y2="44" />
              <line className="tpic__line" x1="249" y1="56" x2="263" y2="56" />
              <line className="tpic__line" x1="249" y1="68" x2="263" y2="68" />
              <rect className="tpic__part tpic__solid" x="271" y="32" width="38" height="124" rx="4" />
              <line className="tpic__line" x1="276" y1="48" x2="304" y2="48" />
              <line className="tpic__line" x1="276" y1="60" x2="298" y2="60" />
              <line className="tpic__line" x1="276" y1="72" x2="304" y2="72" />
              {num('projectMode', 277, 180)}
            </g>
          </>
        )}
        {pic.kind === 'float' && (
          <>
            <rect className={c('desk')} x="4" y="4" width="312" height="192" rx="8" />
            <rect className="tpic__slot" x="12" y="16" width="118" height="172" rx="6" />
            <rect className="tpic__slot" x="136" y="16" width="118" height="172" rx="6" />
            <rect className={c('pad', 'tpic__part tpic__solid tpic__float')} x="48" y="52" width="150" height="112" rx="6" />
            <rect className={c('sheet')} x="56" y="60" width="40" height="12" rx="3" />
            <rect className="tpic__part" x="100" y="60" width="40" height="12" rx="3" />
            <rect className="tpic__part" x="144" y="60" width="40" height="12" rx="3" />
            <line className="tpic__line" x1="60" y1="90" x2="186" y2="90" />
            <line className="tpic__line" x1="60" y1="104" x2="170" y2="104" />
            <line className="tpic__line" x1="60" y1="118" x2="180" y2="118" />
            <rect className={c('dock', 'tpic__part tpic__solid')} x="262" y="12" width="46" height="176" rx="6" />
            <rect className="tpic__part" x="268" y="24" width="34" height="28" rx="4" />
            <rect className="tpic__part" x="268" y="58" width="34" height="28" rx="4" />
            {num('desk', 18, 16)}
            {num('pad', 198, 52)}
            {num('sheet', 76, 58)}
            {num('dock', 285, 110)}
          </>
        )}
        {pic.kind === 'cockpit' && (
          <>
            <rect className="tpic__part" x="4" y="4" width="312" height="192" rx="8" />
            <rect className={c('cockpit', 'tpic__part tpic__solid tpic__float')} x="28" y="20" width="264" height="160" rx="8" />
            <rect className={c('radar', 'tpic__fill')} x="40" y="40" width="240" height="72" rx="6" />
            <rect className="tpic__part" x="56" y="50" width="72" height="52" rx="3" />
            <line className="tpic__line" x1="92" y1="50" x2="92" y2="102" />
            <line className="tpic__line" x1="56" y1="76" x2="128" y2="76" />
            <rect className="tpic__part" x="144" y="50" width="72" height="52" rx="3" />
            <line className="tpic__line" x1="180" y1="50" x2="180" y2="102" />
            <line className="tpic__line" x1="48" y1="132" x2="272" y2="132" />
            <line className="tpic__line" x1="48" y1="148" x2="240" y2="148" />
            <line className="tpic__line" x1="48" y1="164" x2="256" y2="164" />
            {num('cockpit', 28, 20)}
            {num('radar', 252, 76)}
          </>
        )}
        {pic.kind === 'library' && (
          <>
            <rect className="tpic__part" x="8" y="16" width="160" height="168" rx="6" />
            <rect className="tpic__part" x="16" y="24" width="144" height="16" rx="4" />
            <path className={c('star', 'tpic__part tpic__solid')} d="M148 26l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4-3.9-3.8 5.4-.8z" />
            <rect className="tpic__fill" x="16" y="48" width="144" height="128" rx="4" />
            <path className="tpic__arrow" d="M168 96h28" />
            <path className="tpic__arrowhead" d="M196 91l8 5-8 5z" />
            <rect className={c('library', 'tpic__part tpic__solid')} x="208" y="40" width="104" height="128" rx="6" />
            <line className="tpic__line" x1="218" y1="70" x2="300" y2="70" />
            <line className="tpic__line" x1="218" y1="90" x2="292" y2="90" />
            <line className="tpic__line" x1="218" y1="110" x2="300" y2="110" />
            <line className="tpic__line" x1="218" y1="130" x2="284" y2="130" />
            {num('star', 130, 32)}
            {num('library', 222, 52)}
          </>
        )}
        {pic.kind === 'adjust' && (
          <>
            <rect className="tpic__part" x="4" y="4" width="312" height="192" rx="8" />
            <rect className="tpic__part" x="12" y="10" width="296" height="18" rx="4" />
            <rect className={c('view', 'tpic__part tpic__solid')} x="136" y="12" width="48" height="14" rx="7" />
            <rect className={c('adjust', 'tpic__part')} x="12" y="36" width="178" height="74" rx="4" />
            <rect className="tpic__part" x="196" y="36" width="112" height="74" rx="4" />
            <rect className="tpic__part" x="12" y="116" width="178" height="52" rx="4" />
            <rect className="tpic__part" x="196" y="116" width="112" height="52" rx="4" />
            <path className="tpic__arrow" d="M150 73h28" />
            <path className="tpic__arrowhead" d="M178 68l8 5-8 5z" />
            <rect className={c('adjust', 'tpic__part tpic__solid')} x="60" y="176" width="200" height="16" rx="4" />
            {num('view', 196, 19)}
            {num('adjust', 72, 184)}
          </>
        )}
        {pic.kind === 'stage' && (
          <>
            <rect className="tpic__part" x="4" y="4" width="228" height="192" rx="8" />
            <rect className="tpic__part" x="10" y="10" width="216" height="16" rx="4" />
            <rect className={c('launcher', 'tpic__part tpic__solid')} x="196" y="12" width="26" height="12" rx="6" />
            <rect className="tpic__slot" x="10" y="32" width="52" height="158" rx="6" />
            <rect className={c('mainStage', 'tpic__slot')} x="68" y="32" width="104" height="158" rx="6" />
            <path className={c('mainStage', 'tpic__fill')} d="M104 32h32l12 14H92z" />
            <rect className="tpic__part tpic__solid" x="74" y="46" width="92" height="138" rx="5" />
            <line className="tpic__line" x1="84" y1="70" x2="156" y2="70" />
            <line className="tpic__line" x1="84" y1="86" x2="146" y2="86" />
            <line className="tpic__line" x1="84" y1="102" x2="152" y2="102" />
            <rect className="tpic__slot" x="178" y="32" width="48" height="158" rx="6" />
            <path className="tpic__arrow" d="M222 18h59v26" />
            <path className="tpic__arrowhead" d="M276 44l5 8 5-8z" />
            <rect className={c('browser', 'tpic__part tpic__solid')} x="248" y="54" width="66" height="108" rx="6" />
            <rect className="tpic__part" x="252" y="58" width="26" height="9" rx="3" />
            <line className="tpic__line" x1="248" y1="72" x2="314" y2="72" />
            <rect className="tpic__fill" x="254" y="78" width="54" height="78" rx="3" />
            {num('mainStage', 86, 60)}
            {num('launcher', 184, 18)}
            {num('browser', 281, 118)}
          </>
        )}
        {pic.kind === 'sheets' && (
          <>
            <g>
              <rect className={c('kanban')} x="8" y="24" width="96" height="140" rx="6" />
              <rect className="tpic__slot" x="14" y="32" width="26" height="124" rx="3" />
              <rect className="tpic__slot" x="44" y="32" width="26" height="124" rx="3" />
              <rect className="tpic__slot" x="74" y="32" width="26" height="124" rx="3" />
              <rect className="tpic__part tpic__solid" x="17" y="40" width="20" height="14" rx="2" />
              <rect className="tpic__part tpic__solid" x="17" y="58" width="20" height="14" rx="2" />
              <rect className="tpic__part tpic__solid" x="47" y="40" width="20" height="14" rx="2" />
              <rect className="tpic__part tpic__solid" x="77" y="40" width="20" height="14" rx="2" />
              {num('kanban', 56, 180)}
            </g>
            <g>
              <rect className={c('todo')} x="112" y="24" width="96" height="140" rx="6" />
              <rect className="tpic__part tpic__solid" x="120" y="40" width="10" height="10" rx="2" />
              <line className="tpic__line" x1="138" y1="45" x2="196" y2="45" />
              <rect className="tpic__part tpic__solid" x="120" y="62" width="10" height="10" rx="2" />
              <line className="tpic__line" x1="138" y1="67" x2="186" y2="67" />
              <rect className="tpic__part" x="120" y="84" width="10" height="10" rx="2" />
              <line className="tpic__line" x1="138" y1="89" x2="198" y2="89" />
              <rect className="tpic__part" x="120" y="106" width="10" height="10" rx="2" />
              <line className="tpic__line" x1="138" y1="111" x2="180" y2="111" />
              {num('todo', 160, 180)}
            </g>
            <g>
              <rect className={c('eisenhower')} x="216" y="24" width="96" height="140" rx="6" />
              <line className="tpic__line" x1="264" y1="32" x2="264" y2="156" />
              <line className="tpic__line" x1="222" y1="94" x2="306" y2="94" />
              <rect className="tpic__part tpic__solid" x="224" y="40" width="34" height="12" rx="2" />
              <rect className="tpic__part tpic__solid" x="270" y="40" width="34" height="12" rx="2" />
              <rect className="tpic__part tpic__solid" x="224" y="102" width="34" height="12" rx="2" />
              {num('eisenhower', 264, 180)}
            </g>
          </>
        )}
        {pic.kind === 'spaces' && (
          <>
            {/* A507: links Space mit Case und seinen Portalen, rechts der Desk mit seinem Layout – der Case ruft Portale auf, mehr nicht */}
            <rect className={c('space')} x="4" y="4" width="136" height="192" rx="8" />
            <rect className={c('case', 'tpic__fill')} x="20" y="30" width="104" height="122" rx="6" />
            <rect className="tpic__part tpic__solid" x="34" y="54" width="76" height="38" rx="4" />
            <line className="tpic__line" x1="42" y1="66" x2="98" y2="66" />
            <line className="tpic__line" x1="42" y1="78" x2="84" y2="78" />
            <rect className="tpic__part tpic__solid" x="34" y="102" width="76" height="38" rx="4" />
            <line className="tpic__line" x1="42" y1="114" x2="98" y2="114" />
            <line className="tpic__line" x1="42" y1="126" x2="84" y2="126" />
            <rect className="tpic__fill" x="20" y="164" width="104" height="22" rx="6" />
            <path className="tpic__arrow" d="M126 97h40" />
            <path className="tpic__arrowhead" d="M174 97l-9 -5v10z" />
            <rect className={c('layout')} x="180" y="4" width="136" height="192" rx="8" />
            <rect className="tpic__slot" x="190" y="30" width="54" height="156" rx="3" />
            <rect className="tpic__slot" x="252" y="30" width="54" height="74" rx="3" />
            <rect className="tpic__slot" x="252" y="112" width="54" height="74" rx="3" />
            {num('space', 18, 16)}
            {num('case', 34, 42)}
            {num('layout', 194, 16)}
          </>
        )}
        {pic.kind === 'psp' && (
          <>
            <rect className={c('psp')} x="4" y="4" width="312" height="192" rx="8" />
            <rect className="tpic__part tpic__solid" x="120" y="16" width="80" height="24" rx="4" />
            <path className="tpic__arrow" d="M160 40v12M70 52h180M70 52v10M250 52v10" />
            <rect className={c('summaryTask', 'tpic__part tpic__solid')} x="30" y="62" width="80" height="24" rx="4" />
            <rect className="tpic__part tpic__solid" x="210" y="62" width="80" height="24" rx="4" />
            <path className="tpic__arrow" d="M40 86v52M40 108h10M40 138h10M220 86v52M220 108h10M220 138h10" />
            <rect className={c('projectTask')} x="50" y="98" width="64" height="20" rx="3" />
            <rect className="tpic__part" x="50" y="128" width="64" height="20" rx="3" />
            <rect className="tpic__part" x="230" y="98" width="64" height="20" rx="3" />
            <rect className="tpic__part" x="230" y="128" width="64" height="20" rx="3" />
            <rect className="tpic__part tpic__solid" x="54" y="102" width="16" height="12" rx="2" />
            <rect className={c('pspCode', 'tpic__part tpic__solid')} x="54" y="132" width="16" height="12" rx="2" />
            <rect className="tpic__part tpic__solid" x="234" y="102" width="16" height="12" rx="2" />
            <rect className="tpic__part tpic__solid" x="234" y="132" width="16" height="12" rx="2" />
            <line className="tpic__line" x1="76" y1="108" x2="106" y2="108" />
            <line className="tpic__line" x1="76" y1="138" x2="100" y2="138" />
            <line className="tpic__line" x1="256" y1="108" x2="286" y2="108" />
            <line className="tpic__line" x1="256" y1="138" x2="280" y2="138" />
            {num('psp', 18, 16)}
            {num('summaryTask', 22, 74)}
            {num('projectTask', 124, 108)}
            {num('pspCode', 124, 138)}
          </>
        )}
        {pic.kind === 'gantt' && (
          <>
            <rect className={c('gantt')} x="4" y="4" width="312" height="192" rx="8" />
            <line className="tpic__line" x1="12" y1="32" x2="308" y2="32" />
            <path className="tpic__arrow" d="M92 12v176M150 26v6M210 26v6M270 26v6" />
            <line className="tpic__line" x1="16" y1="46" x2="80" y2="46" />
            <line className="tpic__line" x1="16" y1="72" x2="74" y2="72" />
            <line className="tpic__line" x1="16" y1="98" x2="78" y2="98" />
            <line className="tpic__line" x1="16" y1="124" x2="70" y2="124" />
            <line className="tpic__line" x1="16" y1="150" x2="76" y2="150" />
            <rect className={c('criticalPath', 'tpic__part tpic__solid')} x="100" y="40" width="60" height="12" rx="2" />
            <rect className={c('criticalPath', 'tpic__part tpic__solid')} x="160" y="66" width="70" height="12" rx="2" />
            <rect className="tpic__part tpic__solid" x="160" y="92" width="40" height="12" rx="2" />
            <rect className={c('totalFloat', 'tpic__slot')} x="200" y="92" width="30" height="12" rx="2" />
            <rect className={c('criticalPath', 'tpic__part tpic__solid')} x="230" y="118" width="50" height="12" rx="2" />
            <path className={c('milestone', 'tpic__part tpic__solid')} d="M280 142l8 8-8 8-8-8z" />
            <path className="tpic__arrow" d="M160 52v8M230 78v34M280 130v6" />
            <path className="tpic__arrowhead" d="M156 60l4 6 4-6zM226 112l4 6 4-6zM276 136l4 6 4-6z" />
            {num('gantt', 18, 16)}
            {num('criticalPath', 182, 54)}
            {num('totalFloat', 246, 98)}
            {num('milestone', 302, 150)}
          </>
        )}
        {pic.kind === 'net' && (
          <>
            <rect className={c('networkPlan')} x="4" y="4" width="312" height="192" rx="8" />
            {([[12, 80, true], [92, 24, true], [92, 136, false], [172, 80, true], [252, 80, true]] as [number, number, boolean][]).map(([x, y, crit]) => (
              <g key={`${x}-${y}`}>
                <rect className={crit ? c('criticalPath', 'tpic__part tpic__solid') : 'tpic__part tpic__solid'} x={x} y={y} width="56" height="40" rx="3" />
                <path className="tpic__part" d={`M${x} ${y + 13}h56M${x} ${y + 27}h56M${x + 19} ${y}v13M${x + 37} ${y}v13M${x + 19} ${y + 27}v13M${x + 37} ${y + 27}v13`} />
              </g>
            ))}
            <rect className={c('totalFloat', 'tpic__part tpic__fill')} x="111" y="163" width="18" height="13" rx="1" />
            <path className="tpic__arrow" d="M68 92H80V44H86M68 108H80V156H86M148 44H160V92H166M148 156H160V108H166M228 100H246" />
            <path className="tpic__arrowhead" d="M86 40l6 4-6 4zM86 152l6 4-6 4zM166 88l6 4-6 4zM166 104l6 4-6 4zM246 96l6 4-6 4z" />
            {num('networkPlan', 18, 16)}
            {num('criticalPath', 120, 14)}
            {num('totalFloat', 144, 186)}
          </>
        )}
      </svg>
      <ol className="tpic__legend" aria-label={PIC_TEXT.legend}>
        {legend.map((l) => (
          <li key={l.part} className={l.hi ? 'is-hi' : undefined} aria-current={l.hi ? 'true' : undefined}>
            <span className="tpic__ln" aria-hidden="true">
              {l.n}
            </span>
            {l.name}
            {l.hi && <span className="tpic__here"> · {PIC_TEXT.here}</span>}
          </li>
        ))}
      </ol>
      <figcaption id={`${id}-cap`} className="tpic__cap">
        {PIC_TEXT.fig(picNumber(pic.kind), PIC_TEXT.titles[pic.kind])} · {term}
      </figcaption>
    </figure>
  );
}
