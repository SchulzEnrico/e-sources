/**
 * V312 (Enrico 14:08 an Prüfpunkt 7: Alt/⌥+Z „funktioniert nicht“): allgemeine Regel „Kürzel folgen der Tastaturbelegung“.
 * Die App erkennt Kürzel über `e.code` (Tastenposition, nach US-Belegung benannt) – auf der deutschen Tastatur liegt das Z aber
 * dort, wo die US-Tastatur das Y hat; Alt/⌥+Z kam als „KeyY“ an. Ein Hörer ganz vorn (Fenster, Erfassungsphase) schreibt bei
 * Buchstaben den Code der Belegung in das Ereignis (`KeyZ` für die Taste mit dem Z), bevor irgendein Kürzel ihn liest.
 * Die Belegung kommt aus `navigator.keyboard.getLayoutMap()` (Chrome, Edge); ohne sie bleibt alles, wie es ist.
 */

/** Logischer Code: Taste mit einem Buchstaben a–z der Belegung → `Key<Buchstabe>`; sonst der Code selbst. */
export function layoutCode(code: string, map: { get(code: string): string | undefined } | undefined): string {
  if (!map || !/^Key[A-Z]$/.test(code)) return code;
  const ch = map.get(code);
  return ch && /^[a-z]$/i.test(ch) ? `Key${ch.toUpperCase()}` : code;
}

type LayoutMap = { get(code: string): string | undefined };
const G = globalThis as { __esLayout?: LayoutMap; __esLayoutOn?: boolean };

/** Hörer einmal anlegen; die Belegung wird beim Start und bei jedem Fokus des Fensters neu gelesen (Belegung gewechselt). */
export function installKeyLayout() {
  if (G.__esLayoutOn || typeof window === 'undefined') return;
  G.__esLayoutOn = true;
  const kb = (navigator as Navigator & { keyboard?: { getLayoutMap?: () => Promise<LayoutMap> } }).keyboard;
  const read = () => void kb?.getLayoutMap?.().then((m) => void (G.__esLayout = m), () => {});
  read();
  window.addEventListener('focus', read);
  const fix = (e: KeyboardEvent) => {
    const to = layoutCode(e.code, G.__esLayout);
    if (to !== e.code) Object.defineProperty(e, 'code', { value: to, configurable: true });
  };
  window.addEventListener('keydown', fix, true);
  window.addEventListener('keyup', fix, true);
}
