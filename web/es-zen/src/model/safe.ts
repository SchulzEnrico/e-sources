/**
 * A412 (Doc A412 V6, Enrico 20.12. 11:25): Einmal fragen, ob die Einträge gesichert sind – wenn ein Profil seit 7 Tagen
 * auf diesem Gerät besteht und weder Abgleich noch Datei-Sicherung da ist. Danach nie wieder. Gemerkt je Gerät und Profil,
 * weil es genau um den Speicher dieses Geräts geht (Lehre 246).
 */
import { keep } from './keep';

export const SAFE_DAYS = 7;
export const SAFE_TEXT = 'Deine Einträge liegen bisher nur auf diesem Gerät. Löschst du Browserdaten oder entfernst du ES-zen vom Home-Bildschirm, sind sie weg. Magst du den Abgleich einrichten oder eine Datei sichern?';
const k = (what: string, pid: string) => `es-zen:${what}:${pid}`;
const get = (key: string) => { try { return keep.get(key); } catch { return null; } };
const set = (key: string) => { try { keep.set(key, String(Date.now())); } catch { /* privat */ } };
export const markSaved = (pid: string) => set(k('gesichert', pid));
export const markAsked = (pid: string) => set(k('gefragt', pid));
export function askSafe(p: { id: string; created: number; entries: unknown[] }, syncOn: boolean, now = Date.now()): boolean {
  if (syncOn || !p.entries.length || now - p.created < SAFE_DAYS * 864e5) return false;
  return !get(k('gefragt', p.id)) && !get(k('gesichert', p.id));
}
