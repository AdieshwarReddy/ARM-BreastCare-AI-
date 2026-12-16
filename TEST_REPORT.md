# TEST_REPORT.md — ARM BreastCare AI

**Verification Date:** 2026-12-16  
**Environment:** Windows 11, Python 3.13.7, Node v22.19.0, Chrome (Playwright-Core E2E)

---

## 1. Backend, ML & Security Test Suite (`pytest tests/ -v`)

Ran after final backend code edit (`backend/app/main.py`): **25 passed, 0 failed, 0 skipped in 14.61s**.

| Test Suite File | Test Cases | Passed | Scope Covered |
|---|---:|---:|---|
| `backend/tests/test_api.py` | 8 | 8 | Preserved baseline tests: `/health`, `/api/model-info`, `/api/sample-data`, benign/malignant `/api/predict`, invalid bounds/malformed 422 validation, SQLite CRUD |
| `backend/tests/test_ml_pipeline.py` | 6 | 6 | WDBC 569×30 & 0-duplicate verification, non-invented units check, leakage-free preprocessor train-only fit, 6-model loading/consistency, PyTorch `.pt` vs NumPy fallback parity, XAI additivity across all 6 models |
| `backend/tests/test_endpoints_extended.py` | 11 | 11 | `/api/ready`, `/api/models`, `/api/metrics`, `/api/dataset`, `/api/samples`, model selection & invalid model 400, `/api/explain`, `/api/batch-template`, `/api/batch-predict` (valid, bad MIME/ext, >2MB 413, >500 rows 400, missing imputation, `=CMD` formula injection), `/api/report` PDF (`%PDF`) & CSV, locked `/api/admin/metrics` (403/200), history export, security headers |
| **Total** | **25** | **25** | **100% Pass** |

---

## 2. Frontend Production Build (`npm run build`)

- **Command:** `cd frontend && npm run build` (Vite v7.3.6)
- **Result:** Exited `0` in `20.91s`, `2670` modules transformed, zero build errors or chunk-size warnings.
- **Main Bundle Size:** `160.10 kB` (`51.95 kB` gzipped), down from `1,144.77 kB` baseline.

---

## 3. Browser End-to-End, Theme & Responsive Suite (`node tests/e2e.mjs`)

Ran against unified FastAPI + React bundle at `http://127.0.0.1:8000` using local Google Chrome via `playwright-core`: **12/12 checks passed in 43s** with **0 console errors** and **0 uncaught page errors**.

1. **Home (`/`)**: Verified `ARM BreastCare AI` branding, `API Online` status badge, live `569` dataset stat, disclaimer banner, and captured `01_home_desktop.png`.
2. **Research Classification (`/classify`)**: Loaded Malignant sample, executed classification (`Predicted benchmark class: Malignant`), executed 6-model side-by-side comparison, captured `02_classification_result.png`.
3. **Model Comparison (`/models`)**: Verified all 6 models (including `98.25%` Extra Trees and `PyTorch MLP`), ROC/CM/Calibration charts, captured `03_model_comparison.png`.
4. **Explainable AI (`/explain`)**: Clicked `Explain Malignant Sample`, verified local horizontal bar chart + global permutation importance chart rendered (`04_explainable_ai.png`).
5. **Dataset Explorer (`/dataset`)**: Verified `569` integrity stats, scatter plot, 2D PCA plot, correlation heatmap, and test sample browser (`05_dataset_explorer.png`).
6. **Model Training (`/training`)**: Verified `BreastCancerMLP` architecture and 61-epoch loss/accuracy curves (`06_model_training.png`).
7. **Batch CSV (`/batch`)**: Uploaded 5-row WDBC CSV template, verified `5/5` valid predictions (`3` Benign, `2` Malignant) and safe CSV export (`07_batch_classification.png`).
8. **Research History (`/history`)**: Verified logged experiment rendering (`08_research_history.png`).
9. **Awareness, Architecture, About, Settings & Auth**: Verified all 5 routes rendered with zero errors.
10. **Dark Mode Toggle**: Switched to Dark theme and captured `09_dark_mode_models.png`.
11. **Responsive Viewports (`320px`, `360px`, `390px`, `768px`, `1024px`, `1440px`)**: Asserted `document.documentElement.scrollWidth <= window.innerWidth + 1` across `/`, `/classify`, `/models`, `/batch`, `/dataset`, plus mobile drawer capture `10_mobile_390px_drawer.png`.

---

## 4. Known Testing Gaps
- **Cloud Supabase RLS Multi-Account Test:** Not executed against a live cloud Supabase instance because user Supabase project credentials (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) were not supplied; local anonymous demo & local auth shim were verified.
- **Public Live URL Verification:** Pending user approval to push to GitHub and deploy publicly.
