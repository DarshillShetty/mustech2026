# MUSTECH 2026 — Style Meets Technology

Official fest website for **MUSTECH 2026**, hosted by the Department of MCA and Meesee Gang.

- **Public site** — hero, about, vertical event showcase, registration form, contact
- **Admin dashboard** (`/admin`) — events, slots, registrations, CSV export, email settings
- **Backend** — Express + SQLite (`sql.js`), optional SMTP good-luck emails

## Stack

| Layer    | Tech                                              |
| -------- | ------------------------------------------------- |
| Frontend | React 19, Vite 8, Tailwind CSS 4, Motion, GSAP     |
| Backend  | Express 4, SQLite via `sql.js`, Nodemailer         |
| Hosting  | Render (Node web service) or Docker / Railway / Fly |

## Run locally

```bash
npm install
cp .env.example .env.local     # Windows: copy .env.example .env.local
npm run dev
```

- Site: <http://localhost:3000>
- Admin: <http://localhost:3000/admin>

`npm run dev` starts Express, which mounts Vite in middleware mode (single port, HMR on).

### Scripts

| Command         | What it does                                  |
| --------------- | --------------------------------------------- |
| `npm run dev`   | Express + Vite dev server on `PORT` (3000)    |
| `npm run build` | Production client build into `dist/`          |
| `npm run start` | Express in production mode (serves `dist/`)   |
| `npm run lint`  | TypeScript typecheck (`tsc --noEmit`)         |

## Environment variables

Copy `.env.example` and fill what you need:

- `ADMIN_PASSCODE` — admin dashboard passcode (or set it on first run in the UI)
- `SESSION_SECRET` — long random string that signs admin sessions
- `DATA_DIR` — SQLite location; point at a persistent volume in production
- `SMTP_*` — optional, for registration confirmation emails
- `GEMINI_API_KEY` — optional, for AI features

## Deploy from GitHub

The repo is deploy-ready: `render.yaml` is a Render Blueprint, and `Dockerfile` works on any container host.

### Render (recommended)

1. Push this repo to GitHub (branch `main`).
2. On [render.com](https://render.com): **New + → Blueprint → select this repo**.
3. Render reads `render.yaml`, builds the client, and starts the server.
4. In the dashboard, set `ADMIN_PASSCODE` (and optionally `SMTP_*`).

> **Data persistence:** the free plan has an ephemeral filesystem, so SQLite
> registrations reset on restart/redeploy. For a real fest, upgrade to Starter
> ($7/mo) and uncomment the `disk` + `DATA_DIR` block in `render.yaml`.

### Docker / Railway / Fly

```bash
docker build -t mustech2026 .
docker run -p 8080:8080 -v mustech-data:/data -e ADMIN_PASSCODE=change-me mustech2026
```

## Project layout

```
src/               React app (pages, components, services)
server/            Express API, SQLite layer, mailer
server/routes/     public.ts (catalog + registration), admin.ts
data/              Local SQLite file (gitignored)
public/assets/     Video and logo assets
render.yaml        Render Blueprint
Dockerfile         Portable production image
.github/workflows/ CI (typecheck + build)
```
