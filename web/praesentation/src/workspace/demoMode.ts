/** V334 (Doc P-01 V333): Schalter des Demo-Bereichs „Beispiel-CRM“ – eigene Datei ohne Abhängigkeiten, damit Speicher und Abgleich sie ohne Kreis laden. */
const Q = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
/**
 * V337 (F-280, Doc P-02 V336 Option D): eingefrorene Präsentationsfassung unter /e-sources/praesentation/ – beim Bauen
 * mit VITE_PRAES=1 (siehe web/praesentation.sh). Sie ist immer der Demo-Bereich, braucht also kein ?demo=crm.
 */
export const PRAES_FROZEN = import.meta.env?.VITE_PRAES === '1';
/** Läuft diese Seite im Demo-Bereich „Beispiel-CRM“? */
export const DEMO = PRAES_FROZEN || Q?.get('demo') === 'crm';
/**
 * Eigener Speicherplatz des Demo-Bereichs (die eingefrorene Fassung hat ihren eigenen – ihr Datenstand ändert sich nicht mit).
 * V350 (Lehre 99): Präsentation jetzt `v2` – unter `v1` schrieben ältere, unsichtbar weiterlaufende Präsentations-Dokumente
 * (andere Chats im eingebauten Browser) im Wechsel hin und her; mit neuem Platz erreicht ihr alter Code den Stand nicht mehr.
 */
export const DEMO_KEY = PRAES_FROZEN ? 'esource.praes.crm.v2' : 'esource.demo.crm.v1';
/** V337 (Doc P-02 Q2/Q3): Der Demo-Bereich startet abgespeckt – nur die CRM-Sicht; mit ?voll gleich die ganze Anwendung. */
export const PRAES_START = DEMO && !Q?.has('voll');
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
  // aus der eingefrorenen Fassung zurück zur laufenden App
  u.pathname = u.pathname.replace(/praesentation\/(index\.html)?$/, '');
  u.search = '';
  u.hash = '';
  return u.toString();
}


/** V337: Adresse mit bzw. ohne ?voll (ganze Anwendung im Demo-Bereich) – fürs Neuladen in derselben Ansicht. */
export function fullUrl(href: string, full: boolean): string {
  const u = new URL(href);
  if (full) u.searchParams.set('voll', '');
  else u.searchParams.delete('voll');
  return u.toString().replace(/voll=(&|$)/, 'voll$1');
}
