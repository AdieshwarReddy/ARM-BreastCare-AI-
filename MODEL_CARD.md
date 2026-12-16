# MODEL_CARD.md — ARM BreastCare AI Model Suite (v2.0.0)

## 1. Model Details
- **Platform:** ARM BreastCare AI v2.0.0
- **Task:** Binary tabular classification (`0 = Benign`, `1 = Malignant` positive class)
- **Dataset:** Wisconsin Diagnostic Breast Cancer (WDBC), 569 samples, 30 continuous FNA morphology features
- **Preprocessing:** `SimpleImputer(strategy="median")` + `StandardScaler()` fitted strictly on training folds
- **Trained Models:**
  1. **PyTorch MLP (`pytorch_mlp`) — Active Default (Selected via 5-Fold CV on Training Set):**
     `Linear(30->64) -> BatchNorm1d -> ReLU -> Dropout(0.30) -> Linear(64->32) -> BatchNorm1d -> ReLU -> Dropout(0.20) -> Linear(32->1)`, `4,289` parameters, `BCEWithLogitsLoss`, `AdamW(lr=1e-3, weight_decay=1e-4)`, `ReduceLROnPlateau`, early stopping (`best_epoch=43/61`, `val_loss=0.060826`).
  2. **Extra Trees Classifier (`extra_trees`):** `n_estimators=200`, `min_samples_split=2`, `random_state=42`.
  3. **Support Vector Machine (`svm_rbf`):** `kernel="rbf"`, `C=1.0`, `gamma="scale"`, `probability=True`.
  4. **Logistic Regression (`logistic_regression`):** `C=1.0`, `solver="lbfgs"`, `max_iter=1000`.
  5. **Random Forest Classifier (`random_forest`):** `n_estimators=200`, `random_state=42`.
  6. **Gradient Boosting Classifier (`gradient_boosting`):** `n_estimators=150`, `learning_rate=0.05`, `max_depth=3`.

## 2. Intended Use & Out-of-Scope Uses
- **Intended Use:** Educational AI/ML research demonstration, model benchmarking, and explainability exploration on public WDBC tabular morphology vectors.
- **Out-of-Scope / Prohibited Use:** Medical diagnosis, clinical screening, patient triage, treatment planning, or analyzing raw mammograms, ultrasounds, histopathology slides, or personal medical documents.

## 3. Held-Out Benchmark Evaluation (`n = 114`: 72 Benign, 42 Malignant)

| Model | Accuracy (95% CI) | Sensitivity | Specificity | F1 | ROC-AUC (95% CI) | Brier | Test Errors (FP / FN) |
|---|---|---|---|---|---|---|---|
| Extra Trees | 98.25% [95.6%, 100%] | 95.24% | 100.00% | 0.9756 | 0.9983 [0.994, 1.0] | 0.0251 | 0 FP / 2 FN |
| PyTorch MLP | 97.37% [94.7%, 100%] | 92.86% | 100.00% | 0.9630 | 0.9934 [0.981, 1.0] | 0.0216 | 0 FP / 3 FN |
| SVM (RBF) | 97.37% [94.7%, 100%] | 92.86% | 100.00% | 0.9630 | 0.9947 [0.983, 1.0] | 0.0222 | 0 FP / 3 FN |
| Logistic Regression | 96.49% [93.0%, 99.1%] | 92.86% | 98.61% | 0.9512 | 0.9960 [0.988, 1.0] | 0.0213 | 1 FP / 3 FN |
| Random Forest | 96.49% [93.0%, 99.1%] | 90.48% | 100.00% | 0.9500 | 0.9942 [0.984, 1.0] | 0.0323 | 0 FP / 4 FN |
| Gradient Boosting | 96.49% [93.0%, 99.1%] | 90.48% | 100.00% | 0.9500 | 0.9944 [0.984, 1.0] | 0.0334 | 0 FP / 4 FN |

## 4. Ethical & Scientific Limitations
- Small cohort (`n = 569`) from a single 1995 clinical site without demographic diversity metadata.
- Uncalibrated model scores should not be interpreted as clinical malignancy risk probabilities.
- High benchmark accuracy does not imply clinical safety or generalization to modern pathology workflows.
