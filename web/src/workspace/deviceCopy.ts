/** A522: Main Desk eines anderen Geräts als Kopie in den eigenen (eigene Datei wegen der Reihenfolge der Importe). */
import { cloneContent, layoutsOf, putIn, takeOut } from './deskLayouts';
import { freeName } from './names';
import type { Workspace } from './types';
import { newId } from './workspace';

export function addLayoutCopy(own: Workspace, from: Workspace, name: string, show: boolean): Workspace {
  const content = cloneContent(takeOut(from, '').content);
  // Verweise auf Notizen und Sheets gelten weiter, sie sind gemeinsam; Slot-Namen reisen mit
  const ws = { ...own, nextNumber: Math.max(own.nextNumber, from.nextNumber), nextArea: Math.max(own.nextArea, from.nextArea) };
  if (show) return putIn(takeOut(ws, '').rest, '', content);
  const d = layoutsOf(ws, '');
  return { ...ws, deskLayouts: { ...ws.deskLayouts, '': { active: d.active, list: [...d.list, { id: newId(), name: freeName(name, d.list), saved: content }] } } };
}
