# PROJECT_STATUS.md — ARM BreastCare AI

**Updated:** 2026-12-16  
**Target Version:** `2.0.0`

---

## Milestone Status Summary

| Milestone | Scope | Status | Verification Evidence |
|---|---|---|---|
| **M1 — Existing Project Audit** | Repo inspection, baseline tests, latency probe, gap identification | **VERIFIED WORKING** | Audited `train.py`, `evaluate.py`, `routes.py`, `Upload.jsx`, `Index.jsx`; documented gaps |
| **M2 — Complete Core ML Pipeline** | WDBC verification, leakage-free 5-fold CV, 6 models incl. PyTorch MLP, XAI engine | **VERIFIED WORKING** | `python ml/train.py`, `python ml/evaluate.py`, `test_ml_pipeline.py` (6/6 passed) |
| **M3 — Complete Backend** | 15+ REST endpoints, Pydantic v2, batch CSV, ReportLab PDF, slowapi rate limits | **VERIFIED WORKING** | `pytest tests/ -v` (25/25 passed after final edit) |
| **M4 — Premium Frontend** | 12-page responsive UI, ARM BreastCare AI theme, light/dark mode, Recharts, code-splitting | **VERIFIED WORKING** | `npm run build` + `node tests/e2e.mjs` (12/12 checks, 6 viewports, 10 screenshots) |
| **M5 — Database & Authentication** | Optional Supabase RLS schema (`schema.sql`), non-PII hygiene, local SQLite & auth fallback | **VERIFIED WORKING** | Anonymous demo + local auth tested; real multi-account cloud RLS awaits Supabase project credentials |
| **M6 — Security & Quality** | Security headers, CSV injection protection, upload limits, latency benchmarks, regression suite | **VERIFIED WORKING** | `TEST_REPORT.md`, `SECURITY_REPORT.md`, `PERFORMANCE_REPORT.md` |
| **M7 — Free Deployment Config** | ₹0 unified Docker + `render.yaml` + GitHub Actions CI + `.env.example` | **IMPLEMENTED / AWAITING APPROVAL** | Local unified `FastAPI + backend/static` verified end-to-end; public push/deploy paused pending user approval |
| **M8 — Portfolio Documentation** | All 21 docs, learning guide, viva guide, resume bullets, handover report | **VERIFIED WORKING** | Generated and verified against actual observed tool outputs |

---

## Key Transformations Completed Since Baseline (`cdba41b`)

1. **Replaced Placeholder Models & Fixed Methodological Flaws:** Added genuine `ExtraTreesClassifier` and real `PyTorchMLPClassifier` (`nn.Module` with BatchNorm, Dropout, AdamW, ReduceLROnPlateau, early stopping), implemented 5-fold Stratified CV inside training folds only, fixed broken `evaluate.py`, and corrected invented `mm`/`mm²` units to accurate WDBC digitized-image units.
2. **Replaced Fake Explanations & Fake Image Upload:** Replaced heuristic deviation scores with exact Saabas Tree Path Decomposition, Linear Attribution, vectorized Integrated Gradients, and Symmetric Baseline Sensitivity; retired fake `Math.random()` CNN `Upload.jsx` and synthetic `Results.jsx` trend chart.
3. **Completed Full-Stack Platform:** Added Batch CSV classification (`<=2 MB`, `<=500` rows, CSV-injection safe), ReportLab PDF/CSV report downloads, interactive Dataset Explorer (569 samples, 2D PCA, correlation heatmap), Model Comparison (all 6 models, ROC/PR/Calibration/CM/Error Analysis), Model Training transparency page, Awareness (WHO/IARC/NCI), Architecture, About & Limitations, and Settings & Privacy.
4. **Fixed Unified SPA Routing Bug:** Caught and fixed `/models` API route shadowing React `/models` route in `backend/app/main.py` during Playwright E2E testing.
