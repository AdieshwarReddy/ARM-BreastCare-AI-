# PERFORMANCE_REPORT.md — ARM BreastCare AI

**Measurement Date:** 2026-12-16 (Windows 11 Local Host, CPU-only PyTorch 2.14.1+cpu)

---

## 1. Baseline vs. Upgraded Performance Comparison

- **Historical README Claim:** *"sub-15ms p99 inference response time"*
- **Observed Baseline (`cdba41b`, LogisticRegression + SQLite write on `/api/predict`, 30 sequential HTTP calls):**
  - `mean = 12.34 ms`, `p50 = 11.06 ms`, `p95 = 14.73 ms`, **`p99 = 45.78 ms`** (exceeded 15 ms at p99 when full HTTP + SQLite write is included).
- **Upgraded v2.0.0 Optimization Applied:**
  - Vectorized PyTorch Integrated Gradients across all 50 Riemann steps into a single `(50, 30)` batched autograd tensor pass (`backend/ml/explain.py`), reducing `/api/predict` p50 HTTP latency for `pytorch_mlp` from `114.89 ms` down to **`32.39 ms`**.
  - Eliminated duplicate model loading on FastAPI startup (`MLService.load_model(force=False)`).
  - Split React frontend chunks via `React.lazy` + Rollup `manualChunks`, shrinking initial JS from `1,144.77 kB` to `160.10 kB` (`51.95 kB` gzip).

---

## 2. Measured Latency Breakdown (25 Requests/Model, Local Unified Server)

| Model | Pure Model Inference `p50` | Full `/api/predict` HTTP `p50` (incl. XAI) | `/api/predict` `p95` | `/api/predict` `p99` | `/api/explain` (30 feats) | Artifact Size (`.pkl`) |
|---|---:|---:|---:|---:|---:|---:|
| **PyTorch MLP** | **5.51 ms** | 32.39 ms | 40.80 ms | 119.44 ms | 22.45 ms | 42.0 KB |
| **Logistic Regression** | **3.63 ms** | 20.89 ms | 31.16 ms | 31.16 ms | 5.21 ms | 2.4 KB |
| **SVM (RBF)** | **2.99 ms** | 18.95 ms | 30.54 ms | 31.25 ms | 11.09 ms | 27.5 KB |
| **Gradient Boosting** | **3.72 ms** | 22.11 ms | 39.50 ms | 42.19 ms | 6.19 ms | 54.8 KB |
| **Random Forest** | 29.56 ms | 83.58 ms | 103.66 ms | 130.16 ms | 40.96 ms | 128.8 KB |
| **Extra Trees** | 38.78 ms | 111.15 ms | 153.21 ms | 156.59 ms | 37.97 ms | 370.5 KB |

- **Cold Startup Time (importing PyTorch + Scikit-Learn + loading all 6 pipelines):** `11,133.66 ms` (`11.13 s`) measured in-process.
- **Batch CSV Classification (5 rows, PyTorch MLP, live E2E):** `13.71 ms` end-to-end.
- **Public Network / Free-Tier Cold Start Note:** Public Render Free Tier containers spin down after 15 minutes of inactivity; waking a sleeping container typically adds 30–50 seconds on the first request, plus public internet RTT.
