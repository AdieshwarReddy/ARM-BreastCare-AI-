# DEPLOYMENT_GUIDE.md — ARM BreastCare AI (₹0 Free Deployment)

## 1. Recommended ₹0 Architecture: Unified Docker Web Service on Render

Serving the compiled React production bundle (`frontend/dist`) directly from FastAPI (`/app/static`) inside a single free Render Docker Web Service eliminates:
- Cross-origin CORS issues between separate frontend and backend domains
- Multi-service orchestration overhead
- Any additional hosting cost (**₹0/month**)

### Free-Tier Resource Profile
- **RAM Limit (Render Free):** 512 MB (CPU-only PyTorch wheel avoids 2.5 GB CUDA bloat).
- **Sleep Behavior:** Spins down after 15 minutes of inactivity; cold wake takes ~30–50 seconds.
- **Health Check Path:** `/health` (returns `200` with `model_loaded: true`).

---

## 2. Deployment Configuration Files
- [Dockerfile](Dockerfile): 2-stage build (`node:20-alpine` builds React -> `python:3.11-slim` installs CPU-only PyTorch + `backend/requirements.txt`, runs `python ml/train.py && python ml/evaluate.py`, runs as non-root `appuser`).
- [render.yaml](render.yaml): Defines free Render Docker service `arm-breastcare-ai` (`autoDeploy: false` so public deploys require explicit approval).
- [backend/.env.example](backend/.env.example) & [frontend/.env.example](frontend/.env.example): Documented optional environment variables.

---

## 3. Local Production Simulation (Unified Single-URL)
```bash
# 1. Build React bundle
cd frontend
npm ci
npm run build

# 2. Copy into backend/static
rm -rf ../backend/static && cp -r dist ../backend/static

# 3. Run FastAPI serving both API and React UI
cd ../backend
uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Open `http://127.0.0.1:8000/` for the full application and `http://127.0.0.1:8000/docs` for Swagger UI.

---

## 4. Public Deployment Steps (Execute Only After User Approval)
1. Push verified branch to GitHub (`git push origin main`).
2. In Render Dashboard -> **New +** -> **Blueprint** (or **Web Service** connected to the GitHub repo), select `render.yaml` / `Dockerfile`, confirm **Free** plan (`$0/month`).
3. Leave `ADMIN_API_KEY` empty or set a strong secret if admin telemetry is desired.
4. Once live, verify the public URL against `/health`, `/api/ready`, `/classify`, `/models`, and `/batch`.
