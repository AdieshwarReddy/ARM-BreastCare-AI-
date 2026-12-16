# FEATURE_STATUS.md — ARM BreastCare AI

| Feature | Status | Source Files | Verification Evidence | Known Limitations |
|---|---|---|---|---|
| ARM BreastCare AI Branding & Disclaimers | **VERIFIED WORKING** | `frontend/src/config/branding.js`, `DisclaimerBanner.jsx`, `backend/app/core/config.py` | Verified in E2E DOM & PDF reports | None |
| Light / Dark Theme & Design Palette | **VERIFIED WORKING** | `frontend/src/index.css`, `ThemeProvider.jsx` | Tested toggle + `09_dark_mode_models.png` | None |
| Collapsible Sidebar & 12-Page Navigation | **VERIFIED WORKING** | `frontend/src/components/AppLayout.jsx`, `App.jsx` | Tested desktop & 390px mobile drawer (`10_mobile_390px_drawer.png`) | None |
| Home Landing Page with Live Stats | **VERIFIED WORKING** | `frontend/src/pages/Index.jsx` | Verified live API stats & `01_home_desktop.png` | Requires backend API for live counts (graceful fallback shown) |
| WDBC Dataset Verification | **VERIFIED WORKING** | `backend/ml/preprocessing.py`, `DATASET_CARD.md` | `test_wdbc_dataset_verification` passed | Single 1995 UCI cohort (569 samples) |
| Interactive Dataset Explorer | **VERIFIED WORKING** | `frontend/src/pages/DatasetExplorer.jsx`, `GET /api/dataset`, `GET /api/samples` | Tested scatter, 2D PCA, heatmap & `05_dataset_explorer.png` | Read-only public benchmark dataset |
| 6-Model Pipeline + PyTorch MLP | **VERIFIED WORKING** | `backend/ml/train.py`, `pytorch_mlp.py`, `evaluate.py` | Reproduced training & `test_ml_pipeline.py` (6/6 passed) | Trained on 455 train / 114 test split |
| Model Comparison Dashboard | **VERIFIED WORKING** | `frontend/src/pages/ModelInfo.jsx`, `GET /api/models`, `GET /api/metrics` | Tested 6 models, ROC, CM, calibration & `03_model_comparison.png` | Small test sample count (n=114) |
| Research Classification & Cross-Model Compare | **VERIFIED WORKING** | `frontend/src/pages/Predict.jsx`, `POST /api/predict` | Tested malignant classification & 6-model compare (`02_classification_result.png`) | Outputs uncalibrated research model scores |
| Explainable AI (Local + Global) | **VERIFIED WORKING** | `backend/ml/explain.py`, `POST /api/explain`, `ExplainableAI.jsx` | Tested completeness across all 6 models & `04_explainable_ai.png` | Explains model behavior, not biological causation |
| Batch CSV Classification | **VERIFIED WORKING** | `backend/app/services/batch_service.py`, `POST /api/batch-predict`, `BatchClassification.jsx` | Tested template, 5-row batch, >2MB, >500 rows, imputation, CSV injection | Max 2 MB / 500 rows per upload |
| Downloadable PDF & CSV Reports | **VERIFIED WORKING** | `backend/app/services/report_service.py`, `POST /api/report` | Tested PDF header (`%PDF`) & CSV sanitization in pytest | Single & batch report schemas |
| Model Training Transparency Page | **VERIFIED WORKING** | `frontend/src/pages/ModelTraining.jsx` | Tested PyTorch architecture & epoch curves (`06_model_training.png`) | Read-only (no public training endpoints) |
| Research History (Search, Filter, Delete, Export) | **VERIFIED WORKING** | `frontend/src/pages/PredictionHistory.jsx`, `prediction_store.py` | Tested CRUD, export, and E2E rendering (`08_research_history.png`) | Cloud Supabase RLS untested live without user credentials |
| Breast Cancer Awareness (WHO/IARC/NCI) | **VERIFIED WORKING** | `frontend/src/pages/Awareness.jsx` | Verified in E2E navigation | External reference links |
| Project Architecture, About & Settings | **VERIFIED WORKING** | `Architecture.jsx`, `About.jsx`, `SettingsPrivacy.jsx` | Verified in E2E navigation | Local privacy settings stored in `localStorage` |
| Protected Admin Telemetry Endpoint | **VERIFIED WORKING** | `GET /api/admin/metrics`, `metrics_service.py` | Tested 403 locked & 200 with `X-Admin-Key` | Locked unless `ADMIN_API_KEY` env var is set |
| Public Cloud Deployment | **BLOCKED / AWAITING APPROVAL** | `Dockerfile`, `render.yaml`, `.github/workflows/ci.yml` | Local unified build & E2E verified; requires user approval to push & deploy | Must not push/deploy without explicit approval |
