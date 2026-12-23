// A482 (F-285): muss ganz oben stehen – tauscht als Gast den Speicher, bevor ihn jemand liest
import { asGuest, justLeft } from './workspace/guestMode';
import { startTrail } from './components/FeedbackSpot';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import MobileGate from './components/MobileGate';
import SendPage from './components/SendPage';
import { sentUrl, withoutSent } from './workspace/send';
import { windowTarget } from './workspace/useWindows';
import { setLiveLock } from './workspace/liveProject';
import { uiLocale } from './workspace/lang';
import { installFocusGuard } from './components/keepFocus';
import { installPlaceholderFit } from './components/placeholderFit';
import { installPopFit } from './components/popFit';
import { installDraftNet } from './components/draftNet';
import { installKeyLayout } from './workspace/keyLayout';
import { installCaretKeep } from './components/caretKeep';
import { keepOffline } from './workspace/desktop';
import { watchKeyboard } from './workspace/keyboard';
import { GuestPage, LeftPage } from './components/Guest';
import { guardDownloads } from './workspace/guest';

// NF-04 (Doc V231): Sprache der Seite für Bildschirmleser und Silbentrennung (de-DE bzw. en-GB)
document.documentElement.lang = uiLocale();

// V312: Kürzel folgen der Tastaturbelegung (Alt/⌥+Z auf der deutschen Tastatur) – vor allen anderen Tastenhörern
installKeyLayout();

// V275 (F-267): Fokus geht nie verloren – Wache für Knöpfe, die sich nach dem Klick sperren oder verschwinden
installFocusGuard();
installPlaceholderFit();
installPopFit();
// V303 (Regel Enrico 06.12.): ungespeicherte Eingaben gehen beim Neuladen nie verloren
installDraftNet();
// V344 (Regel Enrico 08.12.): beim Schreiben läuft der Text überall mit – die Schreibmarke bleibt sichtbar, auch hinter klebenden Leisten
installCaretKeep();

// F-235 (V136): in der Online-Demo (gebaute Fassung) ist das Live-Projekt E-Sources nur zum Ansehen
// (zum Prüfen beim Entwickeln: ?demo in der Adresse)
setLiveLock(!import.meta.env.DEV || new URLSearchParams(window.location.search).has('demo'));

// V171 (Enrico 19:42): auf Touchgeräten steht die Ansicht fest – Safari auf iPad/iPhone zoomt sonst mit zwei Fingern
// trotz CSS (touch-action); die Geste der Seite selbst wird hier abgefangen. Eigene Gesten (Bild groß, Steuerknopf)
// arbeiten mit Pointer-Ereignissen und bleiben unberührt.
if (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) {
  const stop = (e: Event) => e.preventDefault();
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, stop, { passive: false });
}

// V293: letzte Bedienschritte fürs Feedback (nur Namen von Knöpfen und Tasten)
startTrail();
// A477 (F-80): Start ohne Internet in der Desktop-App
keepOffline(import.meta.env.PROD);
watchKeyboard(); // A478: Fenster bleiben am Handy über der Bildschirmtastatur
const root = createRoot(document.getElementById('root')!);
const renderApp = (sent?: string) =>
  root.render(
    <StrictMode>
      <App sent={sent} />
    </StrictMode>,
  );
// V93 (Enrico): Auf dem Smartphone statt der App ein Hinweis, dass E-Sources derzeit nur am Computer Sinn macht;
// ohne „Trotzdem öffnen“. Testen am Rechner mit ?phone=1.
// Nur Touch-Geräte mit kleinem Bildschirm (Telefon hoch oder quer) – ein schmales Fenster am Rechner bleibt frei,
// Tablets ebenso.
const GATE_MQ = '(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 600px)';
// V171 (Enrico 19:43): die Sperre gilt vorerst nur für die Demo im Netz (gebaute Fassung) – am Entwicklungs-Server
// (localhost bzw. 192.168.… mit `npm run dev -- --host`) öffnet das Smartphone die App.
// V202 (Enrico 20:45): Hinweis vorerst ganz aus – das Smartphone öffnet auch in der Demo im Netz die App (z. B. zum Testen
// des Mikrofons, das nur unter https:// geht). Wieder zuschalten: PHONE_GATE auf true setzen. ?phone=1 zeigt den Hinweis weiter.
const PHONE_GATE = false;
const isPhone = () =>
  new URLSearchParams(window.location.search).has('phone') || (PHONE_GATE && !import.meta.env.DEV && typeof matchMedia === 'function' && matchMedia(GATE_MQ).matches);
const startApp = (sent?: string) => {
  if (isPhone())
    root.render(
      <StrictMode>
        <MobileGate />
      </StrictMode>,
    );
  else renderApp(sent);
};

// F-189 Stufe 2: Aufruf über das Lesezeichen „An E-Sources senden“ (?open=<Adresse>)
const sent = sentUrl(window.location.search);
if (justLeft() || asGuest()) {
  // A482 (F-285): Gast-Modus – erst nach der Anmeldung startet E-Sources, vorher ist nichts vom Rechner zu sehen
  guardDownloads();
  root.render(<StrictMode>{justLeft() ? <LeftPage /> : <GuestPage onDone={() => renderApp()} />}</StrictMode>);
} else if (sent) {
  window.history.replaceState(window.history.state, '', withoutSent(window.location.href));
  // Das kleine Fenster zeigt das Symbol „Öffnen in“ (Favicon mit grünem Pfeil).
  for (const l of document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]')) l.remove();
  const icon = document.createElement('link');
  icon.rel = 'icon';
  icon.type = 'image/svg+xml';
  icon.href = `${import.meta.env.BASE_URL}send-icon.svg`;
  document.head.appendChild(icon);
  root.render(
    <StrictMode>
      <SendPage
        url={sent}
        onAlone={() => {
          // Kein E-Sources offen: Dieses Fenster wird zum Main Desk (und darf dafür größer werden).
          window.name = windowTarget('');
          icon.href = `${import.meta.env.BASE_URL}favicon.svg`;
          try {
            if (window.outerWidth < 800) window.resizeTo(Math.round(window.screen.availWidth * 0.8), Math.round(window.screen.availHeight * 0.8));
          } catch {
            /* Browser lässt es nicht zu */
          }
          startApp(sent);
        }}
      />
    </StrictMode>,
  );
} else startApp();
