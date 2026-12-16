# CHANGELOG.md — ARM BreastCare AI

## v2.0.0 (2026-12-16) — Full-Stack Research Upgrade & Verification
- **Rebranding & Guardrails:** Migrated from `Hope Connect` clinical claims to `ARM BreastCare AI` (*Data. Intelligence. Transparency.*) educational research platform; removed fake phone/UPI/assessment counts and placeholder `Math.random()` image analysis (`Upload.jsx`, `Results.jsx`, `MedicalChatBot.jsx`).
- **ML & PyTorch Pipeline:** Implemented genuine `ExtraTreesClassifier` and `PyTorchMLPClassifier` (`BreastCancerMLP` with BatchNorm, Dropout, AdamW, ReduceLROnPlateau, early stopping, `.pt` + NumPy parity fallback); added 5-fold Stratified CV on training split only, Brier scores, PR-AUC, calibration curves, bootstrap 95% CIs, and fixed broken `ml/evaluate.py`.
- **Dataset Integrity:** Verified 569 samples × 30 features, 0 missing values, 0 duplicates; replaced invented `mm`/`mm²` units with accurate WDBC digitized-image units; added `DATASET_CARD.md`.
- **Explainable AI:** Replaced deviation heuristic with exact Tree Path Decomposition (Saabas), Linear Attribution, vectorized Integrated Gradients, Symmetric Baseline Sensitivity, and ROC-AUC permutation importance.
- **FastAPI Backend:** Added `/api/ready`, `/api/models`, `/api/metrics`, `/api/dataset`, `/api/samples`, `/api/batch-template`, `/api/batch-predict`, `/api/explain`, `/api/report` (ReportLab PDF + safe CSV), `/api/predictions/export`, and protected `/api/admin/metrics`; fixed SPA `/models` route shadowing bug; added SlowAPI rate limiting, CSV formula-injection neutralization, and security headers.
- **Frontend UI (12 Pages):** Built collapsible sidebar + mobile drawer, Deep Navy/Rose Pink/Teal Light & Dark theme, code-split chunks, and all 12 functional research pages.
- **Verification & Docs:** Passed 25 backend/ML/security pytest cases and 12 Playwright E2E/responsive checks (320px–1440px); added full documentation, CI workflow, learning guide, and handover report.

## v1.0.0 (Prior Baseline — Commit `cdba41b`)
- Initial FastAPI + React + SQLite/Supabase prototype with Logistic Regression served as `best_model.pkl` and 8 API tests.
