import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { startFolder } from './model/folder';
import { startFresh } from './model/fresh';
import { startPost } from './model/post';
import { startSync } from './model/sync';
import './zen.css';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
startSync(); // A356: Abgleich über das Gist, nur für verbundene Profile
startFolder(); // verbundener Ordner am Rechner
startPost(); // A368: Feedback von selbst in diesen Ordner
if (import.meta.env.PROD) startFresh(); // Hinweis, sobald eine neue Fassung veröffentlicht ist
// Ohne Internet nutzbar (G2b) – nur in der gebauten Fassung
if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => undefined));
