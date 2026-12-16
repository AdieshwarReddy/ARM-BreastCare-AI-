# ARCHITECTURE.md — ARM BreastCare AI

## System Overview
ARM BreastCare AI uses a unified single-origin architecture in production (FastAPI serving the compiled React 18 SPA from `backend/static`) and decoupled hot-reload servers during local development (`vite` on `:5173`, `uvicorn` on `:8000`).

```
┌──────────────────────────────────────────────────────────────────────┐
│                      Web Browser (React 18 SPA)                      │
│  12 Pages · Deep Navy/Rose/Teal Design System · Light/Dark · Recharts │
└───────────────┬──────────────────────────────────────┬───────────────┘
                │ Same-Origin REST + FormData          │ Optional Auth
                ▼                                      ▼
┌────────────────────────────────────┐   ┌─────────────────────────────┐
│        FastAPI ML Server           │   │   Optional Supabase Auth    │
│  - /api/predict, /api/batch-predict│   │   + PostgreSQL (RLS)        │
│  - /api/explain, /api/report (PDF) │   │   (Fallback: SQLite + Demo) │
│  - /api/models, /metrics, /dataset │   └─────────────────────────────┘
│  - SlowAPI Rate Limit + SecHeaders │
└───────────────┬────────────────────┘
                │ Loaded once at startup (lifespan)
                ▼
┌────────────────────────────────────┐
│     Versioned ML/PyTorch Suite     │
│  - 6 Pipelines (train.py / .pkl)   │
│  - PyTorch BreastCancerMLP (.pt)   │
│  - Exact Local & Global XAI Engine │
└────────────────────────────────────┘
```

## Key Architectural Guarantees
1. **Single-Startup Model Registry (`backend/app/services/ml_service.py`):** Loads all 6 trained pipelines, `evaluation_artifacts.json`, `dataset_summary.json`, and `wdbc_samples.json` once during FastAPI `lifespan` startup.
2. **Route Separation (`backend/app/main.py`):** All REST endpoints live under `/api/*` (with only `GET /health` aliased at root) so SPA routes like `/models` and `/dataset` are never shadowed on browser refresh.
3. **Zero-Config Resilience (`frontend/src/integrations/supabase/client.js` & `prediction_store.py`):** Works immediately via FastAPI + local SQLite without cloud Supabase credentials.
4. **Stateless Batch Processing (`backend/app/services/batch_service.py`):** Uploaded CSVs (`<= 2 MB`, `<= 500` rows) are parsed and classified strictly in-memory without writing files to disk.
