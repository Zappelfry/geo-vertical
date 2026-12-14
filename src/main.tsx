import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // BASE_URL statt "/": Unter /app/ (Produktwebseite) läge sw.js sonst im
    // falschen Verzeichnis, und der Gültigkeitsbereich passte nicht.
    const basis = import.meta.env.BASE_URL;
    navigator.serviceWorker.register(`${basis}sw.js`, { scope: basis }).catch((error) => console.error('Service Worker konnte nicht registriert werden:', error));
  });
}