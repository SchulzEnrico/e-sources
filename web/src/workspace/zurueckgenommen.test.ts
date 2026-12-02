import { describe, expect, it } from 'vitest';

// V258 (Lesbarkeitsprüfung aller Projektansichten, hell und dunkel): Erledigte Netzplan-Kästen und abgeschlossene
// Änderungen fielen auf 3,3–4,1 : 1, weil Durchsichtigkeit (opacity) sich zur gedämpften Schrift addiert.
// Allgemeine Regel: Inhalt in einem Zustand (erledigt, abgeschlossen, vergangen, ausgeschieden, abgeschaltet, leer …)
// wird nie per opacity blass, sondern nimmt die Farbe --faded (zentrale Liste am Ende von App.css).
// Dieser Test meldet jede Regel mit Zustands-Klasse und opacity zwischen 0 und 1, die nicht ausdrücklich erlaubt ist.

/** Zustands-Klassen, an denen Inhalt zurückgenommen wird. */
const ZUSTAND = /is-(done|closed|past|out|dim|other|gone|stopped|read|away|empty|off|idle|miss)\b|--(out|done|paused)\b/;

/** Erlaubt mit Grund: gesperrte Bedienelemente (WCAG nimmt sie aus), Kacheln/Balken ohne oder mit eigener Schrift. */
export const ERLAUBT: Record<string, string> = {
  'button.is-off, .win__bar button.is-off, .win__nav button.is-off': 'gesperrter Knopf',
  'button.is-off:hover, .win__bar button.is-off:hover, .win__nav button.is-off:hover': 'gesperrter Knopf',
  '.toolbar .tb-newslot.is-off .tb-label': 'Beschriftung eines gesperrten Knopfs',
  '.radar__tile.is-miss': 'Kachel im Lageplan ohne Schrift',
  '.ncp__tile.is-miss': 'Kachel im Lageplan ohne Schrift',
  '.slot__cell.is-dim': 'Spielsymbol der Slotmaschine',
  '.tb-sync.is-idle': 'Zeichen ohne Schrift',
  '.mwheel.is-off': 'gesperrtes Rad',
  '.ncp__dock.is-off': 'Lageplan-Fläche ohne Schrift',
  '.srcs.is-empty .srcs__add': 'Knopf „+ Source“, Schrift ≥ 4,5 : 1 gemessen',
  '.gt__bar.is-done': 'Balken mit eigener Schrift, gemessen',
  '.ktl__b.is-done': 'Balken mit eigener Schrift',
  '.ppick__go.is-off': 'gesperrter Knopf',
  '.dpj__bar .help__run.is-off': 'gesperrter Knopf',
};

/** Regeln „Selektor (normalisiert) → opacity“ mit Zustands-Klasse und 0 < opacity < 1, die nicht erlaubt sind. */
export function blasseZustaende(css: string): string[] {
  const ohne = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: string[] = [];
  for (const m of ohne.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim().replace(/\s+/g, ' ');
    const op = /(?<![-\w])opacity:\s*(\d*\.?\d+)/.exec(m[2]);
    if (!op) continue;
    const v = Number(op[1]);
    if (!(v > 0 && v < 1) || !ZUSTAND.test(sel) || ERLAUBT[sel]) continue;
    out.push(`${sel} → ${v}`);
  }
  return out;
}

// V259 (Lesbarkeitsprüfung Desk, Notizen, Task Desk, Einstellungen): Auch Nebentext ohne Zustand fiel durch Durchsichtigkeit
// unter 4,5 : 1 – „Entwurf“ in der Notizliste 2,5 : 1, „Keine Karten“ im Kanban 2,95 : 1, Hinweise im Einstellungsmenü 4,2 : 1.
// Allgemeine Regel: Schrift wird nie per opacity gedämpft, sondern nimmt die Nebentext-Farbe --muted (112 Regeln umgestellt).
// Durchsichtig bleiben dürfen nur Dinge ohne Schrift oder mit eigener Messung: Symbole, Ziehzustände, Linien, Wasserzeichen,
// gesperrte Bedienelemente und helle Schrift auf dunklem Glas (Kopfleiste, Räder, Erledigt-Kreis).
export const NICHT_SCHRIFT =
  /:disabled|aria-disabled|is-off\b|is-locked|is-miss|is-idle|is-dim|::?(before|after|placeholder|marker|-webkit)|\.icon\b|(^|[\s>(,])i\b|grip|dragging|ghost|bulbs|__close|tile|\bsvg\b|\bimg\b|__dock|__frame|__slot\b|\.win--|^\.win\b|^\.win::|^\.tab::|:hover|:focus|:active|\.tb-|mwheel|awheel|kcard__done|esmark|__grid\b|__mark\b|__avg\b|basebar|is-drag|__icon\b|__caret\b|__pic\b|mtrash|__tabx|ktl__b|fg-edit|logoTools|ruler__tools|todo__ink\b|dpj__btn|^\d+%$|^(from|to)$/;

/** Regeln „Selektor → opacity“ mit 0 < opacity < 1, die Schrift dämpfen könnten. */
export function blasseSchrift(css: string): string[] {
  const ohne = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: string[] = [];
  for (const m of ohne.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim().replace(/\s+/g, ' ');
    const op = /(?<![-\w])opacity:\s*(\d*\.?\d+)/.exec(m[2]);
    if (!op) continue;
    const v = Number(op[1]);
    if (!(v > 0 && v < 1) || NICHT_SCHRIFT.test(sel) || ERLAUBT[sel]) continue;
    out.push(`${sel} → ${v}`);
  }
  return out;
}

const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const kontrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => p - q);
  return (y + 0.05) / (x + 0.05);
};

async function appCss(): Promise<string> {
  const fsName = 'node:fs';
  const fs: any = await import(/* @vite-ignore */ fsName);
  const proc: any = (globalThis as any).process;
  const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
  return String(fs.readFileSync(root + '/App.css', 'utf8'));
}

/** Wert einer Variablen im ersten Block, der mit `kopf` beginnt. */
function wert(css: string, kopf: string, name: string): string {
  const i = css.indexOf(kopf + ' {');
  const block = css.slice(i, css.indexOf('}', i));
  return (new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(block) ?? [])[1] ?? '';
}

// V260 (Lesbarkeitsprüfung Eisenhower-Matrix): In einer erledigten Karte standen die Zeichen „wichtig“/„dringend“ mit
// 3,6 : 1 – grau auf eigener Tönung, dazu opacity 0.9 am Schild. Allgemeine Regel: Jedes Kennzeichen-Schild rechnet die
// Deckkraft seiner Fläche mit --chip-a (1 normal, 0 in zurückgenommenem Inhalt) und dämpft nie per opacity.
export const SCHILDER = ['.sign', '.sign--due-soon', '.sign--due-over', '.sign--due-done', '.ktag--plain', '.remind__chip.is-set', '.remind__chip.is-past', '.dc__state.is-decided', '.sb__state.is-active', '.jackpot__tag', '.jackpot__tag.is-keep', '.pj__prio'];

/** Schilder aus SCHILDER, deren Fläche nicht mit --chip-a rechnet. */
export function schilderOhneFaktor(css: string): string[] {
  const ohne = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: string[] = [];
  for (const sch of SCHILDER) {
    for (const m of ohne.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (m[1].trim() !== sch) continue;
      const bg = /background(?:-color)?\s*:\s*([^;]+)/.exec(m[2]);
      if (bg && /rgba?\(/.test(bg[1]) && !/var\(--chip-a\)/.test(bg[1])) out.push(sch);
    }
  }
  return out;
}

describe('V258: Zustände nie per Durchsichtigkeit blass (Lesbarkeit ≥ 4,5 : 1)', () => {
  it('erkennt blasse Zustände und lässt Erlaubtes und Ausblenden (opacity 0) durch', () => {
    expect(blasseZustaende('.x.is-done { opacity: 0.6; }')).toEqual(['.x.is-done → 0.6']);
    expect(blasseZustaende('.x.is-done { color: var(--faded); }')).toEqual([]);
    expect(blasseZustaende('.x.is-done .y { opacity: 0; }')).toEqual([]);
    expect(blasseZustaende('.x { opacity: 0.5; }')).toEqual([]);
    expect(blasseZustaende('.mwheel.is-off { opacity: 0.5; }')).toEqual([]);
    expect(blasseZustaende('/* .a.is-out { opacity: .3 } */ .b { color: red; }')).toEqual([]);
  });

  it('keine Zustands-Regel in App.css mit opacity', async () => {
    expect(blasseZustaende(await appCss())).toEqual([]);
  });

  it('V259: erkennt gedämpfte Schrift und lässt Symbole, Glas und Ziehzustände durch', () => {
    expect(blasseSchrift('.nblock__state { opacity: 0.65; }')).toEqual(['.nblock__state → 0.65']);
    expect(blasseSchrift('.nblock__state { color: var(--muted); }')).toEqual([]);
    expect(blasseSchrift('.menu__icon { opacity: 0.85; }')).toEqual([]);
    expect(blasseSchrift('.tb-ft__hint { opacity: 0.8; }')).toEqual([]);
    expect(blasseSchrift('.ol__row.is-drag { opacity: 0.45; }')).toEqual([]);
    expect(blasseSchrift('.x:hover { opacity: 0.9; }')).toEqual([]);
  });

  it('V259: keine Regel in App.css dämpft Schrift per opacity', async () => {
    expect(blasseSchrift(await appCss())).toEqual([]);
  });

  it('--faded ist hell und dunkel auf jeder Fläche ≥ 4,5 : 1 und bleibt von der Schrift unterscheidbar', async () => {
    const css = await appCss();
    for (const kopf of [':root', ":root[data-theme='light']"]) {
      const faded = wert(css, kopf, '--faded');
      expect(faded).toMatch(/^#/);
      for (const f of ['--bg', '--panel', '--panel-2', '--btn-a', '--btn-b']) {
        const fl = wert(css, kopf, f);
        if (fl) expect(kontrast(faded, fl)).toBeGreaterThanOrEqual(4.5);
      }
      expect(kontrast(faded, wert(css, kopf, '--text'))).toBeGreaterThanOrEqual(1.3);
    }
    expect(css).toMatch(/:root:not\(\[data-theme='dark'\]\):not\(\[data-theme='light'\]\) \{ --faded: var\(--muted\); \}/);
  });

  it('V260: Kennzeichen-Schilder rechnen ihre Fläche mit --chip-a, zurückgenommener Inhalt setzt sie auf 0', async () => {
    expect(schilderOhneFaktor('.sign { background: rgba(var(--tint), 0.1); }')).toEqual(['.sign']);
    expect(schilderOhneFaktor('.sign { background: rgba(var(--tint), calc(0.1 * var(--chip-a))); }')).toEqual([]);
    const css = await appCss();
    expect(schilderOhneFaktor(css)).toEqual([]);
    expect(css).toMatch(/--chip-a: 0;/);
    expect(css).toMatch(/:root \{[^}]*--chip-a: 1;/);
  });

  it('V260: --faded hell ist auch auf der grauen Zeilenfläche (#c9cdd8) ≥ 4,5 : 1', async () => {
    const css = await appCss();
    expect(kontrast(wert(css, ":root[data-theme='light']", '--faded'), '#c9cdd8')).toBeGreaterThanOrEqual(4.5);
  });

  it('V260: jede getönte Auswahlfläche (.is-sel) steht in der Regel „Auswahl“', async () => {
    const css = (await appCss()).replace(/\/\*[\s\S]*?\*\//g, '');
    const regel = /:is\(([^)]*)\)\.is-sel \{ --faded: var\(--muted-sel\); \}/.exec(css);
    expect(regel).not.toBeNull();
    const liste = regel![1].split(',').map((x) => x.trim());
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sel = m[1].trim();
      if (!/^[^,:]+\.is-sel$/.test(sel) || !/background[^;]*rgba\(var\(--(accent-rgb|tint)\)/.test(m[2])) continue;
      expect(liste).toContain(sel.replace(/\.is-sel$/, ''));
    }
  });
});
