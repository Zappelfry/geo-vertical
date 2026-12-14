# G(e)o Vertical

**Hold your phone up to the horizon and see where places are.**

G(e)o Vertical is a Progressive Web App (PWA) for iPhone and Android. It shows places such as restaurants, sights, peaks or any town on earth as vertical markers over the camera image, sorted by compass direction and labelled with their distance. It also works without the camera as a direction-based view.

🇩🇪 [Deutsche Anleitung → README.de.md](README.de.md)

> **Status:** Work in progress. Native apps for the App Store and Google Play are coming soon.
> Until then you can run G(e)o Vertical yourself as a PWA, **with your own Google Maps API key**. This README shows you how, step by step.

---

## Contents

1. [Features](#features)
2. [How it works](#how-it-works)
3. [Before you start: costs](#before-you-start-costs)
4. [Step 1: Create your own Google Maps API key](#step-1-create-your-own-google-maps-api-key)
5. [Step 2: Run it on your computer](#step-2-run-it-on-your-computer)
6. [Step 3: Put it online (HTTPS)](#step-3-put-it-online-https)
7. [Step 4: Install it on your phone](#step-4-install-it-on-your-phone)
8. [Configuration reference](#configuration-reference)
9. [Protecting your key](#protecting-your-key)
10. [Troubleshooting](#troubleshooting)
11. [Privacy and Google terms](#privacy-and-google-terms)
12. [License](#license)

---

## Features

- **AR view:** places appear as vertical markers over the live camera image, with a compass scale and crosshair.
- **Radar:** the same targets seen from above.
- **Categories:** restaurants, sights, nature, leisure and more. Up to five categories can be active at once, each with its own colour.
- **Distance range:** from a few hundred metres up to roughly 16,000 km, set with sliders.
- **Finder:** search for any place in the world (e.g. "Auckland"), as well as coordinates or Plus Codes, or import GPX/KML files. Your targets are stored on your device.
- **Directions:** "Info" opens the place in Google Maps; "Route" hands the destination over to Google Maps or Apple Maps.
- **Themes:** several visual styles, from Classic to Matrix.
- **Languages:** English, German, French, Spanish, Portuguese and Japanese.
- **Without a camera** the app shows a background image and still sorts targets by direction.

## How it works

```
 Phone (PWA)                      Your server                     Google
 ───────────                      ───────────                     ──────
 Camera, GPS, compass  ──/api──▶  server.ts or Vercel   ──key──▶  Places API (New)
 React + Vite                     functions in /api               Geocoding API
                                  (holds the API key)             Elevation API
```

The Google key **never** reaches the browser. All Google requests go through a small backend: `server.ts` (Express) locally or with Docker, and the functions in `api/` on Vercel. That is why you need to run your own server or Vercel deployment; a key in the frontend would be readable by anyone.

## Before you start: costs

Google charges for every request to the Maps Platform. **The bill goes to you as the owner of the key.**

- Google grants a monthly free usage allowance per API ([current pricing](https://mapsplatform.google.com/pricing/)). For personal use you will usually stay within it.
- **Set a budget alert** in Google Cloud right away: *Billing → Budgets & alerts*, e.g. at €5.
- **Set daily quotas** for each API: *APIs & Services → [API] → Quotas*. A quota is a hard cap, which a budget alert is not.
- The local server (`server.ts`) has a built-in rate limit of **60 requests per IP per hour**. The Vercel functions do **not** have one, so quotas matter even more there.

## Step 1: Create your own Google Maps API key

You need a Google account and a payment method (Google requires billing even for the free allowance).

1. Open the [Google Cloud Console](https://console.cloud.google.com/) and create a **new project** (top bar → project picker → *New project*).
2. Link a **billing account**: *Billing → Link a billing account*. Without this, every request fails with `REQUEST_DENIED`.
3. Enable these three APIs (*APIs & Services → Library*, search for the name, then click *Enable*):
   - **Places API (New)**. Make sure it is the *New* one, not the legacy "Places API".
   - **Geocoding API**, for your address / Plus Code in Settings.
   - **Elevation API**, for the height display.
4. Create the key: *APIs & Services → Credentials → Create credentials → API key*.
5. **Restrict the key** (click the key you just created):
   - *API restrictions → Restrict key* → tick only the three APIs above.
   - *Application restrictions:* if you run your own server with a fixed IP address, choose **IP addresses** and enter it. On Vercel there is no fixed IP, so leave this at *None* and rely on API restrictions and quotas.
6. Copy the key. You will need it in step 2 and 3. **Never commit it to Git.**

## Step 2: Run it on your computer

Requirements: [Node.js](https://nodejs.org/) 20 or newer and [Git](https://git-scm.com/).

```bash
git clone https://github.com/Zappelfry/geo-vertical.git
cd geo-vertical
npm install
```

Create your local configuration from the template:

```bash
# macOS / Linux
cp .env.example .env
# Windows (PowerShell)
Copy-Item .env.example .env
```

Open `.env` in a text editor and paste your key:

```
GOOGLE_MAPS_API_KEY=your-key-here
```

Start the app:

```bash
npm run dev
```

Open **http://localhost:3000** in your browser. A desktop computer has no GPS or compass, so the app uses a simulated location (Berlin by default). You can set your own with `VITE_TESTSTANDORT=lat,lng` in `.env`, e.g. `VITE_TESTSTANDORT=48.1374,11.5755` for Munich.

Optional checks:

```bash
npm test        # unit tests
npm run lint    # type check
npm run build   # production build into dist/
```

## Step 3: Put it online (HTTPS)

Phones only allow camera, location and compass on **HTTPS** pages. So the app has to be hosted somewhere. Choose one option.

### Option A: Vercel (recommended, free for personal use)

1. **Fork** this repository on GitHub (button at the top right), or push your clone to your own GitHub account.
2. Sign in at [vercel.com](https://vercel.com/) with your GitHub account and choose **Add New → Project**. Import your repository.
3. Vercel detects Vite automatically. Keep build command `npm run build` and output directory `dist`.
4. Under **Environment Variables** add `GOOGLE_MAPS_API_KEY` with your key (for *Production* and *Preview*).
   ⚠️ Do **not** use `VITE_GOOGLE_MAPS_API_KEY`. Anything starting with `VITE_` ends up in the browser and would be public.
5. Click **Deploy**. After a minute you get an address such as `https://your-project.vercel.app`.

### Option B: Your own server with Docker

```bash
docker build -t geo-vertical .
docker run -d --name geo-vertical -p 3000:3000 \
  -e GOOGLE_MAPS_API_KEY=your-key-here \
  geo-vertical
```

Put a reverse proxy with HTTPS in front of it (e.g. Caddy, Traefik or nginx with Let's Encrypt). To serve the app under a sub-path such as `/app/`, build with `--build-arg BASIS_PFAD=/app/` and set the environment variable `BASIS_PFAD=/app/` as well.

> Tip: For a key-free showcase you can build with `--build-arg VITE_NUR_DEMO=1` and run with `-e NUR_DEMO=1`. The API is then locked completely. Note that demo mode needs a data file at `public/demo/zurich.json`, which is **not** included in this repository (Google's terms do not allow publishing stored Places data).

## Step 4: Install it on your phone

**iPhone (Safari):**

1. Open your HTTPS address in **Safari** (other browsers on iOS cannot install PWAs).
2. Tap **Share** → **Add to Home Screen**.
3. Start the app from the home screen. Allow **camera**, **location** and **motion & orientation** when asked. If the camera stays black, tap **Start camera**.

**Android (Chrome):**

1. Open your HTTPS address in **Chrome**.
2. Tap the menu (⋮) → **Install app** (or *Add to Home screen*).
3. Start the app and allow camera and location.

**After an update:** close the app completely and start it again so the service worker loads the new version. On iOS you may have to remove the app from the home screen once and add it again.

## Configuration reference

| Variable | Where | Purpose |
|---|---|---|
| `GOOGLE_MAPS_API_KEY` | Server only (`.env`, Vercel, Docker) | Your Google key. **Required.** Never use a `VITE_` prefix. |
| `VITE_TESTSTANDORT` | Build (`.env`) | Simulated location for desktop testing, format `lat,lng`. Default: Berlin. |
| `PORT` | Server | Port of `server.ts`. Default `3000`. |
| `BASIS_PFAD` | Build and server | Sub-path if the app does not run at the domain root, e.g. `/app/`. Default `/`. |
| `VITE_NUR_DEMO` | Build | `1` = demo-only build, never calls Google (needs your own demo data file). |
| `NUR_DEMO` | Server | `1` = API locked (HTTP 403), no Google requests at all. |

## Protecting your key

- The key lives **only on the server**. Check: `.env` is listed in `.gitignore` and must never be committed.
- Restrict it to the three APIs (step 1, point 5).
- Set **quotas** and a **budget alert** (see [costs](#before-you-start-costs)).
- If your app is publicly reachable, anyone who finds the address can cause requests on your key. Keep the URL to yourself, or use a server with the built-in rate limit.
- If a key ever leaks: delete it in the Cloud Console immediately and create a new one.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `403 API_KEY_SERVICE_BLOCKED` | The key may not use this API. Under *Credentials → your key → API restrictions*, allow **Places API (New)** (and Geocoding/Elevation). |
| `REQUEST_DENIED` / billing errors | No billing account linked to the project, or the project is suspended. |
| "Google Places ist nicht konfiguriert" | `GOOGLE_MAPS_API_KEY` is missing on the server. Restart after editing `.env`; on Vercel, redeploy after adding the variable. |
| `429 Too many requests` | Built-in rate limit (60/hour per IP) reached. Wait, or adjust `src/services/anfragenbremse.ts`. |
| Camera stays black on iPhone | Make sure the page runs over HTTPS and tap **Start camera**. Check *Settings → Safari → Camera*. |
| Compass does not react | iOS asks for "motion & orientation" access only after a tap. Reload and allow it. |
| Old version after an update | Close the PWA completely; if needed remove it from the home screen and add it again. |
| Vercel: `FUNCTION_INVOCATION_FAILED` | Local imports in `api/` must end in `.js` (e.g. `./_shared.js`), even though the files are TypeScript. |

## Privacy and Google terms

- When you search, your **location and search terms are sent to Google** via your server. Google's [privacy policy](https://policies.google.com/privacy) applies.
- Your saved targets, settings and language stay **on your device** (browser storage).
- Places data comes from the Google Maps Platform. Its [terms of service](https://cloud.google.com/maps-platform/terms) apply. In particular, Places content must not be stored permanently as your own database, and Google attribution must stay visible.
- If you make your instance available to other people, you are responsible for its privacy notice and its costs.

## License

© 2026 Dirk Gerlach. **All rights reserved.**
You may view the code and run it for your own **private, non-commercial** use. Redistribution, commercial use and publishing it in app stores are not permitted. See [LICENSE](LICENSE).
