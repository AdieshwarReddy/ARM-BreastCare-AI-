# API_DOCUMENTATION.md — ARM BreastCare AI REST API (v2.0.0)

Interactive Swagger UI is available at `/docs` and ReDoc at `/redoc`.

## System & Health
- **`GET /health`** & **`GET /api/health`** — Returns `{ status, service, subtitle, version, model_loaded, loaded_models_count, active_model_key, timestamp }`.
- **`GET /api/ready`** — Readiness probe; returns `200` when all 6 models are initialized, `503` otherwise.
- **`GET /api/admin/metrics`** — Protected runtime telemetry (request count, error rate, avg/p95/p99 latency, memory RSS). Requires `X-Admin-Key` header matching `ADMIN_API_KEY`; returns `403` otherwise.

## Model Registry & Evaluation
- **`GET /api/models`** — Lists all 6 models with hyperparameters, 5-fold CV stats, held-out test metrics, latency, artifact size, and `is_active_default`.
- **`GET /api/model/info`** (alias `/api/model-info`) — Active model metadata, feature bounds/units, and dataset integrity summary.
- **`GET /api/metrics`** — Full ROC/PR/calibration curves, confusion matrices, error analysis, and PyTorch epoch training history.

## Dataset & Samples
- **`GET /api/dataset`** — Verified WDBC statistics, quartile breakdowns, 10×10 mean correlation matrix, and 2D PCA coordinates for all 569 samples.
- **`GET /api/samples?split=all&label=all&limit=50&offset=0`** — Paginated public WDBC research samples.
- **`GET /api/sample-data`** — Preset `benign` and `malignant` held-out test vectors.

## Classification, Explainability & Reports
- **`POST /api/predict?model_key=<key>&save_history=true`** (Rate limit: `60/min`)
  - Input: `PredictionInput` (30 validated WDBC float fields, optional `model_key`, optional `sample_reference`).
  - Output: `PredictionResponse` (`predicted_benchmark_class`, `model_score`, `score_type`, `top_contributing_features`, `explanation_method`, `inference_latency_ms`, `benchmark_metrics`, `medical_disclaimer`).
- **`POST /api/explain`** (Rate limit: `60/min`)
  - Input: `ExplainRequest` (30 features, `model_key`, `top_k` 1–30).
  - Output: Local signed feature attributions (`base_value`, `predicted_score`, `attribution_sum`, `contributions`, `limitations`, `causality_disclaimer`) + global permutation importance.
- **`GET /api/batch-template`** — Downloads a 5-row public WDBC CSV template.
- **`POST /api/batch-predict`** (Rate limit: `20/min`)
  - Multipart form: `file` (`.csv`, `<= 2 MB`, `<= 500` rows) + optional `model_key`.
  - Processes strictly in-memory; returns row-level validation/predictions and formula-injection-safe `export_csv`.
- **`POST /api/report`** (Rate limit: `30/min`)
  - Body: `{ report_type: "single" | "batch", format: "pdf" | "csv", prediction_result?, batch_result? }`.
  - Returns ReportLab educational PDF or formula-safe CSV attachment.

## Research History (Local SQLite)
- **`GET /api/predictions?limit=50&offset=0&prediction=&model=&search=&sort=newest`**
- **`GET /api/predictions/export`** — Formula-safe CSV export.
- **`GET /api/predictions/{id}`**, **`DELETE /api/predictions/{id}`**, **`DELETE /api/predictions`**
