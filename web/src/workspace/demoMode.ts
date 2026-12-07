/** V334 (Doc P-01 V333): Schalter des Demo-Bereichs „Beispiel-CRM“ – eigene Datei ohne Abhängigkeiten, damit Speicher und Abgleich sie ohne Kreis laden. */
const Q = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
/** Läuft diese Seite im Demo-Bereich „Beispiel-CRM“? */
export const DEMO = Q?.get('demo') === 'crm';
/** Eigener Speicherplatz des Demo-Bereichs. */
export const DEMO_KEY = 'esource.demo.crm.v1';
/** Kennzeichnung an allem Erfundenen. */
export const FICTIVE = 'Beispiel – fiktiv';

/** Adresse des Demo-Bereichs zur aktuellen Seite (Hash und andere Parameter fallen weg). */
export function demoUrl(href: string): string {
  const u = new URL(href);
  u.search = '?demo=crm';
  u.hash = '';
  return u.toString();
}
/** Adresse zurück in die echte Arbeitsfläche. */
export function realUrl(href: string): string {
  const u = new URL(href);
  u.search = '';
  u.hash = '';
  return u.toString();
}

