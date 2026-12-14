# ─────────────────────────────────────────────────────────────
# G(e)o Vertical — die App
#
# BASIS_PFAD steuert, unter welchem Pfad die App läuft. Auf dem Server
# teilen sich App und Produktwebseite eine Domain; die App liegt dort
# unter /app/. Ohne diesen Pfad zeigten alle erzeugten Verweise ins Leere.
# ─────────────────────────────────────────────────────────────

FROM node:22-alpine AS build
WORKDIR /app

ARG BASIS_PFAD=/
ENV BASIS_PFAD=${BASIS_PFAD}
# VITE_NUR_DEMO=1 baut eine reine Demo (Zürich-Datensatz, keine Google-Abfragen).
ARG VITE_NUR_DEMO=
ENV VITE_NUR_DEMO=${VITE_NUR_DEMO}

COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app

ENV NODE_ENV=production
ARG BASIS_PFAD=/
ENV BASIS_PFAD=${BASIS_PFAD}
# server.ts hört auf PORT, Vorgabe 3000. Vorher stand hier 8080 — das
# passte nicht zusammen.
ENV PORT=3000

COPY --from=build /app /app

# Ohne eigenen Nutzer liefe der Dienst als root.
RUN addgroup -S gv && adduser -S gv -G gv && chown -R gv:gv /app
USER gv

EXPOSE 3000

CMD ["npx", "tsx", "server.ts"]
