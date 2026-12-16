# ARM BreastCare AI — Explainable Breast Cancer Classification Research Platform

> **Tagline:** *Data. Intelligence. Transparency.*

[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=flat&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react)](https://react.dev)
[![PyTorch](https://img.shields.io/badge/PyTorch-2.x-EE4C2C?style=flat&logo=pytorch)](https://pytorch.org)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-1.9-F7931E?style=flat&logo=scikit-learn)](https://scikit-learn.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

**ARM BreastCare AI** is an educational and research AI/ML portfolio platform comparing five classical machine learning models and a PyTorch tabular Multilayer Perceptron (MLP) on the **Wisconsin Diagnostic Breast Cancer (WDBC)** benchmark dataset (digitized Fine Needle Aspirate cellular morphology measurements).

> ⚠️ **Educational & Research Use Only:** This platform is **not** clinically validated, FDA/CE approved, or affiliated with any hospital. Classification outputs are research model scores and must never be used for medical screening, diagnosis, or treatment decisions.

---

## Live Application & Screenshots

- **Live Public URL:** *Pending user approval before public push & ₹0 Render deployment (verified locally on `http://127.0.0.1:8000`).*

| Home Dashboard | Model Comparison (Light) |
|---|---|
| ![Home](docs/screenshots/01_home_desktop.png) | ![Model Comparison](docs/screenshots/03_model_comparison.png) |

| Explainable AI (XAI) | Dataset Explorer (PCA & Scatter) |
|---|---|
| ![Explainable AI](docs/screenshots/04_explainable_ai.png) | ![Dataset Explorer](docs/screenshots/05_dataset_explorer.png) |

| PyTorch Training Transparency | Batch CSV Classification |
|---|---|
| ![Model Training](docs/screenshots/06_model_training.png) | ![Batch Classification](docs/screenshots/07_batch_classification.png) |

---

## Verified Dataset & Methodology

- **Dataset:** Wisconsin Diagnostic Breast Cancer (WDBC), UCI ML Repository ID 17 (CC BY 4.0) via `sklearn.datasets.load_breast_cancer`.
- **Samples & Features:** `569` instances × `30` continuous numerical FNA nuclear morphology features (`10` base descriptors × Mean, Standard Error, and Worst).
- **Target Encoding:** Explicitly remapped to `1 = Malignant (212 samples, 37.26%)` and `0 = Benign (357 samples, 62.74%)`.
- **Integrity Checks:** `0` missing values, `0` duplicate rows.
- **Zero Data Leakage:** Stratified 80/20 split (`455` train / `114` held-out test, `random_state=42`) performed **before** fitting `SimpleImputer(strategy="median")` and `StandardScaler()`. Hyperparameter/model selection uses **5-fold Stratified Cross-Validation** strictly inside the 455 training samples.

---

## Verified Model Benchmark Results (`n = 114` Held-Out Test Set)

| Model | Test Acc | Sensitivity | Specificity | Precision | F1 | ROC-AUC | PR-AUC | Brier | CV5 ROC-AUC |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Extra Trees Classifier** | **98.25%** | **95.24%** | **100.00%** | **100.00%** | **0.9756** | **0.9983** | **0.9974** | 0.0251 | 0.9916 ± 0.0065 |
| **PyTorch MLP (Active Default)** | 97.37% | 92.86% | 100.00% | 100.00% | 0.9630 | 0.9934 | 0.9908 | 0.0216 | **0.9963 ± 0.0061** |
| **Support Vector Machine (RBF)** | 97.37% | 92.86% | 100.00% | 100.00% | 0.9630 | 0.9947 | 0.9927 | 0.0222 | 0.9950 ± 0.0055 |
| **Logistic Regression** | 96.49% | 92.86% | 98.61% | 97.50% | 0.9512 | 0.9960 | 0.9943 | **0.0213** | 0.9958 ± 0.0052 |
| **Random Forest Classifier** | 96.49% | 90.48% | 100.00% | 100.00% | 0.9500 | 0.9942 | 0.9911 | 0.0323 | 0.9889 ± 0.0078 |
| **Gradient Boosting Classifier** | 96.49% | 90.48% | 100.00% | 100.00% | 0.9500 | 0.9944 | 0.9914 | 0.0334 | 0.9899 ± 0.0068 |

*Active default (`PyTorch MLP`) was selected strictly via 5-fold CV on the training split (no test-set snooping), while `Extra Trees` achieved the highest single-split held-out test accuracy (`98.25%`).*

---

## Explainable AI (XAI)

All 6 models compute real-time local attributions (`POST /api/explain`) and global ROC-AUC permutation importance without heavy runtime dependencies:
- **Extra Trees & Random Forest:** Exact Tree Decision-Path Decomposition (Saabas method)
- **Gradient Boosting:** Boosted Tree Path Decomposition (log-odds scaled to probability delta)
- **Logistic Regression:** Exact Linear Attribution in standardized space
- **PyTorch MLP:** Vectorized Integrated Gradients (50 Riemann steps from training centroid)
- **SVM (RBF):** Symmetric Baseline Sensitivity

---

## Technology Stack

- **Frontend:** React 18, Vite 7, Tailwind CSS, Radix UI, Lucide Icons, Recharts (code-split 12-page responsive UI with Light & Dark themes)
- **Backend:** FastAPI, Pydantic v2, Uvicorn, SlowAPI rate limiting, ReportLab PDF generation
- **ML / Deep Learning:** PyTorch (`BreastCancerMLP`), Scikit-Learn, Pandas, NumPy, Joblib
- **Database & Auth:** Local SQLite research log fallback + optional Supabase PostgreSQL with Row Level Security (RLS)

---

## Local Setup & Execution

### 1. Backend & ML Artifacts
```bash
cd backend
pip install -r requirements.txt
python ml/train.py      # Reproduces all 6 models & evaluation artifacts
python ml/evaluate.py   # Verifies metrics on 114 held-out samples
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- Swagger UI: `http://127.0.0.1:8000/docs`
- Health / Ready: `http://127.0.0.1:8000/health` and `http://127.0.0.1:8000/api/ready`

### 2. Frontend Development
```bash
cd frontend
npm install
npm run dev
```
- Dev Server: `http://localhost:5173/`

### 3. Automated Testing
```bash
# Backend + ML + Security suite (25 tests)
cd backend
pytest tests/ -v

# Browser E2E + Responsive + Screenshot suite (requires local server on :8000)
cd frontend
node tests/e2e.mjs
```

---

## Documentation Index

- [MASTER_REQUIREMENTS.md](MASTER_REQUIREMENTS.md) — Requirement verification matrix
- [PROJECT_STATUS.md](PROJECT_STATUS.md) — Milestone progress & baseline-to-final summary
- [FEATURE_STATUS.md](FEATURE_STATUS.md) — Feature-by-feature verification tracker
- [ARCHITECTURE.md](ARCHITECTURE.md) — System & unified deployment architecture
- [ML_PIPELINE.md](ML_PIPELINE.md) — Data splitting, CV, PyTorch MLP, and XAI methodology
- [MODEL_CARD.md](MODEL_CARD.md) — Model intended use, metrics, and limitations
- [DATASET_CARD.md](DATASET_CARD.md) — WDBC verification, feature schema, and units
- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) — Complete REST API specification
- [SUPABASE_SETUP.md](SUPABASE_SETUP.md) — Optional Supabase auth & RLS setup
- [TEST_REPORT.md](TEST_REPORT.md) — Actual backend, ML, and Playwright E2E test outputs
- [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md) — Measured cold load, API, inference, and XAI latency
- [SECURITY_REPORT.md](SECURITY_REPORT.md) — Security audit, CSV injection, rate limiting, and RLS
- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) — ₹0 unified Docker / Render deployment guide
- [COST_REGISTER.md](COST_REGISTER.md) — ₹0 expenditure ledger
- [LEARNING_GUIDE.md](LEARNING_GUIDE.md) — 31-topic AI/ML & full-stack study guide
- [VIVA_GUIDE.md](VIVA_GUIDE.md) — Technical interview & viva defense Q&A
- [RESUME_PROJECT.md](RESUME_PROJECT.md) — Evidence-based resume bullets
- [CHATGPT_HANDOVER.md](CHATGPT_HANDOVER.md) — Self-contained 28-section handover report

---

## License & Attribution

- **Source Code:** MIT License.
- **Dataset:** UCI Wisconsin Diagnostic Breast Cancer (WDBC) under CC BY 4.0 (Wolberg, Street, Mangasarian, 1995).
