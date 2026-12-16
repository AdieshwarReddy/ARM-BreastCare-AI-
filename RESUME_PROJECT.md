# RESUME_PROJECT.md — Evidence-Based Portfolio Summary

## Project Title
**ARM BreastCare AI — Explainable Breast Cancer Classification Research Platform**  
*(Python, FastAPI, PyTorch, Scikit-Learn, React 18, Tailwind CSS, ReportLab, SQLite/Supabase)*

---

## Verified Resume Bullet Points (Defensible in Interviews)
- **Built and benchmarked a 6-model ML & tabular Deep Learning pipeline** on the 569-sample WDBC dataset (`Extra Trees`, `Random Forest`, `RBF SVM`, `Logistic Regression`, `Gradient Boosting`, and a `PyTorch` 3-layer MLP with BatchNorm, Dropout, AdamW, and early stopping), achieving **98.25% held-out accuracy / 0.9983 ROC-AUC** (Extra Trees) and **0.9963 5-fold CV ROC-AUC** (PyTorch MLP) with strict fold-level preprocessing to eliminate data leakage.
- **Engineered a lightweight model-specific Explainable AI (XAI) module** computing exact Saabas Tree Path Decomposition, Linear Attribution, vectorized PyTorch Integrated Gradients (`~22 ms` for 30 features), and ROC-AUC permutation importance across all 6 models without heavy runtime dependencies.
- **Architected a FastAPI REST backend & 12-page React 18 research workspace** featuring Pydantic v2 validation, in-memory batch CSV classification (`<=2 MB`, formula-injection sanitized exports), ReportLab PDF research report generation, SlowAPI rate limiting, and code-split Recharts dashboards (`160 kB` main bundle).
- **Verified end-to-end reliability** with **25 automated backend/ML/security `pytest` cases** and **12 Playwright browser E2E checks** covering responsive layouts (`320px`–`1440px`), dark/light themes, and unified single-container Docker deployment.

---

## Honest Attribution: Independent Work vs. AI-Assisted Engineering
- **Core Project Ownership & Direction:** Problem framing, WDBC dataset selection, academic team collaboration, UI branding/palette choices, deployment approvals, and oral defense mastery.
- **AI-Assisted Acceleration (Must Master Independently Before Interviews):** Refactoring `train.py` for 5-fold CV + PyTorch MLP, implementing vectorized Integrated Gradients & Saabas tree path decomposition in `explain.py`, adding CSV injection neutralization & ReportLab PDF generation, and building Playwright E2E scripts. Review `LEARNING_GUIDE.md` and `VIVA_GUIDE.md` and re-implement the core exercises independently so you can explain every line from first principles.
