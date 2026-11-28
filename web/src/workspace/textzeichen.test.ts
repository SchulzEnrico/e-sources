import { describe, expect, it } from 'vitest';

// V180 (V179-Nachtrag, iPad-Bild Enrico 29.11. 00:09): iOS zeichnete den Anfasser ↕ als blaues Emoji.
// Regel: Hinter jedes emojifähige Zeichen gehört U+FE0E (Textdarstellung) – im Code als Zeichen oder als ︎.
// Dieser Test durchsucht alle .ts/.tsx/.css unter src und meldet jede Stelle ohne U+FE0E bzw. U+FE0F.
export const EMOJI_FAEHIG =
  '©®‼⁉™ℹ↔↕↖↗↘↙↩↪⌚⌛⌨⏏⏩⏪⏫⏬⏭⏮⏯⏰⏱⏲⏳⏸⏹⏺Ⓜ▪▫▶◀◻◼◽◾☀☁☂☃☄☎☑☔☕☘☝☠☢☣☦☪☮☯☸☹☺♀♂♈♉♊♋♌♍♎♏♐♑♒♓♟♠♣♥♦♨♻♾♿' +
  '⚒⚓⚔⚕⚖⚗⚙⚛⚜⚠⚡⚧⚪⚫⚰⚱⚽⚾⛄⛅⛈⛎⛏⛑⛓⛔⛩⛪⛰⛱⛲⛳⛴⛵⛷⛸⛹⛺⛽✂✅✈✉✊✋✌✍✏✒✔✖✝✡✨✳✴❄❇❌❎❓❔❕❗❣❤➕➖➗➡➰➿⤴⤵⬅⬆⬇⬛⬜⭐⭕〰〽㊗㊙';

/** Stellen ohne Textdarstellung: „Zeile: Zeichen“ je Fund. */
export function ohneTextdarstellung(text: string): string[] {
  const out: string[] = [];
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    for (let j = 0; j < line.length; j++) {
      const ch = line[j];
      if (!EMOJI_FAEHIG.includes(ch)) continue;
      const next = line[j + 1];
      if (next === '︎' || next === '️') continue;
      if (/^\\u\{?fe0[ef]\}?/i.test(line.slice(j + 1, j + 9))) continue;
      out.push(`${i + 1}: ${ch}`);
    }
  });
  return out;
}

describe('V180: emojifähige Zeichen immer mit U+FE0E (Textdarstellung)', () => {
  it('erkennt fehlendes und vorhandenes U+FE0E (Zeichen und \\uFE0E)', () => {
    expect(ohneTextdarstellung('a ↕ b').length).toBe(1);
    expect(ohneTextdarstellung('a ↕︎ b').length).toBe(0);
    expect(ohneTextdarstellung("x = '↔\\uFE0E'").length).toBe(0);
    expect(ohneTextdarstellung('⚠ Warnung\n© 2026').length).toBe(2);
    expect(ohneTextdarstellung('→ ← ✓ ✕ ★ ⤡').length).toBe(0);
  });

  it('keine Stelle in src ohne U+FE0E', async () => {
    const fsName = 'node:fs';
    const fs: any = await import(/* @vite-ignore */ fsName);
    const proc: any = (globalThis as any).process;
    const root = String(proc.cwd()).replace(/\/src\/?.*$/, '') + '/src';
    const funde: string[] = [];
    let dateien = 0;
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = `${dir}/${e.name}`;
        if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p); continue; }
        if (!/\.(ts|tsx|css)$/.test(e.name) || e.name === 'textzeichen.test.ts') continue;
        dateien++;
        for (const f of ohneTextdarstellung(fs.readFileSync(p, 'utf8'))) funde.push(`${p.slice(root.length + 1)}:${f}`);
      }
    };
    walk(root);
    expect(dateien).toBeGreaterThan(50);
    expect(funde.join(' | ')).toBe('');
  });
});
