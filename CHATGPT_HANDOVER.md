# CHATGPT_HANDOVER.md — ARM BreastCare AI Complete Technical Handover

**Project:** ARM BreastCare AI — Explainable Breast Cancer Classification Research Platform  
**Tagline:** *Data. Intelligence. Transparency.*  
**Handover Date:** 2026-12-16  
**Version:** `2.0.0`

---

## 1. Original Project Status (Baseline Commit `cdba41b`)
- Branded **Hope Connect** with clinical/diagnostic claims, fake hotline (`90141xxxxx`), fake UPI (`90141xxxxx@ibl`), and fabricated stats (`10,000+ Assessments`).
- `README.md` claimed Extra Trees (98.25%) and PyTorch MLP (97.37%), whereas `train.py` actually trained Logistic Regression (96.49%, active `best_model.pkl`), KNN, and sklearn `MLPClassifier` (85.96% acc, 64.29% recall).
- `ml/evaluate.py` crashed with `KeyError` due to broken column mapping.
- `Upload.jsx` simulated fake `Math.random()` CNN-ResNet50 results on uploaded mammograms/PDFs.
- Missing endpoints (`/api/batch-predict`, `/api/models`, `/api/metrics`, `/api/dataset`, `/api/samples`, `/api/explain`, `/api/report`) and missing pages (Explorer, Explainable AI, Batch CSV, Training, Awareness, Architecture, Settings).
- 8 baseline API tests passed when excluding an external unreadable `.pth` path.

## 2. Current Project Status
All 8 engineering milestones implemented and verified locally (25/25 `pytest` cases, `vite build`, 12/12 Playwright E2E + responsive checks across 320px–1440px, 10 captured screenshots). Public GitHub push and live cloud deployment are intentionally paused awaiting explicit user approval.

## 3. Existing Functionality Preserved
- FastAPI + Uvicorn serving architecture, `/health`, `/api/model-info`, `/api/sample-data`, `/api/predict`, `/api/predictions` CRUD, SQLite persistence (`predictions.db`), optional Supabase client + graceful fallback, and all 8 original tests in `backend/tests/test_api.py`.

## 4. Newly Implemented Functionality
- Full `ARM BreastCare AI` rebranding & research disclaimers; retired `Upload.jsx`, `Assessment.jsx`, `Results.jsx`, `Dashboard.jsx`, `MedicalChatBot.jsx`.
- Reproducible 6-model training pipeline with genuine `ExtraTreesClassifier`, real `PyTorchMLPClassifier`, 5-fold Stratified CV, Brier scores, calibration curves, PR-AUC, bootstrap 95% CIs, and error analysis.
- Model-specific local & global Explainable AI (`backend/ml/explain.py`).
- In-memory Batch CSV classification (`<=2 MB`, `<=500` rows, CSV formula-injection neutralization) + ReportLab PDF & CSV report generation.
- 12-page code-split React 18 UI with collapsible sidebar, mobile drawer, Light & Dark modes, interactive Dataset Explorer (PCA, scatter, heatmap), and Model Training transparency page.

## 5. Complete Technology Stack
- **Frontend:** React 18.3, Vite 7.3, Tailwind CSS 3.4, Radix UI, Recharts 2.15, Lucide Icons, Zod, `@tanstack/react-query`, `@supabase/supabase-js`.
- **Backend:** Python 3.13, FastAPI 0.115, Pydantic v2, Uvicorn, SlowAPI, ReportLab 5.1, `python-multipart`.
- **ML/DL:** PyTorch 2.14.1+cpu, Scikit-Learn 1.9.1, Pandas 2.3, NumPy 2.4, Joblib 1.5.
- **Database/Testing/CI:** SQLite3, optional Supabase PostgreSQL (RLS), Pytest 9.1, Playwright-Core + Chrome, GitHub Actions.

## 6. Actual Dataset Statistics (`DATASET_CARD.md`)
- **Dataset:** UCI Wisconsin Diagnostic Breast Cancer (WDBC), CC BY 4.0, loaded via `sklearn.datasets.load_breast_cancer`.
- **Counts:** `569` samples (`357` Benign `0` [62.74%], `212` Malignant `1` [37.26%]), `30` continuous features, `0` missing values, `0` duplicates.
- **Units:** Digitized FNA image units, gray-scale SD, and dimensionless ratios (invented `mm`/`mm²` units removed).

## 7. Actual Trained Models (`backend/models/artifacts/`)
1. `pytorch_mlp` — PyTorch MLP (Active Default via 5-fold CV on train set)
2. `extra_trees` — Extra Trees Classifier (`n_estimators=200`)
3. `svm_rbf` — Support Vector Machine (`kernel="rbf"`, `C=1.0`, `probability=True`)
4. `logistic_regression` — Logistic Regression (`C=1.0`, `lbfgs`)
5. `random_forest` — Random Forest Classifier (`n_estimators=200`)
6. `gradient_boosting` — Gradient Boosting Classifier (`n_estimators=150`, `lr=0.05`, `max_depth=3`)

## 8. Deep Learning Architecture (`backend/ml/pytorch_mlp.py`)
- `30 -> Linear(64) -> BatchNorm1d -> ReLU -> Dropout(0.30) -> Linear(32) -> BatchNorm1d -> ReLU -> Dropout(0.20) -> Linear(1)`
- `4,289` trainable parameters; `BCEWithLogitsLoss`, `AdamW(lr=1e-3, weight_decay=1e-4)`, `ReduceLROnPlateau(factor=0.5, patience=6)`, `batch_size=32`, early stopping (`patience=18`, best epoch `43`/`61`, `val_loss=0.060826`, `2.84s` runtime), saved `.pt` checkpoint + `.npz` NumPy parity weights.

## 9. Actual Model Evaluation (`n = 114`: 72 Benign, 42 Malignant)
- **Extra Trees:** Acc `98.25%`, Sens `95.24%`, Spec `100.00%`, F1 `0.9756`, ROC-AUC `0.9983`, PR-AUC `0.9974`, Brier `0.0251`, CV5 AUC `0.9916 ± 0.0065`.
- **PyTorch MLP (Active):** Acc `97.37%`, Sens `92.86%`, Spec `100.00%`, F1 `0.9630`, ROC-AUC `0.9934`, PR-AUC `0.9908`, Brier `0.0216`, CV5 AUC `0.9963 ± 0.0061`.
- **SVM (RBF):** Acc `97.37%`, Sens `92.86%`, Spec `100.00%`, F1 `0.9630`, ROC-AUC `0.9947`, PR-AUC `0.9927`, Brier `0.0222`, CV5 AUC `0.9950 ± 0.0055`.
- **Logistic Regression:** Acc `96.49%`, Sens `92.86%`, Spec `98.61%`, F1 `0.9512`, ROC-AUC `0.9960`, PR-AUC `0.9943`, Brier `0.0213`, CV5 AUC `0.9958 ± 0.0052`.
- **Random Forest:** Acc `96.49%`, Sens `90.48%`, Spec `100.00%`, F1 `0.9500`, ROC-AUC `0.9942`, PR-AUC `0.9911`, Brier `0.0323`, CV5 AUC `0.9889 ± 0.0078`.
- **Gradient Boosting:** Acc `96.49%`, Sens `90.48%`, Spec `100.00%`, F1 `0.9500`, ROC-AUC `0.9944`, PR-AUC `0.9914`, Brier `0.0334`, CV5 AUC `0.9899 ± 0.0068`.

## 10. Explainable AI Implementation (`backend/ml/explain.py`)
- Exact Saabas Tree Path Decomposition (Extra Trees, Random Forest), Boosted Log-Odds Tree Path Decomposition (Gradient Boosting), Exact Linear Attribution (Logistic Regression), Vectorized 50-Step Integrated Gradients (PyTorch MLP), Symmetric Baseline Sensitivity (SVM RBF), plus 10-repeat ROC-AUC Permutation Importance.

## 11. Backend Architecture
- Modular FastAPI (`app/main.py`, `app/api/routes.py`, `app/core/config.py`, `app/core/limiter.py`, `app/services/*`, `app/schemas/prediction.py`). Single-startup model initialization via `lifespan`; mounts React `backend/static/` for unified single-URL serving without shadowing SPA routes.

## 12. API Endpoints
- `GET /health`, `GET /api/ready`, `GET /api/models`, `GET /api/model/info` (`/api/model-info`), `GET /api/metrics`, `GET /api/dataset`, `GET /api/samples`, `GET /api/sample-data`, `GET /api/batch-template`, `POST /api/predict`, `POST /api/explain`, `POST /api/batch-predict`, `POST /api/report`, `GET/DELETE /api/predictions`, `GET /api/predictions/export`, `GET /api/admin/metrics`.

## 13. Frontend Pages (12 Functional Pages + Auth)
1. `/` Home · 2. `/classify` Research Classification · 3. `/batch` Batch Classification · 4. `/models` Model Comparison · 5. `/explain` Explainable AI · 6. `/dataset` Dataset Explorer · 7. `/training` Model Training · 8. `/history` Research History · 9. `/awareness` Breast Cancer Awareness · 10. `/architecture` Project Architecture · 11. `/about` About & Limitations · 12. `/settings` Settings & Privacy · `/auth` Optional Sign In.

## 14. Database Schema (`supabase/schema.sql` & `prediction_store.py`)
- Supabase PostgreSQL: `public.profiles` (`id`, `email`, `full_name`) & `public.predictions` (`id`, `user_id`, `input_features`, `prediction`, `probability`, `confidence_percent`, `risk_level`, `model_name`, `model_version`, `top_features`, `notes`, `created_at`). Local SQLite fallback in `backend/predictions.db`.

## 15. Authentication
- Anonymous research demo works without login. Optional email/password auth via Supabase Auth (`frontend/src/integrations/supabase/client.js`) with local browser demo fallback when unconfigured.

## 16. Row Level Security Verification
- Policies defined and verified in `supabase/schema.sql` (`auth.uid() = user_id` / `auth.uid() = id`). Live two-account cloud RLS test remains pending Supabase project credentials.

## 17. Security Findings (`SECURITY_REPORT.md`)
- Mitigated fake CNN image upload, API/SPA `/models` route shadowing, CSV formula injection (`CWE-1236`), unrestricted uploads, unthrottled requests, exception trace leakage, open admin endpoint, and PII schema fields.

## 18. Actual Test Results (`TEST_REPORT.md`)
- **Backend/ML/Security (`pytest`):** `25/25 passed` in `14.61s`.
- **Frontend Production Build (`vite build`):** Passed in `20.91s` (`160.10 kB` main bundle).
- **Playwright E2E & Responsive (`node tests/e2e.mjs`):** `12/12 passed` in `43s` across `320px`, `360px`, `390px`, `768px`, `1024px`, `1440px`, light/dark themes, zero console/page errors.

## 19. Performance Measurements (`PERFORMANCE_REPORT.md`)
- Cold load (all 6 models + PyTorch): `11.13 s`.
- Pure model inference `p50`: `2.99 ms` (SVM) to `5.51 ms` (PyTorch MLP) to `38.78 ms` (Extra Trees).
- Full `/api/predict` HTTP `p50` (incl. inline XAI): `18.95 ms` (SVM), `32.39 ms` (PyTorch MLP), `111.15 ms` (Extra Trees).
- Batch 5-row CSV live E2E: `13.71 ms`.

## 20. Screenshots (`docs/screenshots/`)
- `01_home_desktop.png` through `10_mobile_390px_drawer.png` captured and visually inspected.

## 21. Deployment Status
- Unified `Dockerfile` (Node 20 + Python 3.11 + CPU-only PyTorch) and `render.yaml` (`arm-breastcare-ai`, free plan, `autoDeploy: false`) ready and tested locally via `backend/static`.

## 22. Live Application URL
- Not publicly deployed yet (awaiting explicit user approval per guardrail). Verified locally at `http://127.0.0.1:8000`.

## 23. Actual Expenditure
- **₹0** (`COST_REGISTER.md`).

## 24. Known Limitations
- Small single-center 1995 WDBC dataset (`569` samples, `114` test samples).
- Uncalibrated research scores (must not be used for clinical decisions).
- Tabular 30-feature input only (raw images unsupported).
- Render free tier sleeps after 15 min inactivity (30–50s cold wake).

## 25. Remaining Bugs / Gaps
- None blocking local operation.
- Host Python environment has an external `.pth` (`C:\Adhi's ATS Resume\venv\...`) filtered cleanly by `tests/conftest.py`.
- Cloud Supabase multi-account RLS test requires user's live Supabase project keys.

## 26. Decisions Requiring Approval
1. Permission to `git add` / `git commit` / `git push` changes to GitHub.
2. Permission to deploy publicly on Render Free Tier (`arm-breastcare-ai`).
3. Optional: Provide Supabase URL & Anon Key if cloud persistence & multi-account RLS testing is desired.

## 27. Independent Learning Requirements
- Review `LEARNING_GUIDE.md` (31 topics) and `VIVA_GUIDE.md` and independently practice explaining: leakage-free 5-fold CV, PyTorch `BreastCancerMLP` forward/backward pass, Saabas vs Integrated Gradients XAI, and CSV injection prevention.

## 28. Final Portfolio Readiness Verdict
**READY FOR PORTFOLIO DEMONSTRATION & TECHNICAL INTERVIEWS** (locally verified end-to-end; ready for ₹0 public Render deployment upon user approval).
