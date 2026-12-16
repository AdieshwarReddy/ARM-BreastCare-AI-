# ARM BreastCare AI — Explainable Breast Cancer Classification Research Platform
**Deployed Link: https://arm-breast-care-ai.onrender.com/architecture**
> **Tagline:** *Data. Intelligence. Transparency.*

[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=flat&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react)](https://react.dev)
[![PyTorch](https://img.shields.io/badge/PyTorch-2.x-EE4C2C?style=flat&logo=pytorch)](https://pytorch.org)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-1.9-F7931E?style=flat&logo=scikit-learn)](https://scikit-learn.org)
[![Tests](https://img.shields.io/badge/Pytest-25%20Passed-brightgreen)](TEST_REPORT.md)
[![E2E](https://img.shields.io/badge/Playwright%20E2E-12%20Passed-brightgreen)](TEST_REPORT.md)
[![Budget](https://img.shields.io/badge/Cost-%E2%82%B90%20Open%20Source-blue)](COST_REGISTER.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

---

## 1. What Is This Project? (Plain-English Overview)

**ARM BreastCare AI** is a full-stack, explainable AI/ML research web application built to classify breast mass cellular measurements as **Benign** or **Malignant** using the public **Wisconsin Diagnostic Breast Cancer (WDBC)** benchmark dataset.

Instead of acting like a black-box classifier, the platform lets anyone—students, researchers, or technical reviewers—**run predictions across 6 trained ML & Deep Learning models, inspect why a model made a decision feature-by-feature, explore the dataset interactively, process batch CSV experiments, and export PDF research reports.**

> ⚠️ **Important Educational & Medical Disclaimer:**  
> This application is strictly an **educational and AI/ML research portfolio platform**. It is **not** clinically validated, FDA/CE approved, or affiliated with any hospital. Outputs are research benchmark model scores computed on a 1995 public dataset (`569` samples) and must **never** be used for medical screening, diagnosis, or treatment decisions.

---

## 2. Why Recruiters & Engineers Care (Key Highlights)

| Engineering Area | What Was Actually Built & Verified |
|---|---|
| **Zero Data Leakage ML Pipeline** | Stratified 80/20 split (`455` train / `114` test) **before** fitting `SimpleImputer` + `StandardScaler`; 5-fold Stratified Cross-Validation inside training folds only; 0 duplicate records verified. |
| **Classical ML + Real PyTorch Deep Learning** | Trains & benchmarks **Extra Trees**, **Random Forest**, **SVM (RBF)**, **Logistic Regression**, **Gradient Boosting**, and a custom **PyTorch `BreastCancerMLP`** (`BatchNorm1d`, `Dropout`, `AdamW`, `ReduceLROnPlateau`, early stopping, `.pt` checkpoint + pure-NumPy parity fallback). |
| **Genuine Model-Specific Explainable AI (XAI)** | Computes real local attributions for all 6 models—Exact Saabas Tree Path Decomposition, Boosted Log-Odds Decomposition, Linear Attribution, vectorized 50-step PyTorch Integrated Gradients, and Symmetric Baseline Sensitivity—plus ROC-AUC Permutation Importance. |
| **Production-Ready FastAPI Backend** | 15+ REST endpoints with strict Pydantic v2 validation, startup model registry (zero per-request reloads), SlowAPI rate limiting, security headers, protected admin telemetry (`/api/admin/metrics`), ReportLab PDF reports, and CSV formula-injection neutralization (`CWE-1236`). |
| **12-Page Code-Split React 18 Frontend** | Responsive sidebar + mobile drawer (`320px`–`1440px`), Light & Dark modes, Recharts analytics (ROC, Calibration, PCA, Scatter, Heatmaps, Loss Curves), and `160.10 kB` main JS chunk (`51.93 kB` gzip). |
| **Automated QA & ₹0 Deployment Ready** | **25/25 `pytest`** unit/ML/API/security tests + **12/12 Playwright E2E** browser/responsive checks + GitHub Actions CI + multi-stage ₹0 Docker/Render config. |

---

## 3. Visual Tour (Actual Application Screenshots)

| Home Dashboard | Research Classification & 6-Model Compare |
|---|---|
| ![Home](docs/screenshots/01_home_desktop.png) | ![Classification](docs/screenshots/02_classification_result.png) |

| Model Comparison (ROC, CM & Calibration) | Explainable AI (Local + Global XAI) |
|---|---|
| ![Model Comparison](docs/screenshots/03_model_comparison.png) | ![Explainable AI](docs/screenshots/04_explainable_ai.png) |

| Interactive Dataset Explorer (PCA & Scatter) | PyTorch MLP Training Transparency |
|---|---|
| ![Dataset Explorer](docs/screenshots/05_dataset_explorer.png) | ![Model Training](docs/screenshots/06_model_training.png) |

| Batch CSV Workflow | Dark Mode & Mobile Drawer (`390px`) |
|---|---|
| ![Batch CSV](docs/screenshots/07_batch_classification.png) | ![Mobile Drawer](docs/screenshots/10_mobile_390px_drawer.png) |

*(Additional screenshots in [`docs/screenshots/`](docs/screenshots/): [`08_research_history.png`](docs/screenshots/08_research_history.png) and [`09_dark_mode_models.png`](docs/screenshots/09_dark_mode_models.png).)*

---

## 4. How It Works (System Architecture)

In unified production mode, FastAPI serves both the REST/ML API (`/api/*`) and the compiled React SPA (`backend/static/`), eliminating CORS issues and keeping deployment to **one free container**.

```
┌───────────────────────────────────────────────────────────────────────────┐
│                         Browser UI (React 18 + Vite)                      │
│   12 Pages · Deep Navy / Rose / Teal Design System · Light & Dark Mode    │
└──────────────────┬───────────────────────────────────────┬────────────────┘
                   │ Same-Origin REST + CSV Upload         │ Optional Auth
                   ▼                                       ▼
┌──────────────────────────────────────┐   ┌────────────────────────────────┐
│          FastAPI Backend             │   │   Optional Supabase Auth/DB    │
│  - /api/predict & /api/batch-predict │   │   - PostgreSQL + RLS Policies  │
│  - /api/explain & /api/report (PDF)  │   │   - Anonymous Demo Fallback    │
│  - /api/models, /metrics, /dataset   │   │     via Local SQLite Store     │
│  - SlowAPI Rate Limit + Sec Headers  │   └────────────────────────────────┘
└──────────────────┬───────────────────┘
                   │ Loaded once at startup (lifespan)
                   ▼
┌──────────────────────────────────────┐
│    ML, PyTorch & XAI Engine          │
│  - 6 Trained Pipelines (.pkl / .pt)  │
│  - Fold-Strict Imputer + Scaler      │
│  - Exact Local & Global Attributions │
└──────────────────────────────────────┘
```

---

## 5. Dataset & Scientific Methodology

- **Dataset:** [Wisconsin Diagnostic Breast Cancer (WDBC)](DATASET_CARD.md) — UCI ML Repository ID 17 (CC BY 4.0), loaded reproducibly via `sklearn.datasets.load_breast_cancer`.
- **Size & Integrity:** `569` instances × `30` continuous numerical features (`0` missing values, `0` duplicate records).
- **Explicit Class Mapping:** `1 = Malignant` (`212` samples, `37.26%`) | `0 = Benign` (`357` samples, `62.74%`).
- **Features:** 10 digitized Fine Needle Aspirate (FNA) nuclear morphology measurements (`radius`, `texture`, `perimeter`, `area`, `smoothness`, `compactness`, `concavity`, `concave_points`, `symmetry`, `fractal_dimension`), each summarized by **Mean**, **Standard Error (SE)**, and **Worst** (mean of 3 largest values).
- **Modality Boundary:** Accepts **only** the 30 numerical FNA tabular features. It does **not** accept raw mammograms, ultrasounds, or photos.

---

## 6. Verified Model Benchmarks (`n = 114` Held-Out Test Samples)

All 6 models were cross-validated (5-fold Stratified CV) inside the `455`-sample training set, then evaluated **once** on the `114` held-out test samples (`72` Benign, `42` Malignant):

| Model Architecture | Test Acc | Sensitivity | Specificity | Precision | F1 | ROC-AUC | PR-AUC | Brier | 5-Fold CV AUC | Infer `p50` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Extra Trees Classifier** | **98.25%** | **95.24%** | **100.00%** | **100.00%** | **0.9756** | **0.9983** | **0.9974** | 0.0251 | 0.9916 ± 0.0065 | 38.78 ms |
| **PyTorch MLP (Active Default)** | 97.37% | 92.86% | 100.00% | 100.00% | 0.9630 | 0.9934 | 0.9908 | 0.0216 | **0.9963 ± 0.0061** | 5.51 ms |
| **Support Vector Machine (RBF)** | 97.37% | 92.86% | 100.00% | 100.00% | 0.9630 | 0.9947 | 0.9927 | 0.0222 | 0.9950 ± 0.0055 | **2.99 ms** |
| **Logistic Regression** | 96.49% | 92.86% | 98.61% | 97.50% | 0.9512 | 0.9960 | 0.9943 | **0.0213** | 0.9958 ± 0.0052 | 3.63 ms |
| **Random Forest Classifier** | 96.49% | 90.48% | 100.00% | 100.00% | 0.9500 | 0.9942 | 0.9911 | 0.0323 | 0.9889 ± 0.0078 | 29.56 ms |
| **Gradient Boosting Classifier** | 96.49% | 90.48% | 100.00% | 100.00% | 0.9500 | 0.9944 | 0.9914 | 0.0334 | 0.9899 ± 0.0068 | 3.72 ms |

- **Why `PyTorch MLP` is Active Default:** Selected strictly by 5-fold CV on the training split (no test-set snooping), achieving the highest CV ROC-AUC (`0.9963`) and lowest Brier score among top CV models alongside `5.51 ms` pure inference latency.
- **Why `Extra Trees` Tops the Single Held-Out Split (`98.25%`):** On small tabular datasets (`n = 569`), randomized tree splits reduce variance without requiring large sample counts, outperforming neural nets by 1 test sample (`0.88%`) on this split.
- **PyTorch MLP Architecture (`4,289` params):** `Linear(30→64) → BatchNorm1d → ReLU → Dropout(0.30) → Linear(64→32) → BatchNorm1d → ReLU → Dropout(0.20) → Linear(32→1)`, `BCEWithLogitsLoss`, `AdamW(lr=1e-3, weight_decay=1e-4)`, `ReduceLROnPlateau`, early stopping (`best_epoch = 43 / 61`, `val_loss = 0.060826`).

---

## 7. All 12 Application Pages

| # | Route | Page | What Users Can Do |
|---:|---|---|---|
| 1 | `/` | **Home** | View live verified benchmark stats, research disclaimer, and quick links |
| 2 | `/classify` | **Research Classification** | Load Benign/Malignant or WDBC test samples, edit 30 features, pick any of 6 models, compare all 6 side-by-side, export PDF/CSV |
| 3 | `/batch` | **Batch Classification** | Download 5-row CSV template, preview & validate up to 500 rows (`<= 2 MB`), run batch inference, export safe CSV & aggregate PDF |
| 4 | `/models` | **Model Comparison** | Toggle models, inspect metrics + 95% CIs, ROC curves, confusion matrices, calibration plots, and test error analysis |
| 5 | `/explain` | **Explainable AI** | Inspect local signed feature contributions (`+` Malignant / `-` Benign) and global ROC-AUC permutation importance |
| 6 | `/dataset` | **Dataset Explorer** | Inspect class balance, feature quartiles, interactive 2D scatter plot, 2D PCA projection, 10×10 heatmap, and WDBC records |
| 7 | `/training` | **Model Training** | View PyTorch MLP layer diagram, recorded train/validation loss & accuracy curves, and zero-leakage protocol |
| 8 | `/history` | **Research History** | Search, filter, sort, paginate, inspect 30 features, export CSV, download PDF, or delete individual/all records |
| 9 | `/awareness` | **Breast Cancer Awareness** | Educational overview of benign/malignant cytology & FNA context with WHO, IARC, and NCI references |
| 10 | `/architecture` | **Project Architecture** | System architecture breakdown and REST API endpoint contract |
| 11 | `/about` | **About & Limitations** | Project scope, scientific/regulatory limitations, team member credits & faculty guides, and open-source licenses |
| 12 | `/settings` | **Settings & Privacy** | Switch Light/Dark themes, set default model, toggle history storage consent, check API health & Supabase mode |

*(Plus `/auth` for optional email/password authentication; the entire platform works anonymously without registration.)*

---

## 8. REST API Quick Reference

Interactive Swagger documentation is available at `/docs` (and ReDoc at `/redoc`). Full details in [API_DOCUMENTATION.md](API_DOCUMENTATION.md).

- `GET /health` & `GET /api/ready` — Server health & readiness probe verifying all 6 models are loaded.
- `GET /api/models`, `GET /api/model/info`, `GET /api/metrics` — Model registry, hyperparameters, CV/test metrics, curves, and PyTorch history.
- `GET /api/dataset`, `GET /api/samples`, `GET /api/sample-data` — Verified WDBC statistics, PCA points, and public samples.
- `POST /api/predict` & `POST /api/explain` — Single-sample classification and local/global XAI attributions (`60/min` rate limit).
- `GET /api/batch-template` & `POST /api/batch-predict` — CSV template download and in-memory batch validation/classification (`20/min`).
- `POST /api/report` — Generates downloadable ReportLab PDF or formula-safe CSV research reports (`30/min`).
- `GET/DELETE /api/predictions` & `GET /api/predictions/export` — Local SQLite research log CRUD and CSV export.
- `GET /api/admin/metrics` — Protected runtime telemetry (requires `X-Admin-Key` matching `ADMIN_API_KEY`; returns `403` when locked).

---

## 9. Quickstart Guide (Run Locally in 3 Minutes)

### Prerequisites
- **Python 3.10+** (verified on Python 3.13.7)
- **Node.js 18+** and **npm** (verified on Node v22.19.0)

### Option A: Development Mode (Hot Reload)

**1. Start the FastAPI ML Backend:**
```bash
cd backend
pip install -r requirements.txt
python ml/train.py      # Trains & verifies all 6 models and saves artifacts
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- Backend API & Swagger UI: `http://127.0.0.1:8000/docs`

**2. Start the React Frontend (in a second terminal):**
```bash
cd frontend
npm install
npm run dev
```
- Frontend App: `http://localhost:5173/`

### Option B: Unified Single-URL Production Mode (Same as Docker/Render)
```bash
cd frontend
npm install
npm run build
# Copy built dist/ to backend/static/
# Windows PowerShell: Copy-Item -Recurse frontend\dist backend\static
# macOS/Linux:        cp -r frontend/dist backend/static

cd ../backend
uvicorn app.main:app --host 127.0.0.1 --port 8000
```
- Full App + API on one URL: `http://127.0.0.1:8000/`

*(Optional Supabase setup for persistent cloud accounts is documented in [SUPABASE_SETUP.md](SUPABASE_SETUP.md). Without Supabase keys, the app uses local SQLite and a browser demo auth fallback automatically.)*

---

## 10. Automated Testing, Security & Performance

```bash
# 1. Run Backend, ML Pipeline & Security Tests (25 tests)
cd backend
pytest tests/ -v

# 2. Run Model Artifact Verification Script
python ml/evaluate.py

# 3. Run Browser E2E, Dark Mode & Responsive Suite (320px - 1440px)
cd ../frontend
node tests/e2e.mjs
```

- **Tests Verified:** `25/25 pytest` passed + `12/12 Playwright E2E` checks passed (`0` console errors, `0` horizontal overflow across `320px`, `360px`, `390px`, `768px`, `1024px`, `1440px`). See [TEST_REPORT.md](TEST_REPORT.md).
- **Security Controls ([SECURITY_REPORT.md](SECURITY_REPORT.md)):** CSV formula-injection neutralization (`'=` prefix on `=`, `+`, `-`, `@`, `\t`, `\r`), 2 MB / 500-row upload limits, in-memory batch processing, SlowAPI rate limiting, security headers (`nosniff`, `DENY`, `Referrer-Policy`), locked admin telemetry, and no PII collection.
- **Performance ([PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md)):** Pure inference `p50` of `2.99–5.51 ms` (SVM / PyTorch MLP), `32.39 ms` full `/api/predict` HTTP `p50` (including inline 50-step Integrated Gradients), and `13.71 ms` for 5-row batch CSV classification.

---

## 11. Repository Structure

```text
├── .github/workflows/ci.yml      # GitHub Actions CI (pytest + artifact check + Vite build)
├── backend/
│   ├── app/
│   │   ├── api/routes.py         # All REST endpoints
│   │   ├── core/                 # Config & SlowAPI rate limiter
│   │   ├── schemas/prediction.py # Pydantic v2 request/response schemas
│   │   └── services/             # MLService, BatchService, ReportService (PDF/CSV), Metrics, SQLite Store
│   ├── ml/
│   │   ├── preprocessing.py      # WDBC loader, duplicate check, documented units, train-only scaler/imputer
│   │   ├── pytorch_mlp.py        # BreastCancerMLP (PyTorch nn.Module + NumPy parity fallback)
│   │   ├── explain.py            # Saabas tree paths, Linear SHAP, Integrated Gradients, Permutation Imp
│   │   ├── train.py              # Reproducible 6-model training + 5-fold CV + artifact export
│   │   └── evaluate.py           # Standalone verification against held-out test split
│   ├── models/                   # Serialized .pkl, .pt, .npz & evaluation JSON artifacts
│   └── tests/                    # 25 automated pytest tests (conftest isolates test SQLite DB)
├── frontend/
│   ├── src/
│   │   ├── components/           # AppLayout (sidebar/mobile drawer), ThemeProvider, DisclaimerBanner, Radix UI
│   │   ├── config/               # Centralized branding & 30-feature metadata
│   │   ├── integrations/supabase/# Real Supabase client + graceful local demo fallback
│   │   ├── lib/api.js            # Typed API client for all FastAPI endpoints
│   │   └── pages/                # All 12 functional research pages + optional Auth
│   └── tests/e2e.mjs             # Playwright E2E, responsive & screenshot verification script
├── supabase/schema.sql           # Non-PII PostgreSQL schema + Row Level Security (RLS) policies
├── docs/screenshots/             # Actual captured desktop, dark-mode & mobile screenshots
├── Dockerfile                    # Multi-stage CPU-PyTorch Docker build (Node 20 + Python 3.11)
├── render.yaml                   # ₹0 Render Blueprint configuration
└── *.md                          # Complete engineering, security, learning & handover documentation
```

---

## 12. Complete Documentation & Study Index

- **Engineering & Specs:** [ARCHITECTURE.md](ARCHITECTURE.md) · [API_DOCUMENTATION.md](API_DOCUMENTATION.md) · [ML_PIPELINE.md](ML_PIPELINE.md) · [MODEL_CARD.md](MODEL_CARD.md) · [DATASET_CARD.md](DATASET_CARD.md) · [SUPABASE_SETUP.md](SUPABASE_SETUP.md)
- **Verification & Governance:** [MASTER_REQUIREMENTS.md](MASTER_REQUIREMENTS.md) · [PROJECT_STATUS.md](PROJECT_STATUS.md) · [FEATURE_STATUS.md](FEATURE_STATUS.md) · [TEST_REPORT.md](TEST_REPORT.md) · [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md) · [SECURITY_REPORT.md](SECURITY_REPORT.md)
- **Deployment & Budget:** [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) · [COST_REGISTER.md](COST_REGISTER.md) · [CHANGELOG.md](CHANGELOG.md)
- **Career & Interview Prep:** [LEARNING_GUIDE.md](LEARNING_GUIDE.md) (31-topic guide) · [VIVA_GUIDE.md](VIVA_GUIDE.md) · [RESUME_PROJECT.md](RESUME_PROJECT.md) · [CHATGPT_HANDOVER.md](CHATGPT_HANDOVER.md)

---

## 13. Team, Attribution & License

- **Project Lead:** Adieshwar Reddy Mogili
- **Team Members:** M. Santhosh Kumar, M. Ganesh, M. Sai Kumar, M. Harshitha Reddy
- **Academic Faculty Guides:** Prof. Ramya, Prof. Kalyani
- **Source Code License:** MIT License
- **Dataset Attribution:** Wisconsin Diagnostic Breast Cancer (WDBC) — Dr. William H. Wolberg, W. Nick Street, and Olvi L. Mangasarian (1995), UCI Machine Learning Repository (CC BY 4.0)
