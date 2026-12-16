# VIVA_GUIDE.md — Technical Interview & Viva Defense Guide

## 1. Scientific Integrity & Methodology
**Q1: Why is ARM BreastCare AI positioned as an educational research platform rather than a clinical diagnostic system?**  
It is trained on `569` historical FNA records from a single 1995 cohort (`n = 114` held-out test samples) without external multi-center validation, patient demographics, or regulatory approval (FDA/CE). Output scores are research model outputs, never medical advice.

**Q2: How did you prevent data leakage in `backend/ml/train.py`?**  
First we verified `0` duplicate records in WDBC, then performed a stratified 80/20 split (`455` train / `114` test) **before** any imputation or scaling. Inside the 455 training rows, `SimpleImputer(strategy="median")` and `StandardScaler()` are wrapped inside `sklearn.pipeline.Pipeline` so they fit strictly on each CV training fold. Model selection (`PyTorch MLP`) used 5-fold CV on the training split only, and the 114 test samples were evaluated once.

**Q3: Why did Extra Trees get 98.25% on the test split while PyTorch MLP was selected by 5-fold CV?**  
On the 455-sample training partition, PyTorch MLP achieved the highest 5-fold CV ROC-AUC (`0.9963 ± 0.0061`) and CV Recall (`0.9647`). On the single 114-sample test split, Extra Trees got `98.25%` (`2` FN, `0` FP) vs PyTorch MLP's `97.37%` (`3` FN, `0` FP)—a difference of just 1 test sample (`0.88%`). Randomized tree ensembles often generalize with lower variance on small tabular datasets (`n < 1,000`).

---

## 2. Deep Learning & Explainable AI
**Q4: Describe your PyTorch MLP architecture (`backend/ml/pytorch_mlp.py`).**  
`30 -> Linear(64) -> BatchNorm1d -> ReLU -> Dropout(0.30) -> Linear(64->32) -> BatchNorm1d -> ReLU -> Dropout(0.20) -> Linear(32->1)` (`4,289` parameters), trained with `BCEWithLogitsLoss`, `AdamW(lr=1e-3, weight_decay=1e-4)`, `ReduceLROnPlateau`, and early stopping (`best_epoch=43/61`, `val_loss=0.060826`), plus `.pt` checkpointing and exact NumPy inference parity.

**Q5: How do your local explanations work without installing heavy SHAP/Numba runtime packages?**  
In `backend/ml/explain.py`: Extra Trees and Random Forest use **Exact Tree Path Decomposition (Saabas)**; Gradient Boosting decomposes boosted tree log-odds paths; Logistic Regression uses exact standardized linear attributions; PyTorch MLP uses **vectorized 50-step Integrated Gradients** from the zero-mean centroid; SVM RBF uses symmetric baseline sensitivity. All methods check additivity (`base_value + sum(contributions) ≈ predicted_score`) and compute global ROC-AUC permutation importance.

---

## 3. Software Engineering, Security & Deployment
**Q6: How did you secure CSV batch uploads and exports?**  
`backend/app/services/batch_service.py` enforces `.csv` extension, MIME allowlist, `2 MB` size limit (`413`), `500`-row limit (`400`), Pydantic v2 feature bounds, in-memory processing with zero disk retention, and `sanitize_csv_cell` prefixing `'` on any string starting with `=`, `+`, `-`, `@`, `\t`, or `\r` to prevent spreadsheet formula injection (CWE-1236).

**Q7: What real bug did Playwright E2E testing uncover in your unified deployment?**  
Mounting the API router at both `/api` and `""` caused `GET /models` to return JSON instead of serving the React `/models` route on direct page loads. Restricting the root mount to `GET /health` fixed SPA routing cleanly.
