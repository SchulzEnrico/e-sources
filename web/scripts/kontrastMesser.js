/**
 * Kontrast-Messer (V258, verfeinert V259, als Datei seit V260).
 * Nur fürs Prüfen im Browser, nicht Teil der App. Laden im Dev-Server:
 *   const m = await import('/scripts/kontrastMesser.js'); await m.darstellung('light'); m.messen(document.body)
 * darstellung(theme, akzent) schaltet Hell/Dunkel wie die App (alle gerechneten Farben) – nicht nur dataset.theme.
 * Ergebnis: { geprueft, fehler: [{ wo, text, wert, ziel, schrift, grund }], gegenprobe }
 * V261: Farbübergänge werden per finish() beendet statt abgewartet (hingen im Browser-Fenster).
 * Regeln: Deckkraft der Vorfahren multipliziert; Hintergrund-Ebenen von unten nach oben gemischt
 * (CSS zeichnet die erste Ebene oben); Verläufe: ungünstigste Farbstufe; Verlaufs-Ebenen mit eigener
 * Größe unter 24 px bzw. 50 % zählen nicht; background-clip:text, aria-hidden, svg, gesperrte
 * Knöpfe, Inhalte zugeklappter Bereiche und sr-only-Texte (≤ 2 px) sowie
 * bis Maus/Fokus unsichtbare Elemente (Deckkraft < 5 %) werden übersprungen. Ziel 4,5 : 1, große Schrift 3 : 1.
 */
const parse = (s) => {
  // V260: color-mix() ergibt „color(srgb r g b / a)“ mit Anteilen 0–1 – vorher übersprungen
  const c = s && s.match(/color\(srgb\s+([^)]+)\)/);
  if (c) {
    const q = c[1].split(/[ /]+/).filter(Boolean).map(Number);
    return { r: q[0] * 255, g: q[1] * 255, b: q[2] * 255, a: q.length > 3 ? q[3] : 1 };
  }
  const m = s && s.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
};
const mix = (top, bot) => {
  const a = top.a + bot.a * (1 - top.a);
  if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
  const f = (k) => (top[k] * top.a + bot[k] * bot.a * (1 - top.a)) / a;
  return { r: f('r'), g: f('g'), b: f('b'), a };
};
const lum = (c) => {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
};
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

function ownOpacity(el) { return Number(getComputedStyle(el).opacity); }
function cumOpacity(el) { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= ownOpacity(e); return o; }

/** Liste der Hintergrund-Varianten (je Verlaufsstufe eine), von unten nach oben gemischt. */
function backgrounds(el) {
  const chain = [];
  for (let e = el; e && e.nodeType === 1; e = e.parentElement) chain.unshift(e);
  const fallback = document.documentElement.dataset.theme === 'light' ? { r: 255, g: 255, b: 255, a: 1 } : { r: 0, g: 0, b: 0, a: 1 };
  let variants = [fallback];
  const layer = (variants, cs, r, op) => {
    const col = parse(cs.backgroundColor);
    if (col && col.a > 0) variants = variants.map((v) => mix({ ...col, a: col.a * op }, v));
    const img = cs.backgroundImage;
    if (img && img !== 'none' && img.includes('gradient')) {
      const layers = img.split(/,(?![^(]*\))(?=\s*(?:repeating-)?(?:linear|radial|conic)-gradient|\s*url)/);
      const sizes = cs.backgroundSize.split(',').map((x) => x.trim());
      for (let i = layers.length - 1; i >= 0; i--) {
        const L = layers[i];
        if (!L.includes('gradient')) continue;
        const sz = sizes[i % sizes.length] || 'auto';
        const small = sz.split(/\s+/).some((q) => (q.endsWith('px') ? parseFloat(q) < 24 : q.endsWith('%') ? parseFloat(q) < 50 : false));
        if (small || r.width < 1) continue;
        const stops = (L.match(/(?:rgba?|color)\([^)]+\)/g) || []).map(parse).filter(Boolean);
        if (!stops.length) continue;
        const next = [];
        for (const v of variants) for (const st of stops) next.push(mix({ ...st, a: st.a * op }, v));
        variants = next.slice(0, 64);
      }
    }
    return variants;
  };
  for (const e of chain) {
    const cs = getComputedStyle(e);
    const op = cumOpacity(e);
    const r = e.getBoundingClientRect();
    // V260: Flächen aus ::before/::after, die das Element ganz bedecken und hinter dem Inhalt liegen (z. B. .pad::before
    // mit dem Grau der Retro-Designs) – unter der eigenen Fläche
    for (const ps of ['::before', '::after']) {
      const pc = getComputedStyle(e, ps);
      if (pc.content === 'none' || !/absolute|fixed/.test(pc.position)) continue;
      const z = pc.zIndex === 'auto' ? (ps === '::before' ? 0 : 1) : Number(pc.zIndex);
      const covers = ['top', 'right', 'bottom', 'left'].every((k) => pc[k] === '0px');
      if (z <= 0 && covers) variants = layer(variants, pc, r, op);
    }
    variants = layer(variants, cs, r, op);
  }
  return variants;
}

function skip(el) {
  for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
    if (e.getAttribute('aria-hidden') === 'true') return true;
    if (e.tagName === 'svg' || e.tagName === 'SVG') return true;
    if ((e.tagName === 'BUTTON' || e.tagName === 'INPUT') && (e.disabled || e.getAttribute('aria-disabled') === 'true')) return true;
    if (e.tagName === 'DETAILS' && !e.open && el !== e && !e.querySelector(':scope > summary')?.contains(el)) return true;
    const cs = getComputedStyle(e);
    if (cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text') return true;
    if (cs.visibility === 'hidden' || cs.display === 'none') return true;
  }
  return false;
}

function where(el) {
  const parts = [];
  for (let e = el, i = 0; e && e.nodeType === 1 && i < 3; e = e.parentElement, i++) {
    const c = typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    parts.unshift(e.tagName.toLowerCase() + c);
  }
  return parts.join(' > ');
}

export function messen(root = document.body, { max = 80 } = {}) {
  const fehler = [];
  let geprueft = 0;
  const seen = new Set();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.nodeValue.replace(/\s+/g, ' ').trim();
    if (!t || !/[\p{L}\p{N}]/u.test(t)) continue;
    const el = n.parentElement;
    if (!el || seen.has(el)) continue;
    seen.add(el);
    const rect = el.getBoundingClientRect();
    // nur für Vorlesehilfen (sr-only: 1 × 1 px, abgeschnitten) – nicht sichtbar
    if (rect.width <= 2 || rect.height <= 2) continue;
    if (rect.bottom < 0 || rect.right < 0 || rect.top > innerHeight || rect.left > innerWidth) continue;
    if (skip(el)) continue;
    const cs = getComputedStyle(el);
    const fg0 = parse(cs.color);
    if (!fg0) continue;
    const bgs = backgrounds(el);
    const fgA = fg0.a * cumOpacity(el);
    // unsichtbar bis Maus/Fokus (opacity 0) – kein Lesetext
    if (fgA < 0.05) continue;
    let worst = Infinity, wbg = null, wfg = null;
    for (const b of bgs) {
      const fg = mix({ ...fg0, a: fgA }, b);
      const r = ratio(fg, b);
      if (r < worst) { worst = r; wbg = b; wfg = fg; }
    }
    geprueft++;
    const size = parseFloat(cs.fontSize), bold = Number(cs.fontWeight) >= 700;
    const ziel = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    if (worst < ziel - 0.005) {
      fehler.push({ wo: where(el), text: t.slice(0, 40), wert: Math.round(worst * 100) / 100, ziel, schrift: hex(wfg), grund: hex(wbg) });
      if (fehler.length >= max) break;
    }
  }
  // Gegenprobe: #777 auf #888 muss gefunden werden
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;background:#888;color:#777;font-size:12px;padding:2px';
  probe.textContent = 'Gegenprobe';
  document.body.appendChild(probe);
  const bgsP = backgrounds(probe);
  const gegenprobe = Math.round(ratio(parse(getComputedStyle(probe).color), bgsP[0]) * 100) / 100;
  probe.remove();
  return { geprueft, fehler, gegenprobe };
}

/**
 * Hell/Dunkel von Hand umschalten und warten, bis alle Übergänge vorbei sind. Setzt wie die App (App.tsx) die aus der
 * Darstellung gerechneten Farben: --accent-ink (V258), --muted-chip/--faded-chip (V260) und --accent-ink-chip (V263). `accent` = gewählte
 * Akzentfarbe (ab Werk Silber #c8ccd6).
 */
export async function darstellung(theme, accent = '#c8ccd6') {
  const L = await import('/src/workspace/look.ts');
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.setProperty('--accent-rgb', L.rgbOf(L.shownAccent(accent, theme)).join(', '));
  root.style.setProperty('--on-accent', L.inkOn(L.shownAccent(accent, theme)));
  root.style.setProperty('--accent-ink', L.accentInk(accent, theme));
  root.style.setProperty('--accent-ink-light', L.accentInk(accent, 'light'));
  root.style.removeProperty('--muted-chip');
  root.style.removeProperty('--faded-chip');
  root.style.removeProperty('--accent-ink-chip');
  const cs = getComputedStyle(root);
  // V262: wie App.tsx – Variablen über ein Probe-Element aufgelöst (auch color-mix()/var())
  const probe = document.createElement('span');
  probe.style.display = 'none';
  root.appendChild(probe);
  const val = (n) => { probe.style.color = `var(${n})`; return L.cssHex(getComputedStyle(probe).color); };
  const neu = [val('--neu-top'), val('--neu-bottom')];
  const acc = L.shownAccent(accent, theme);
  const triple = (n) => '#' + cs.getPropertyValue(n).split(',').map((x) => Number(x.trim()).toString(16).padStart(2, '0')).join('');
  const cards = L.cardGrounds(acc, triple('--hi'), triple('--lo'), neu);
  const grounds = [...cards, ...L.chipButtonGrounds(acc, triple('--hi'), triple('--lo'), neu)];
  root.style.setProperty('--muted-chip', L.chipToneInk(val('--muted'), val('--text'), acc, neu, grounds));
  root.style.setProperty('--faded-chip', L.chipToneInk(val('--faded'), val('--text'), acc, neu, grounds));
  root.style.setProperty('--accent-ink-chip', L.chipToneInk(val('--accent-ink'), val('--text'), acc, neu, grounds)); // V263
  probe.remove();
  await new Promise((r) => requestAnimationFrame(() => r()));
  // V261: Übergänge sofort an ihr Ende setzen – in einem nicht gezeigten oder gedrosselten Fenster laufen sie nie zu Ende
  for (let i = 0; i < 3; i++) {
    const offen = document.getAnimations().filter((a) => a instanceof CSSTransition && a.playState !== 'finished');
    if (!offen.length) break;
    offen.forEach((a) => { try { a.finish(); } catch { /* unendlich – überspringen */ } });
    await new Promise((r) => setTimeout(r, 0));
  }
  await new Promise((r) => setTimeout(r, 50));
  return 1;
}
