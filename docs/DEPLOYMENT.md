# Live Deployment Guide (100% Free)

## What Is Already Online (Not Local)
- **Database:** Supabase PostgreSQL (`DBMS`, region `ap-south-1`, all 11 tables + RLS + 3 roles)
- **PDF Storage:** Supabase Storage private bucket (`academic-pdfs`)

## What We Deploy Next
- **Backend API (`backend/`):** **Render Free** *(handles 20 MB PDF uploads; Vercel serverless caps bodies at 4.5 MB)*
- **Frontend (`frontend/`):** **Vercel Free** *(fast CDN + HTTPS + `/api` proxy rewrite so cookies work on every browser/phone)*

---

## Step 1 — Push Code to GitHub (private repo recommended)
1. Create a new empty repository on https://github.com/new (name: `ktu-academic-hub`).
2. Run in `/Users/adithyakrishnansr/Documents/DBMS`:
   ```bash
   git add .
   git status   # verify backend/.env is NOT listed
   git commit -m "Initial KTU Academic Hub"
   git remote add origin https://github.com/<your-username>/ktu-academic-hub.git
   git push -u origin main
   ```

## Step 2 — Deploy Backend on Render (Free)
1. Sign in at https://render.com with GitHub → **New → Web Service** → select your repo.
2. Settings:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
   - **Health Check Path:** `/api/health`
3. Add Environment Variables (from your `backend/.env`):
   - `NODE_ENV=production`
   - `TRUST_PROXY=1`
   - `DB_SSL=true`
   - `SUPABASE_URL=https://ymreievdgfxitffrmnsq.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY=<your secret key>`
   - `SUPABASE_STORAGE_BUCKET=academic-pdfs`
   - `DATABASE_URL=<your Supabase Session pooler URI>`
   - `FRONTEND_ORIGIN=https://<your-vercel-domain>.vercel.app` *(update after Step 3)*
4. Click **Deploy** and copy your live backend URL (e.g., `https://ktu-academic-hub-api.onrender.com`).

## Step 3 — Deploy Frontend on Vercel (Free)
1. In `frontend/vercel.json`, replace the `/api` rewrite placeholder with your real Render URL:
   ```json
   {
     "rewrites": [
       { "source": "/api/:path*", "destination": "https://<your-render-url>/api/:path*" },
       { "source": "/(.*)", "destination": "/index.html" }
     ]
   }
   ```
   Commit & push that 1-line change.
2. Sign in at https://vercel.com with GitHub → **Add New Project** → select your repo.
3. Settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
4. Click **Deploy** and copy your public URL (e.g., `https://ktu-academic-hub.vercel.app`).
5. Back in **Render → Environment**, set `FRONTEND_ORIGIN` to your exact Vercel URL → Render restarts automatically.

## Step 4 — Create Your First Admin Account (1 time)
Run this once from your Mac (it writes directly to your **live Supabase database**, not your Mac):
```bash
cd /Users/adithyakrishnansr/Documents/DBMS/backend && npm run create-admin
```
Then open your **public `https://....vercel.app` link** from any phone or laptop and sign in!
