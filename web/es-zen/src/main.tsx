import { startBox } from './model/mailbox';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { startFolder } from './model/folder';
import { askedGuest, noteServiceWorker, startGuest } from './model/guest';
import { sweepOld } from './model/forget';
import { startFresh } from './model/fresh';
import { startPost } from './model/post';
import { current } from './model/store';
import { startSync } from './model/sync';
import { watchKeyboard } from '../../src/workspace/keyboard';
import { watchFocus } from './ui/focusKeep';
import { watchWords } from './ui/wordFit';
import './zen.css';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
watchWords(); // A442: Wörter werden nie zerteilt
watchKeyboard(); // A478: Fenster und Eintragen-Knopf bleiben über der Bildschirmtastatur
watchFocus(); // A433: der Fokus fällt nie auf `body`
if (!askedGuest()) sweepOld(current().profiles.map((p) => p.id)); // A445: Reste gelöschter Profile aufräumen – vor dem Abgleich
startSync(); // A356: Abgleich über das Gist, nur für verbundene Profile
if (!askedGuest()) startFolder(); // verbundener Ordner am Rechner (nie, wenn jemand als Gast kommt – A376)
startPost(); // A368: Feedback von selbst in diesen Ordner
startBox(); // A383 (D1): Briefkasten der Freunde – beim Öffnen, sonst höchstens alle 15 Minuten; als Gast nie
startGuest(); // A376: automatisches Abmelden als Gast
if (import.meta.env.PROD) startFresh(); // Hinweis, sobald eine neue Fassung veröffentlicht ist
// Ohne Internet nutzbar (G2b) – nur in der gebauten Fassung
// A378: Ein geteilter Link (#kachel=…) richtet ihn ebenfalls nicht ein – er wird oft an fremden Geräten geöffnet; A384 ebenso ein Freundes-Code (#freund=…)
// A376 (G7): erst merken, ob es ES-zen hier schon gab – kommt jemand als Gast (?gast), gar nicht erst einrichten
if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => void noteServiceWorker().then(() => { if (!askedGuest() && !location.hash.startsWith('#kachel=') && !location.hash.startsWith('#freund=')) void navigator.serviceWorker.register('./sw.js').catch(() => undefined); }));
