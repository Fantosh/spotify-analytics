# 🎵 Spotify Analytics — Windows Setup Guide

## Prerequisites
- PHP 8.1+ (verify: `php -v`)
- PostgreSQL 14+ (verify: `pg_isready`)
- Node.js 18+ (verify: `node -v`)

---

## Step 1 — Spotify App Credentials

1. Go to https://developer.spotify.com/dashboard
2. Click **Create app**
3. Set **Redirect URI** to exactly: `http://127.0.0.1:8000/api/auth/spotify_callback`
   > ⚠️ Must be EXACTLY this — no trailing slash, no "localhost"
4. Save your **Client ID** and **Client Secret**

---

## Step 2 — Configure Backend

Edit `backend\.env` and fill in your values:

```
SPOTIFY_CLIENT_ID=your_client_id_here
SPOTIFY_CLIENT_SECRET=your_client_secret_here
SPOTIFY_REDIRECT_URI=http://127.0.0.1:8000/api/auth/spotify_callback
DB_HOST=localhost
DB_PORT=5432
DB_NAME=spotify_analytics
DB_USER=postgres
DB_PASS=your_postgres_password
APP_ENV=development
FRONTEND_URL=http://127.0.0.1:5173
```

---

## Step 3 — Database Setup

Open PowerShell and run:

```powershell
psql -U postgres
```

Inside psql:
```sql
CREATE DATABASE spotify_analytics;
\q
```

Then load the schema (run from the `backend` folder):
```powershell
cd path\to\spotify-analytics\backend
psql -U postgres -d spotify_analytics -f schema.sql
```

Verify tables were created:
```powershell
psql -U postgres -d spotify_analytics -c "\dt"
```
You should see 11 tables listed.

---

## Step 4 — Start the Backend

Open **Terminal 1** (keep it open):

```powershell
cd path\to\spotify-analytics\backend
php -S 127.0.0.1:8000 router.php
```

You should see:
```
PHP 8.x Development Server (http://127.0.0.1:8000) started
```

Test it — open in browser: http://127.0.0.1:8000/api/auth/login
Expected: `{"success":false,"error":"Method not allowed"}`

---

## Step 5 — Start the Frontend

Open **Terminal 2** (keep it open):

```powershell
cd path\to\spotify-analytics\frontend
copy .env.example .env.local
npm install
npm run dev
```

---

## Step 6 — Open the App

Go to: **http://127.0.0.1:5173**

1. Click **Get Started**
2. Click **Continue with Spotify**
3. Authorise the app
4. Choose your role (Listener or Creator)
5. Your dashboard loads with real data! 🎉

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `Route not found` in browser | Make sure you started PHP with `router.php`, not `index.php` |
| `Unable to connect` | PHP server not running — check Terminal 1 |
| Spotify shows "Invalid redirect_uri" | Redirect URI in Spotify Dashboard must be exactly `http://127.0.0.1:8000/api/auth/spotify_callback` |
| CORS error in console | Check `FRONTEND_URL=http://127.0.0.1:5173` in `backend\.env` |
| `state_mismatch` error | Try in an Incognito window |
| `psql: No such file or directory` | Add PostgreSQL to your PATH |
| `npm: command not found` | Install Node.js from https://nodejs.org |

---

## How It Works

```
Browser (127.0.0.1:5173)
    ↕  API calls (Authorization: Bearer token)
PHP Backend (127.0.0.1:8000)
    ↕  SQL queries
PostgreSQL (localhost:5432)
    ↕  OAuth + data
Spotify API
```

Two terminals must always stay open while using the app.
