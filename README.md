# 🦙 Lama Lounge – Coolify Test App

Kleine (lama-gethematiseerde) full-stack test-app om deploys met **Coolify** vanuit een **GitHub-repository** te testen.

- **Frontend:** React 19 (Vite)
- **Backend:** Node.js 22 + Express 5
- **Database:** PostgreSQL (tabel wordt automatisch aangemaakt bij de start)

De app toont een statuspagina (API, databaseverbinding, Postgres-versie, containernaam, commit) en een eenvoudige berichtenlijst. Zo zie je meteen of de database werkt en of de data een redeploy overleeft.

## API

| Methode | Pad                  | Beschrijving                              |
|---------|----------------------|-------------------------------------------|
| GET     | `/api/health`        | Status van app en database (503 als DB down) |
| GET     | `/api/messages`      | Laatste 100 berichten                     |
| POST    | `/api/messages`      | `{ "text": "..." }` toevoegen             |
| DELETE  | `/api/messages/:id`  | Bericht verwijderen                       |

## Omgevingsvariabelen

| Variabele       | Verplicht | Standaard | Uitleg                                  |
|-----------------|-----------|-----------|-----------------------------------------|
| `DATABASE_URL`  | ja        | –         | `postgres://user:pass@host:5432/db`     |
| `PORT`          | nee       | `3000`    | Poort waarop de app luistert            |
| `DATABASE_SSL`  | nee       | `false`   | `true` voor externe Postgres met SSL    |

---

## Naar GitHub pushen

Maak op GitHub een lege repository (zonder README) en voer in deze map uit:

```bash
git remote add origin git@github.com:<jouw-gebruiker>/coolify-test-app.git
git push -u origin main
```

(De repo is al geïnitialiseerd met een eerste commit.)

---

## Deployen met Coolify

Je kunt kiezen uit twee manieren. **Optie A** is het eenvoudigst om te testen.

### Optie A – Docker Compose (app + database in één keer)

1. Coolify → **Projects** → kies project/omgeving → **+ New** → **Public Repository** (of **Private Repository (with GitHub App)**).
2. Repository-URL invullen, branch `main`.
3. **Build Pack:** `Docker Compose` · **Docker Compose Location:** `/docker-compose.yml`.
4. Coolify herkent de services `app` en `db`. Bij `app` kun je een domein zetten (of het automatisch gegenereerde houden).
5. **Deploy.**

Gebruiker en wachtwoord van Postgres worden automatisch door Coolify gegenereerd via `SERVICE_USER_POSTGRES` / `SERVICE_PASSWORD_POSTGRES`. De data staat in het volume `pgdata`.

### Optie B – Dockerfile + aparte Postgres-resource in Coolify

1. **+ New** → **Database** → **PostgreSQL** → starten. Kopieer de **Postgres URL (internal)**.
2. **+ New** → repository → **Build Pack:** `Dockerfile` (of `Nixpacks` werkt ook).
3. **Ports Exposes:** `3000`.
4. Onder **Environment Variables:** `DATABASE_URL` = de interne URL uit stap 1.
5. Zorg dat app en database in **hetzelfde project/omgeving** staan (zelfde netwerk), of zet "Connect to Predefined Network" aan.
6. **Deploy.**

### Testen of alles werkt

- Open het domein → Status moet **API OK** en **Database OK** tonen.
- Voeg een bericht toe, klik **Redeploy** in Coolify, en ververs: het bericht moet er nog staan (persistente data).
- Push een wijziging naar GitHub: met automatische deploys (webhook/GitHub App) zie je de commit-hash veranderen op de statuspagina (vink in Coolify *Include Source Commit in Build* aan om `SOURCE_COMMIT` te krijgen).
- Health check in Coolify: pad `/api/health`, poort `3000`.

---

## Lokaal draaien

**Met Docker:**

```bash
docker compose -f docker-compose.yml -f docker-compose.local.yml up --build
# → http://localhost:3000
```

**Zonder Docker** (je hebt een Postgres nodig):

```bash
cp .env.example .env          # pas DATABASE_URL aan
npm install
export $(grep -v '^#' .env | xargs)
npm run dev                   # frontend op :5173, API op :3000
```

Productie-build lokaal: `npm run build && npm start`.
