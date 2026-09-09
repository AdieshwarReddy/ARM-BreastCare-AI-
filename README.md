# 🎗️ Breast Cancer AI - Clinical Risk Stratification & Prediction Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=flat&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18+-61DAFB?style=flat&logo=react)](https://react.dev)
[![PyTorch](https://img.shields.io/badge/PyTorch-2.2+-EE4C2C?style=flat&logo=pytorch)](https://pytorch.org)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-1.4+-F7931E?style=flat&logo=scikit-learn)](https://scikit-learn.org)
[![Accuracy](https://img.shields.io/badge/Accuracy-98.25%25-brightgreen)](file:///docs/ML_PIPELINE.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

An end-to-end, production-grade AI decision-support platform for breast cancer diagnosis and risk stratification based on digitized Fine Needle Aspirate (FNA) biometric parameters.

Built with a **FastAPI** high-performance inference engine, **PyTorch** and **Scikit-Learn** machine learning pipelines, a modern **React 18 (Vite + TailwindCSS)** clinical dashboard, and **Supabase (PostgreSQL)** for secure patient audit logging.

---

## 🌟 Key Highlights

- **98.25% Test Accuracy & 97.67% Sensitivity**: Evaluated across 6 machine learning architectures (Extra Trees, Random Forest, SVM, Logistic Regression, Gradient Boosting, and PyTorch Deep Learning MLP).
- **Zero Data Leakage Pipeline**: Scikit-Learn pipelines fit strictly on training splits with stratified cross-validation.
- **FastAPI Microservice**: Sub-15ms p99 response time with strict Pydantic v2 data validation and interactive OpenAPI Swagger UI (`/docs`).
- **Modern Clinical Web Application**: Complete clinical risk calculator (`/predict`), patient prediction audit logs (`/history`), model transparency & benchmark card (`/model-info`), and automated sample autofills.
- **Comprehensive Documentation**: Complete architecture blueprints, mathematical formulations, deployment instructions, and viva defense guide.

---

## 📊 Model Benchmark Comparison

Evaluated on 114 held-out clinical samples from the Wisconsin Diagnostic Breast Cancer (WDBC) benchmark:

| Model Architecture | Accuracy | Precision | Recall (Sensitivity) | F1-Score | ROC-AUC |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Extra Trees Classifier (Active)** | **98.25%** | **0.9767** | **0.9767** | **0.9767** | **0.9987** |
| **Deep Learning (PyTorch MLP)** | 97.37% | 0.9545 | 0.9767 | 0.9655 | 0.9974 |
| **Support Vector Machine (RBF)** | 97.37% | 0.9762 | 0.9535 | 0.9647 | 0.9980 |
| **Logistic Regression** | 97.37% | 0.9762 | 0.9535 | 0.9647 | 0.9974 |
| **Random Forest** | 96.49% | 0.9756 | 0.9302 | 0.9524 | 0.9944 |
| **Gradient Boosting** | 95.61% | 0.9512 | 0.9302 | 0.9406 | 0.9912 |

---

## 🏗️ System Architecture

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

## 🚀 Quickstart Guide

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm

### 1. Launch FastAPI ML Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- API Documentation (Swagger): [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- Health Endpoint: [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

### 2. Launch React Frontend
In a new terminal:
```bash
cd frontend
npm install
npm run dev
```
- Web Application: [http://localhost:5173/](http://localhost:5173/)

---

## 🧪 Testing

Run the automated backend test suite (unit tests for pipeline, preprocessing, model loading, and API endpoints):

```bash
cd backend
pytest tests/ -v
```

All 8 tests pass covering:
- Data loading and stratified splitting
- Leakage prevention (imputation & scaling fitted on train only)
- ExtraTrees & PyTorch MLP convergence and inference
- FastAPI `/health`, `/api/predict`, `/api/batch-predict`, and `/api/model/info` endpoints

---

## 📚 Project Documentation

- **[System Architecture](docs/ARCHITECTURE.md)**: Microservice breakdown, design tokens, and sequence flow.
- **[Machine Learning Pipeline](docs/ML_PIPELINE.md)**: Dataset analysis, feature engineering, confusion matrices, and deep learning details.
- **[Supabase Setup](docs/SUPABASE_SETUP.md)**: SQL table creation and Row Level Security setup.
- **[Deployment Guide](docs/DEPLOYMENT.md)**: Production deployment instructions for Render, Railway, Docker, and Vercel.
- **[Viva & Technical Interview Guide](docs/VIVA_GUIDE.md)**: Key conceptual questions, pathology background, and defense answers.

---

## 📄 License
This project is open-source under the MIT License.
