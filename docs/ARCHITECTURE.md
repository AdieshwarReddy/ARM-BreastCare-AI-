# System Architecture

## Overview
The **Breast Cancer Prediction & Clinical Risk Stratification System** is designed as a decoupled, microservices-ready full-stack machine learning architecture.

```
┌─────────────────────────────────────────────────────────────┐
│                       Web Browser UI                        │
│   (React 18 + Vite + TailwindCSS + Radix UI + Lucide Icons) │
└──────────────┬───────────────────────────────┬──────────────┘
               │ HTTP REST (JSON)              │ Direct Auth /
               │                               │ Historical Sync
               ▼                               ▼
┌──────────────────────────────┐  ┌───────────────────────────┐
│     FastAPI ML Backend       │  │     Supabase Backend      │
│  - /api/predict              │  │  - PostgreSQL Database    │
│  - /api/batch-predict        │  │  - Row Level Security     │
│  - /api/model/info           │  │  - Auth (Email/Pass)      │
│  - /health                   │  │  - Predictions Table      │
└──────────────┬───────────────┘  └───────────────────────────┘
               │
               ▼
┌──────────────────────────────┐
│ ML Pipeline & Model Registry │
│  - Preprocessing Scaler      │
│  - Feature Imputer & Names   │
│  - Best Model: ExtraTrees    │
│    (98.25% Acc, 0.999 AUC)   │
│  - PyTorch MLP Deep Learning │
│    (97.37% Acc, 0.997 AUC)   │
└──────────────────────────────┘
```

---

## 1. Frontend Layer
- **Framework**: React 18 with Vite for ultra-fast HMR and production bundle optimization.
- **Routing**: React Router v6 with public & authenticated page routes.
- **State Management & Async**: `@tanstack/react-query` for API fetching, caching, and state synchronization.
- **UI & UX**:
  - TailwindCSS with custom design system tokens (primary pink, destructive crimson, cards, muted borders).
  - Radix UI accessible primitives (Dialog, Tabs, Accordion, Progress, Toast/Sonner).
  - Recharts for data visualizations (Radar chart, ROC curves, feature importance).
- **Core Pages**:
  - `/`: Modern Landing Page highlighting model benchmarks and system capabilities.
  - `/predict`: Interactive diagnostic risk calculator with 30 FNA biometric parameters, sample auto-fill buttons (Benign vs Malignant), real-time FastAPI inference, risk breakdown, and recommendations.
  - `/history`: Historical patient analysis logs retrieved from Supabase PostgreSQL database.
  - `/model-info`: Transparent model card showing Confusion Matrix, Metrics Comparison (ML vs DL), and top discriminating features.
  - `/dashboard`: High-level clinical screening dashboard and aggregate statistics.
  - `/auth`: Secure authentication (Sign in & Sign up).

---

## 2. API & Serving Layer (FastAPI)
- **Framework**: FastAPI (Python 3.10+) with asynchronous request handling (`uvicorn`).
- **Data Validation**: Strict Pydantic v2 schemas (`FNAFeaturesInput`, `PredictionResponse`, `BatchPredictionInput`, `ModelInfoResponse`).
- **CORS Middleware**: Pre-configured allow-origins for local development (`localhost:5173`, `127.0.0.1:5173`) and cloud deployments.
- **Error Handling**: Standardized HTTP 422 validation and HTTP 500 defensive exception handlers.
- **Serving Latency**: Sub-15ms p99 inference time.

---

## 3. Machine Learning & Modeling Engine
- **Dataset**: Wisconsin Diagnostic Breast Cancer (WDBC / UCI ML Repository) - 569 instances, 30 continuous real-valued features computed from digitized FNA images of breast masses.
- **Preprocessing Pipeline**:
  - Stratified 80/20 train-test split (`random_state=42`).
  - Standard scaling fitted solely on training splits to prevent data leakage.
  - Median imputation for missing value resilience.
- **Models Benchmarked**:
  1. Logistic Regression
  2. Random Forest Classifier
  3. Support Vector Machine (RBF kernel)
  4. Extra Trees Classifier (**Best Classical Model: 98.25% Test Accuracy, 0.999 ROC-AUC**)
  5. Gradient Boosting (XGBoost / GBDT)
  6. Multi-Layer Perceptron (Deep Learning PyTorch architecture, 3 layers with BatchNorm & Dropout: 97.37% Accuracy, 0.997 ROC-AUC)
- **Artifact Serialization**: Joblib bundle containing trained pipeline, scaler, feature list, and evaluation metrics metadata.

---

## 4. Persistence & Security Layer (Supabase)
- **Database**: PostgreSQL with schema `predictions` table tracking user ID, input vector, prediction outcome, confidence scores, and timestamps.
- **Row Level Security (RLS)**: Enforces privacy so clinicians can only view and query their own patient records (`auth.uid() = user_id`).
