/** A456: beim Online-Prüfen von A455 gefunden – im Lageplan verdeckte die Erklärung den Satz unter der Karte, ein Hinweis blieb stehen */
import { describe, expect, it } from 'vitest';
const plan = Object.values(import.meta.glob('../components/SitePlan.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;

describe('A456 Lageplan', () => {
  const map = plan.slice(plan.indexOf('data-own-focus=""'), plan.indexOf('onKeyDown={onKey}'));
  it('der Plan hat den Fokus, deshalb hängt an ihm kein Tooltip – die Erklärung steht an der Überschrift', () => {
    expect(map).not.toMatch(/\btitle=/);
    expect(plan).toContain('title={TERMS.sitePlan}>{props.title}</span>');
  });
  it('Bildschirmleser bekommen Tasten und Erklärung weiter am Plan', () => {
    expect(map).toContain('aria-describedby={`${base}-k ${base}-d`}');
    expect(plan).toContain('id={`${base}-d`}>{TERMS.sitePlan}</span>');
  });
  it('der Grund für einen gesperrten Platz steht als Satz da, nicht als Tooltip am Knopf', () => {
    expect(plan).toContain('className="plan__why"> – {why}</span>');
    expect(plan).not.toContain('title={why');
  });
  it('Tooltips leeren den title statt ihn zu entfernen und beobachten ihn – sonst kommt ein weggefallener Text zurück', () => {
    const tips = Object.values(import.meta.glob('../components/Tooltip.tsx', { query: '?raw', import: 'default', eager: true }))[0] as string;
    expect(tips).not.toContain("removeAttribute('title')");
    expect(tips).toContain("el.getAttribute('title') === ''");
    expect(tips).toContain("attributeFilter: ['title']");
  });
});
