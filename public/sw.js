/*
 * Service Worker der App.
 *
 * Alle Pfade gelten relativ zum eigenen Gültigkeitsbereich (scope). So läuft
 * die App unverändert im Wurzelverzeichnis (/) wie auch in einem
 * Unterverzeichnis (z. B. /app/ auf der Produktwebseite).
 */
const CACHE_NAME = 'geo-vertical-shell-v5';
const BASIS = new URL(self.registration.scope).pathname; // z. B. "/" oder "/app/"
const START = BASIS;
const APP_SHELL = [START, `${BASIS}manifest.webmanifest`, `${BASIS}icon.svg`];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  const removeOldCaches = caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
  ));
  event.waitUntil(removeOldCaches.then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  // Nur eigene GET-Anfragen innerhalb des App-Pfads werden zwischengespeichert.
  // API-Antworten (Places u. a.) nie — weder unter /api/ noch unter {BASIS}api/:
  // Sie bleiben aktuell und werden nicht als POI-Datenbank gespeichert.
  if (
    request.method !== 'GET'
    || url.origin !== self.location.origin
    || !url.pathname.startsWith(BASIS)
    || url.pathname.startsWith('/api/')
    || url.pathname.startsWith(`${BASIS}api/`)
  ) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then((response) => { const copy = response.clone(); caches.open(CACHE_NAME).then((cache) => cache.put(START, copy)); return response; }).catch(() => caches.match(START)));
    return;
  }
  event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => { const copy = response.clone(); caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)); return response; })));
});
