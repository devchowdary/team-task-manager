## Team Task Manager (Full-Stack)

Simplified Trello/Asana-style app with:
- **JWT auth** (signup/login)
- **Projects** (creator is **Admin**)
- **Members** (Admin can add/remove members)
- **Tasks** (title/description/due date/priority/status + assignee)
- **Role-based access**
  - **Admin**: manage members + all tasks
  - **Member**: view/update **assigned tasks only** (status updates)
- **Dashboard** (assigned totals, by-status, overdue)

### Tech Stack
- **Frontend**: React + TypeScript + Vite
- **Backend**: Express + TypeScript
- **DB**: PostgreSQL via Prisma ORM

---

## Local Setup

### Prerequisites
- Node.js 20+
- A PostgreSQL database (local Postgres, Docker, or any hosted Postgres)

### 1) Install dependencies

From repo root:

```bash
npm install
```

### 2) Configure environment variables

Backend:
- Copy `apps/api/.env.example` → `apps/api/.env`
- Set `DATABASE_URL` to your Postgres URL
- Set `JWT_SECRET` to any random secret

Frontend:
- Copy `apps/web/.env.example` → `apps/web/.env`
- Keep `VITE_API_URL` as `http://localhost:8080`

### 3) Generate Prisma client + run migrations

```bash
cd apps/api
npx prisma generate
npx prisma migrate dev --name init
```

### 4) Run both apps

From repo root:

```bash
npm run dev
```

- Web: `http://localhost:5173`
- API: `http://localhost:8080/api/health`

---

## Railway Deployment (Mandatory)

You can deploy as **two services** (recommended) or a **single service**.

### Option A (recommended): 2 Railway services (Web + API)

1) Create a Railway project
2) Add a **PostgreSQL** database to the project
3) Create **Service 1: API**
   - Root directory: `apps/api`
   - Variables:
     - `DATABASE_URL` (from Railway Postgres)
     - `JWT_SECRET`
     - `PORT` = `8080` (or omit; Railway sets `PORT`)
     - `CORS_ORIGIN` = your Web service URL (e.g. `https://<web>.up.railway.app`)
   - Build command: `npm install && npm run build && npx prisma generate && npx prisma migrate deploy`
   - Start command: `npm run start`

4) Create **Service 2: Web**
   - Root directory: `apps/web`
   - Variables:
     - `VITE_API_URL` = your API service URL (e.g. `https://<api>.up.railway.app`)
   - Build command: `npm install && npm run build`
   - Start command: `npm run preview -- --host 0.0.0.0 --port $PORT`

### Option B: Single Railway service (API serves the built Web)

1) Deploy from repo root
2) Add Railway Postgres
3) Variables:
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `SERVE_WEB=1`
   - `CORS_ORIGIN` can be omitted (same-origin)
4) Build command:

```bash
npm install && npm run build && cd apps/api && npx prisma generate && npx prisma migrate deploy
```

5) Start command:

```bash
npm run start
```

---

## Demo Script (2–5 minutes)

1) Signup/Login
2) Create a project (show you are **Admin**)
3) Add a member by email
4) Create tasks with priority, due date, and assignee
5) Login as Member: show only assigned tasks, update status
6) Dashboard: totals, status breakdown, overdue

