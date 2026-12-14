# G(e)o Vertical

**Halte Dein Handy gegen den Horizont und sieh, wo die Orte liegen.**

G(e)o Vertical ist eine Progressive Web App (PWA) für iPhone und Android. Sie zeigt Orte wie Restaurants, Sehenswürdigkeiten, Gipfel oder jede Stadt der Welt als senkrechte Markierungen über dem Kamerabild an, sortiert nach Himmelsrichtung und beschriftet mit der Entfernung. Ohne Kamera funktioniert sie als richtungsbasierte Ansicht.

🇬🇧 [English version → README.md](README.md)

> **Stand:** In Entwicklung. Native Apps für App Store und Google Play erscheinen in Kürze.
> Bis dahin kannst Du G(e)o Vertical selbst als PWA betreiben, **mit Deinem eigenen Google-Maps-Schlüssel**. Wie das geht, steht hier Schritt für Schritt.

---

## Inhalt

1. [Funktionen](#funktionen)
2. [So funktioniert es](#so-funktioniert-es)
3. [Vorab: Kosten](#vorab-kosten)
4. [Schritt 1: Eigenen Google-Maps-Schlüssel anlegen](#schritt-1-eigenen-google-maps-schlüssel-anlegen)
5. [Schritt 2: Auf dem eigenen Rechner starten](#schritt-2-auf-dem-eigenen-rechner-starten)
6. [Schritt 3: Online stellen (HTTPS)](#schritt-3-online-stellen-https)
7. [Schritt 4: Aufs Handy installieren](#schritt-4-aufs-handy-installieren)
8. [Einstellungen im Überblick](#einstellungen-im-überblick)
9. [Den Schlüssel schützen](#den-schlüssel-schützen)
10. [Fehlerbehebung](#fehlerbehebung)
11. [Datenschutz und Google-Bedingungen](#datenschutz-und-google-bedingungen)
12. [Lizenz](#lizenz)

---

## Funktionen

- **AR-Ansicht:** Orte erscheinen als senkrechte Markierungen über dem Live-Kamerabild, mit Peilskala und Fadenkreuz.
- **Radar:** dieselben Ziele aus der Vogelperspektive.
- **Kategorien:** Essen, Sehenswürdigkeiten, Natur, Freizeit und mehr. Bis zu fünf Kategorien gleichzeitig, jede in eigener Farbe.
- **Entfernungsbereich:** von wenigen hundert Metern bis rund 16.000 km, per Schieberegler.
- **Finder:** beliebige Orte weltweit suchen (z. B. „Auckland“), dazu Koordinaten, Plus Codes oder GPX/KML-Dateien. Deine Ziele bleiben auf Deinem Gerät gespeichert.
- **Weiterleitung:** „Infos“ öffnet den Ort in Google Maps, „Route“ übergibt das Ziel an Google Maps oder Apple Maps.
- **Designs:** mehrere Looks, von Classic bis Matrix.
- **Sprachen:** Deutsch, Englisch, Französisch, Spanisch, Portugiesisch und Japanisch.
- **Ohne Kamera** zeigt die App ein Hintergrundbild und ordnet die Ziele trotzdem nach Richtung.

## So funktioniert es

```
 Handy (PWA)                      Dein Server                     Google
 ───────────                      ───────────                     ──────
 Kamera, GPS, Kompass  ──/api──▶  server.ts oder Vercel  ──Key──▶ Places API (New)
 React + Vite                     Functions in /api               Geocoding API
                                  (kennt den Schlüssel)           Elevation API
```

Der Google-Schlüssel kommt **nie** in den Browser. Alle Google-Abfragen laufen über ein kleines Backend: lokal oder mit Docker über `server.ts` (Express), auf Vercel über die Functions im Ordner `api/`. Deshalb brauchst Du einen eigenen Server oder ein eigenes Vercel-Projekt. Ein Schlüssel im Frontend wäre für jeden auslesbar.

## Vorab: Kosten

Google berechnet jede Anfrage an die Maps Platform. **Die Rechnung geht an Dich als Inhaber des Schlüssels.**

- Google gewährt pro API ein monatliches Freikontingent ([aktuelle Preise](https://mapsplatform.google.com/pricing/)). Bei privater Nutzung bleibst Du meist darunter.
- **Lege sofort eine Budgetwarnung an**: *Abrechnung → Budgets und Benachrichtigungen*, z. B. bei 5 €.
- **Setze Tageskontingente** je API: *APIs & Dienste → [API] → Kontingente*. Ein Kontingent ist eine harte Grenze, eine Budgetwarnung nicht.
- Der lokale Server (`server.ts`) hat eine eingebaute Bremse von **60 Anfragen je IP und Stunde**. Die Vercel-Functions haben **keine**, dort sind Kontingente also besonders wichtig.

## Schritt 1: Eigenen Google-Maps-Schlüssel anlegen

Du brauchst ein Google-Konto und ein Zahlungsmittel. Google verlangt eine Abrechnung auch fürs Freikontingent.

1. Öffne die [Google Cloud Console](https://console.cloud.google.com/) und lege ein **neues Projekt** an (oben Projektauswahl → *Neues Projekt*).
2. Verknüpfe ein **Rechnungskonto**: *Abrechnung → Rechnungskonto verknüpfen*. Ohne das scheitert jede Anfrage mit `REQUEST_DENIED`.
3. Aktiviere diese drei APIs (*APIs & Dienste → Bibliothek*, Namen suchen, *Aktivieren*):
   - **Places API (New)**. Achte auf *New*, nicht die alte „Places API“.
   - **Geocoding API**, für Adresse und Plus Code in den Einstellungen.
   - **Elevation API**, für die Höhenanzeige.
4. Schlüssel erzeugen: *APIs & Dienste → Anmeldedaten → Anmeldedaten erstellen → API-Schlüssel*.
5. **Schlüssel einschränken** (auf den neuen Schlüssel klicken):
   - *API-Einschränkungen → Schlüssel einschränken* → nur die drei APIs von oben anhaken.
   - *Anwendungseinschränkungen:* Betreibst Du einen eigenen Server mit fester IP-Adresse, wähle **IP-Adressen** und trage sie ein. Vercel hat keine feste IP, dort bleibt es bei *Keine*. Dann schützen Dich API-Einschränkung und Kontingente.
6. Schlüssel kopieren, Du brauchst ihn in Schritt 2 und 3. **Niemals in Git einchecken.**

## Schritt 2: Auf dem eigenen Rechner starten

Voraussetzungen: [Node.js](https://nodejs.org/) ab Version 20 und [Git](https://git-scm.com/).

```bash
git clone https://github.com/Zappelfry/geo-vertical.git
cd geo-vertical
npm install
```

Lokale Einstellungen aus der Vorlage anlegen:

```bash
# macOS / Linux
cp .env.example .env
# Windows (PowerShell)
Copy-Item .env.example .env
```

`.env` im Texteditor öffnen und den Schlüssel eintragen:

```
GOOGLE_MAPS_API_KEY=dein-schluessel
```

App starten:

```bash
npm run dev
```

Im Browser **http://localhost:3000** öffnen. Ein PC hat weder GPS noch Kompass, deshalb nutzt die App einen simulierten Standort (Vorgabe: Berlin). Einen eigenen setzt Du mit `VITE_TESTSTANDORT=lat,lng` in der `.env`, z. B. `VITE_TESTSTANDORT=48.1374,11.5755` für München.

Optionale Prüfungen:

```bash
npm test        # Tests
npm run lint    # Typprüfung
npm run build   # Produktions-Build nach dist/
```

## Schritt 3: Online stellen (HTTPS)

Handys erlauben Kamera, Standort und Kompass nur auf **HTTPS**-Seiten. Die App muss also irgendwo im Netz liegen. Such Dir einen Weg aus.

### Weg A: Vercel (empfohlen, privat kostenlos)

1. Dieses Repository auf GitHub **forken** (Knopf oben rechts) oder Deinen Klon in Dein eigenes GitHub-Konto hochladen.
2. Auf [vercel.com](https://vercel.com/) mit GitHub anmelden, **Add New → Project** wählen und das Repository importieren.
3. Vercel erkennt Vite selbst. Build Command `npm run build` und Output Directory `dist` so lassen.
4. Unter **Environment Variables** `GOOGLE_MAPS_API_KEY` mit Deinem Schlüssel anlegen (für *Production* und *Preview*).
   ⚠️ **Nicht** `VITE_GOOGLE_MAPS_API_KEY` verwenden. Alles mit `VITE_` landet im Browser und wäre öffentlich.
5. **Deploy** klicken. Nach etwa einer Minute bekommst Du eine Adresse wie `https://dein-projekt.vercel.app`.

### Weg B: Eigener Server mit Docker

```bash
docker build -t geo-vertical .
docker run -d --name geo-vertical -p 3000:3000 \
  -e GOOGLE_MAPS_API_KEY=dein-schluessel \
  geo-vertical
```

Davor gehört ein Reverse Proxy mit HTTPS (z. B. Caddy, Traefik oder nginx mit Let's Encrypt). Soll die App unter einem Unterpfad wie `/app/` laufen, baue mit `--build-arg BASIS_PFAD=/app/` und setze zusätzlich die Umgebungsvariable `BASIS_PFAD=/app/`.

> Tipp: Für eine Vorführung ohne Schlüssel baust Du mit `--build-arg VITE_NUR_DEMO=1` und startest mit `-e NUR_DEMO=1`. Die API ist dann komplett gesperrt. Der Demo-Modus braucht allerdings eine Datendatei unter `public/demo/zurich.json`, die **nicht** in diesem Repository liegt: Gespeicherte Places-Daten dürfen laut Google-Bedingungen nicht veröffentlicht werden.

## Schritt 4: Aufs Handy installieren

**iPhone (Safari):**

1. Deine HTTPS-Adresse in **Safari** öffnen. Andere Browser können unter iOS keine PWAs installieren.
2. **Teilen** → **Zum Home-Bildschirm**.
3. App vom Home-Bildschirm starten und **Kamera**, **Standort** sowie **Bewegung & Ausrichtung** erlauben. Bleibt die Kamera schwarz, tippe auf **Kamera starten**.

**Android (Chrome):**

1. Deine HTTPS-Adresse in **Chrome** öffnen.
2. Menü (⋮) → **App installieren** (oder *Zum Startbildschirm hinzufügen*).
3. App starten, Kamera und Standort erlauben.

**Nach einem Update:** App vollständig schließen und neu starten, damit der Service Worker die neue Version lädt. Unter iOS hilft notfalls, die App einmal vom Home-Bildschirm zu entfernen und neu hinzuzufügen.

## Einstellungen im Überblick

| Variable | Wo | Zweck |
|---|---|---|
| `GOOGLE_MAPS_API_KEY` | nur Server (`.env`, Vercel, Docker) | Dein Google-Schlüssel. **Pflicht.** Niemals mit `VITE_` davor. |
| `VITE_TESTSTANDORT` | Build (`.env`) | Simulierter Standort für den PC-Test, Format `lat,lng`. Vorgabe: Berlin. |
| `PORT` | Server | Port von `server.ts`. Vorgabe `3000`. |
| `BASIS_PFAD` | Build und Server | Unterpfad, falls die App nicht im Wurzelverzeichnis läuft, z. B. `/app/`. Vorgabe `/`. |
| `VITE_NUR_DEMO` | Build | `1` = reine Demo, fragt Google nie an (braucht eine eigene Demo-Datendatei). |
| `NUR_DEMO` | Server | `1` = API gesperrt (HTTP 403), keinerlei Google-Abfragen. |

## Den Schlüssel schützen

- Der Schlüssel liegt **nur auf dem Server**. Die `.env` steht in der `.gitignore` und darf nie eingecheckt werden.
- Auf die drei APIs einschränken (Schritt 1, Punkt 5).
- **Kontingente** und **Budgetwarnung** setzen (siehe [Kosten](#vorab-kosten)).
- Ist Deine App öffentlich erreichbar, kann jeder mit der Adresse Anfragen auf Deine Kosten auslösen. Behalte die Adresse für Dich oder nutze einen Server mit der eingebauten Bremse.
- Falls ein Schlüssel doch einmal öffentlich wird: sofort in der Cloud Console löschen und neu anlegen.

## Fehlerbehebung

| Symptom | Ursache und Abhilfe |
|---|---|
| `403 API_KEY_SERVICE_BLOCKED` | Der Schlüssel darf diese API nicht nutzen. Unter *Anmeldedaten → Dein Schlüssel → API-Einschränkungen* **Places API (New)** (sowie Geocoding/Elevation) erlauben. |
| `REQUEST_DENIED` / Abrechnungsfehler | Kein Rechnungskonto mit dem Projekt verknüpft, oder das Projekt ist gesperrt. |
| „Google Places ist nicht konfiguriert“ | `GOOGLE_MAPS_API_KEY` fehlt auf dem Server. Nach Änderungen an der `.env` neu starten; bei Vercel nach dem Anlegen der Variable neu deployen. |
| `429 Zu viele Abfragen` | Eingebaute Bremse (60 pro Stunde und IP) erreicht. Warten oder `src/services/anfragenbremse.ts` anpassen. |
| Kamera bleibt auf dem iPhone schwarz | Prüfen, ob die Seite über HTTPS läuft, und **Kamera starten** antippen. Außerdem *Einstellungen → Safari → Kamera* prüfen. |
| Kompass reagiert nicht | iOS fragt den Zugriff auf „Bewegung & Ausrichtung“ erst nach einem Tippen ab. Neu laden und erlauben. |
| Alte Version nach Update | PWA vollständig schließen; notfalls vom Home-Bildschirm entfernen und neu hinzufügen. |
| Vercel: `FUNCTION_INVOCATION_FAILED` | Lokale Importe in `api/` müssen auf `.js` enden (z. B. `./_shared.js`), obwohl die Dateien TypeScript sind. |

## Datenschutz und Google-Bedingungen

- Bei jeder Suche werden **Dein Standort und Deine Suchbegriffe über Deinen Server an Google übermittelt**. Es gilt die [Datenschutzerklärung von Google](https://policies.google.com/privacy).
- Gespeicherte Ziele, Einstellungen und Sprache bleiben **auf Deinem Gerät** (Browserspeicher).
- Die Ortsdaten stammen von der Google Maps Platform, es gelten deren [Nutzungsbedingungen](https://cloud.google.com/maps-platform/terms). Insbesondere dürfen Places-Inhalte nicht dauerhaft als eigene Datenbank gespeichert werden, und die Google-Attribution muss sichtbar bleiben.
- Stellst Du Deine Instanz anderen zur Verfügung, bist Du für deren Datenschutzhinweise und Kosten verantwortlich.

## Lizenz

© 2026 Dirk Gerlach. **Alle Rechte vorbehalten.**
Du darfst den Code ansehen und für Deine eigene **private, nicht-kommerzielle** Nutzung betreiben. Weitergabe, kommerzielle Nutzung und Veröffentlichung in App-Stores sind nicht erlaubt. Details: [LICENSE](LICENSE).
