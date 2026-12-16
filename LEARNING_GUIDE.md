# LEARNING_GUIDE.md — Full-Stack AI/ML Engineering Curriculum (ARM BreastCare AI)

This guide maps all **31 core engineering topics** directly to the files in this repository, with clear explanations, hands-on independent coding exercises, and interview questions so you can defend every part of the project without relying on AI assistance.

---

### 1. Python — `backend/app/main.py`, `backend/ml/train.py`
- **How used here:** Modular packages (`app/`, `ml/`), context managers (`lifespan`), type hints (`Dict`, `Optional`), pathlib/os paths.
- **Exercise:** Write a CLI script from scratch that loads `model_metadata.json` and prints a formatted markdown table of all 6 models sorted by `roc_auc`.
- **Interview Q:** Explain how `@asynccontextmanager` works in FastAPI's `lifespan` vs deprecated `on_event("startup")`.

### 2. NumPy — `backend/ml/pytorch_mlp.py`, `backend/ml/explain.py`
- **How used here:** Vectorized tensor/array slicing (`alphas[:, None] * x_vec[None, :]`), `np.percentile` for CIs/latency, `_forward_numpy` matrix multiplication.
- **Exercise:** Implement `_forward_numpy` (`X @ W.T + b`, BatchNorm inference, ReLU, Sigmoid) on a random `(5, 30)` array and verify parity against PyTorch.
- **Interview Q:** Why is broadcasting `(50, 1) * (1, 30)` faster than a Python `for` loop over 50 steps?

### 3. Pandas — `backend/ml/preprocessing.py`, `backend/app/services/batch_service.py`
- **How used here:** DataFrame column ordering (`X[FEATURE_NAMES]`), duplicate & missing-value checks, CSV parsing via `pd.read_csv(io.StringIO(text))`.
- **Exercise:** Load WDBC as a DataFrame, group by target class, and compute median and IQR (`q75 - q25`) for all 10 `*_mean` features.
- **Interview Q:** Why must inference DataFrames match the exact `FEATURE_NAMES` column order used during training?

### 4. Scikit-Learn — `backend/ml/train.py`
- **How used here:** `Pipeline`, `SimpleImputer`, `StandardScaler`, `StratifiedKFold`, `PCA`, `ExtraTreesClassifier`, `RandomForestClassifier`, `SVC`, `LogisticRegression`, `GradientBoostingClassifier`, `permutation_importance`.
- **Exercise:** Build a minimal 15-line `Pipeline` classifying WDBC with `StratifiedKFold(n_splits=5)` and print mean ROC-AUC.
- **Interview Q:** What is the difference between `fit_transform` and `transform` in Scikit-Learn estimators?

### 5. Statistics — `backend/ml/train.py`, `backend/ml/preprocessing.py`
- **How used here:** Stratified sampling, quantile/quartile summaries, Pearson correlation matrix, 1,000-sample stratified bootstrap 95% confidence intervals, Brier score.
- **Exercise:** Write a 20-line bootstrap function computing 95% CI for accuracy on 114 binary predictions.
- **Interview Q:** On `n = 114` test samples, why does a single sample flip change accuracy by `0.88%`, and why do we report 95% CIs?

### 6. Data Preprocessing — `backend/ml/preprocessing.py`
- **How used here:** Explicit target remapping (`0=malignant -> 1`, `1=benign -> 0`), median imputation, z-score standardization (`(x - mu) / sigma`).
- **Exercise:** Explain what happens to SVM (RBF) and Logistic Regression if `area_mean` (143–2501) and `smoothness_mean` (0.05–0.16) are NOT scaled.
- **Interview Q:** Why do tree ensembles (`ExtraTrees`, `RandomForest`) barely change under monotonic scaling while `SVM`, `LogReg`, and `MLP` depend heavily on it?

### 7. Cross-Validation — `backend/ml/train.py` (`_evaluate_5fold_cv`)
- **How used here:** 5-fold Stratified Cross-Validation on the `455`-sample training split (`StratifiedKFold`) preserving the 62.7% / 37.3% class ratio per fold.
- **Exercise:** Print per-fold accuracy and ROC-AUC for each of the 5 folds and compute sample standard deviation (`ddof=1`).
- **Interview Q:** Why did we select the default model via 5-fold CV on the training split instead of picking the highest test-set score?

### 8. Data Leakage — `backend/ml/train.py`, `backend/tests/test_ml_pipeline.py`
- **How used here:** Duplicate check (`0` duplicates), split before scaling/imputation, `Pipeline` fitting strictly per training fold (`test_leakage_free_preprocessor`).
- **Exercise:** Deliberately fit `StandardScaler` on all 569 samples before splitting, then compare `X_test.mean()` against our leakage-free pipeline.
- **Interview Q:** Give two subtle forms of data leakage in medical ML (e.g., preprocessing before splitting, duplicate patients across train/test).

### 9. Logistic Regression — `backend/ml/train.py`, `backend/ml/explain.py`
- **How used here:** Linear log-odds classifier (`C=1.0`, `lbfgs`) + exact linear feature attribution (`coef_i * z_i`).
- **Exercise:** Inspect `clf.coef_[0]` and rank the top 5 features pushing log-odds toward `Malignant`.
- **Interview Q:** How does `C` control L2 regularization strength in Scikit-Learn's `LogisticRegression`?

### 10. Support Vector Machine (SVM) — `backend/ml/train.py`, `backend/ml/explain.py`
- **How used here:** `SVC(kernel="rbf", probability=True, C=1.0, gamma="scale")` with symmetric baseline sensitivity explanations.
- **Exercise:** Compare linear vs RBF kernel C/gamma grid inside 5-fold CV on `X_train`.
- **Interview Q:** How does `SVC(probability=True)` produce probabilities (Platt scaling via internal CV)?

### 11. Random Forest — `backend/ml/train.py`
- **How used here:** `RandomForestClassifier(n_estimators=200)` (bootstrap bagging + random feature subset per split).
- **Exercise:** Measure test accuracy vs `n_estimators` (`10, 50, 100, 200`).
- **Interview Q:** What are the two sources of randomness in Random Forest?

### 12. Extra Trees — `backend/ml/train.py`
- **How used here:** `ExtraTreesClassifier(n_estimators=200)` achieving `98.25%` accuracy / `0.9983` ROC-AUC on the 114 test samples.
- **Exercise:** Inspect one tree's thresholds in `et.estimators_[0].tree_` vs Random Forest.
- **Interview Q:** How do Extra Trees differ from Random Forest (no bootstrap by default + random cut-point thresholds), and why does that reduce variance on small tabular data?

### 13. Gradient Boosting — `backend/ml/train.py`
- **How used here:** `GradientBoostingClassifier(n_estimators=150, learning_rate=0.05, max_depth=3)` + boosted tree log-odds path attribution.
- **Exercise:** Plot train vs test loss across boosting stages using `staged_predict_proba`.
- **Interview Q:** Why does Gradient Boosting reduce bias sequentially while Random Forest/Extra Trees reduce variance in parallel?

### 14. Neural Networks — `backend/ml/pytorch_mlp.py`
- **How used here:** `30 -> 64 -> 32 -> 1` MLP with `BatchNorm1d`, `ReLU`, `Dropout(0.30, 0.20)`.
- **Exercise:** Calculate the exact parameter count (`4,289`) by hand: `(30*64+64) + 2*64 + (64*32+32) + 2*32 + (32*1+1)`.
- **Interview Q:** Why is `BatchNorm1d` called with `model.eval()` during inference and why did we guard `idx.numel() < 2` during training?

### 15. PyTorch — `backend/ml/pytorch_mlp.py`
- **How used here:** `nn.Module`, `nn.Sequential`, `torch.randperm` mini-batches, `torch.no_grad()`, `.pt` `state_dict` checkpointing + pure NumPy export.
- **Exercise:** Write a standalone script loading `backend/models/artifacts/pytorch_mlp.pt` and verifying `model.eval()` predictions.
- **Interview Q:** Why did we store `logits` before `BCEWithLogitsLoss` instead of applying `Sigmoid` inside `forward()`?

### 16. Backpropagation — `backend/ml/pytorch_mlp.py`, `backend/ml/explain.py`
- **How used here:** `optimizer.zero_grad()`, `loss.backward()`, `optimizer.step()` during training; `probs.sum().backward()` for Integrated Gradients input attributions.
- **Exercise:** Print `interp.grad` for a single sample and verify `x * grad` signs match feature direction.
- **Interview Q:** What happens if you forget `optimizer.zero_grad()` between batches in PyTorch?

### 17. Loss Functions — `backend/ml/pytorch_mlp.py`
- **How used here:** `nn.BCEWithLogitsLoss()` combining log-sigmoid + binary cross-entropy in one numerically stable operation.
- **Exercise:** Compare `BCEWithLogitsLoss(logit, y)` against manual `-(y*log(sigmoid(z)) + (1-y)*log(1-sigmoid(z)))`.
- **Interview Q:** Why is `BCEWithLogitsLoss` numerically more stable than `Sigmoid` + `BCELoss`?

### 18. Optimizers — `backend/ml/pytorch_mlp.py`
- **How used here:** `AdamW(lr=1e-3, weight_decay=1e-4)` + `ReduceLROnPlateau(factor=0.5, patience=6)`.
- **Exercise:** Inspect the recorded `learning_rate` array in `evaluation_artifacts.json` to see when the scheduler halved the LR.
- **Interview Q:** How does `AdamW` decouple weight decay from adaptive gradient moments compared to `Adam`?

### 19. Evaluation Metrics — `backend/ml/train.py`
- **How used here:** Accuracy, Balanced Accuracy, Precision, Sensitivity (Recall), Specificity, F1, ROC-AUC, PR-AUC, Brier Score, FPR/FNR, Confusion Matrix, Calibration Curve.
- **Exercise:** Given `TP=40, FN=2, FP=0, TN=72` (Extra Trees), compute Sensitivity, Specificity, Precision, and F1 by hand.
- **Interview Q:** Why is Sensitivity (Recall) critical when `1 = Malignant`, and what does Brier Score (`0.0216`) measure?

### 20. Explainable AI — `backend/ml/explain.py`, `frontend/src/pages/ExplainableAI.jsx`
- **How used here:** Saabas tree paths, Linear SHAP, vectorized Integrated Gradients, Symmetric Baseline Sensitivity, Permutation Importance.
- **Exercise:** Verify `base_value + sum(contributions) == predicted_score` for any sample in Python.
- **Interview Q:** Why can't high feature attribution on `concave_points_worst` be claimed as biological causation?

### 21. FastAPI — `backend/app/main.py`, `backend/app/api/routes.py`
- **How used here:** `APIRouter`, `lifespan`, Pydantic v2 `BaseModel`, `UploadFile`, `Response` streaming PDF/CSV, `slowapi` rate limiting, middleware.
- **Exercise:** Add a `GET /api/version` endpoint returning `{"version": "2.0.0"}` and write a `TestClient` test for it.
- **Interview Q:** What is the difference between `def` and `async def` route handlers in FastAPI when running CPU-bound ML inference?

### 22. REST APIs — `API_DOCUMENTATION.md`
- **How used here:** Resource-oriented HTTP verbs (`GET`, `POST`, `DELETE`), status codes (`200`, `400`, `403`, `404`, `413`, `422`, `429`, `503`), OpenAPI docs at `/docs`.
- **Exercise:** Test `POST /api/predict` with `curl` or Python `httpx` and inspect `X-Process-Time-Ms` response header.
- **Interview Q:** Why did mounting `api_router` at `""` break SPA route `/models` on browser refresh?

### 23. React — `frontend/src/App.jsx`, `frontend/src/pages/*.jsx`
- **How used here:** Functional components, hooks (`useState`, `useEffect`), `React.lazy` + `Suspense`, React Router v6, `@tanstack/react-query`, Recharts.
- **Exercise:** Trace how `Predict.jsx` passes state to `ExplainableAI.jsx` via `useNavigate(..., { state })` and `useLocation()`.
- **Interview Q:** Why did we add `isAnimationActive={false}` on Recharts components and `manualChunks` in `vite.config.js`?

### 24. TypeScript / JavaScript Validation — `frontend/src/pages/Auth.jsx`, `frontend/supabase/functions/medical-chat/index.ts`
- **How used here:** Frontend uses React JSX (`jsconfig`/ESM) with runtime `zod` schema validation (`authSchema`), while backend enforces strict TypeScript-equivalent runtime typing via Pydantic v2.
- **Exercise:** Convert `frontend/src/config/branding.js` to TypeScript (`branding.ts`) with an explicit `BrandingConfig` interface.
- **Interview Q:** How do compile-time TypeScript checks differ from runtime validation (`zod` / `Pydantic`) at API boundaries?

### 25. PostgreSQL — `supabase/schema.sql`, `backend/app/services/prediction_store.py`
- **How used here:** Normalized `profiles` and `predictions` tables, `UUID` primary keys, `JSONB` feature vectors, `CHECK` constraints, composite index `(user_id, created_at DESC)`, SQLite local fallback.
- **Exercise:** Write a parameterized SQL query counting benign vs malignant predictions per model name.
- **Interview Q:** Why store `input_features` in `JSONB` vs 30 separate SQL columns?

### 26. Supabase — `frontend/src/integrations/supabase/client.js`, `SUPABASE_SETUP.md`
- **How used here:** Conditional `createClient` when `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` are configured; clean local demo fallback when unconfigured.
- **Exercise:** Trace `supabase.auth.onAuthStateChange` in `AppLayout.jsx` when signing in and out.
- **Interview Q:** Why must `SUPABASE_SERVICE_ROLE_KEY` NEVER be placed in `VITE_*` frontend variables?

### 27. Authentication — `frontend/src/pages/Auth.jsx`, `frontend/src/integrations/supabase/client.js`
- **How used here:** Optional email/password auth, `zod` validation, session persistence, clean sign-out, anonymous research access without login gate.
- **Exercise:** Inspect how `signInWithPassword` in the local shim verifies password mismatches (`Invalid login credentials`).
- **Interview Q:** What is the difference between an authentication JWT (`access_token`) and an authorization policy (`RLS` / `X-Admin-Key`)?

### 28. Row Level Security (RLS) — `supabase/schema.sql`
- **How used here:** `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` with `USING (auth.uid() = user_id)` and `WITH CHECK (auth.uid() = user_id)`.
- **Exercise:** Explain what happens if an authenticated User B sends a direct REST query to Supabase asking for User A's `prediction.id`.
- **Interview Q:** Why is `WITH CHECK` needed on `INSERT`/`UPDATE` policies in addition to `USING`?

### 29. Deployment — `Dockerfile`, `render.yaml`, `DEPLOYMENT_GUIDE.md`
- **How used here:** Multi-stage Docker build (Node 20 builds React -> Python 3.11 slim serves FastAPI + `/app/static`), CPU-only PyTorch wheel, non-root `appuser`, Render Blueprint `render.yaml`.
- **Exercise:** Explain every line of the root `Dockerfile` and why `--index-url https://download.pytorch.org/whl/cpu` is essential on free tiers.
- **Interview Q:** What are the trade-offs of bundling React into FastAPI vs deploying Vercel + Render separately?

### 30. Testing — `backend/tests/*.py`, `frontend/tests/e2e.mjs`, `TEST_REPORT.md`
- **How used here:** 25 `pytest` unit/integration/ML/security tests + 12 Playwright browser E2E, responsive (`320px`–`1440px`), and dark-mode tests.
- **Exercise:** Write a new pytest case testing `POST /api/explain` with `model_key="pytorch_mlp"` and asserting `len(contributions) == 30`.
- **Interview Q:** Why do we test both pure ML invariants (`test_leakage_free_preprocessor`) and browser E2E flows (`e2e.mjs`)?

### 31. CI/CD — `.github/workflows/ci.yml`
- **How used here:** Two parallel GitHub Actions jobs (`backend-and-ml` running `evaluate.py`, `pytest`, and `.env` secret check; `frontend-build` running `npm ci && npm run build`).
- **Exercise:** Trace what triggers `.github/workflows/ci.yml` and why it does NOT auto-deploy without approval.
- **Interview Q:** How do you keep CI fast and within GitHub Actions free-tier minutes when using PyTorch?
