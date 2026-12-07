# DEPLOYMENT.md — Cream & Crumbs

**Last Updated:** 2026-12-03  
**Deployment Status:** Local Development Ready (Not Deployed to Production)

---

## 1. Infrastructure Overview

| Layer | Platform | Status | Notes |
|---|---|---|---|
| Source Control | Git + GitHub | Pending | `git` CLI not yet installed on local machine; `.gitignore` created |
| Frontend | Vercel | Planned | Hosts `frontend/` React + Vite + Tailwind build |
| Backend | Node.js Host (TBD) | Planned | Hosts `backend/` Express REST API |
| Database, Auth & Storage | Supabase | Configured (URL + Publishable Key) | `database_setup.sql` prepared; pending manual SQL Editor execution |

---

## 2. Required Environment Variables (Template — Never Store Actual Secrets)

### Frontend (`frontend/.env.example`)
- `VITE_API_BASE_URL` — Express backend base URL (`http://localhost:5000/api/v1` locally)
- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` — Supabase publishable/anon key (safe for browser; RLS-protected; `VITE_SUPABASE_ANON_KEY` also supported as fallback)

### Backend (`backend/.env.example`)
- `PORT` — Server port (`5000`)
- `NODE_ENV` — `development` | `production`
- `CORS_ORIGIN` — Allowed frontend origin(s) (`http://localhost:5173` locally)
- `SUPABASE_URL` — Supabase project URL
- `SUPABASE_ANON_KEY` — Supabase publishable/anon key
- `SUPABASE_SERVICE_ROLE_KEY` — Server-side privileged secret key (**backend only, never expose to frontend**)
