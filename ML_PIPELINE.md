# ML_PIPELINE.md — ARM BreastCare AI

## 1. Dataset & Target Definition
- **Dataset:** Wisconsin Diagnostic Breast Cancer (WDBC), `569` samples × `30` features (`0` missing values, `0` duplicates).
- **Target Encoding:** Explicitly mapped to `1 = Malignant` (212 samples, 37.26%) and `0 = Benign` (357 samples, 62.74%).

## 2. Leakage-Free Preprocessing & Splitting
1. **Split First:** Stratified 80/20 split (`455` training samples / `114` held-out test samples, `random_state=42`) performed prior to any preprocessing.
2. **Fold-Strict Fitting:** `SimpleImputer(strategy="median")` and `StandardScaler()` are encapsulated in `sklearn.pipeline.Pipeline` and fitted exclusively on training folds during 5-fold Stratified Cross-Validation and final training.
3. **No Test Snooping:** Default model selection (`PyTorch MLP`) is determined strictly via 5-fold CV on the `455`-sample training partition (`CV5 ROC-AUC = 0.9963`, `CV5 Recall = 0.9647`). Held-out test evaluation is run once per model.

## 3. PyTorch Deep Learning Architecture (`backend/ml/pytorch_mlp.py`)
- **Topology:** `30 -> Linear(64) -> BatchNorm1d -> ReLU -> Dropout(0.30) -> Linear(32) -> BatchNorm1d -> ReLU -> Dropout(0.20) -> Linear(1)` (`4,289` trainable parameters).
- **Training:** `BCEWithLogitsLoss`, `AdamW(lr=1e-3, weight_decay=1e-4)`, `ReduceLROnPlateau(factor=0.5, patience=6)`, batch size `32`, internal 20% stratified validation split for early stopping (`patience=18`, best checkpoint at epoch `43` of `61` with `val_loss=0.060826`, `2.84s` runtime).
- **Checkpointing & Parity:** Saves PyTorch `.pt` checkpoint plus pure-NumPy inference weights (`.npz`), verified within `1e-5` output parity.

## 4. Reproduced Held-Out Test Benchmarks (`n = 114`: 72 Benign, 42 Malignant)

| Model | Accuracy | Sensitivity | Specificity | Precision | F1 | ROC-AUC | PR-AUC | Brier |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Extra Trees Classifier** | **98.25%** | **95.24%** | **100.00%** | **100.00%** | **0.9756** | **0.9983** | **0.9974** | 0.0251 |
| **PyTorch MLP (Active Default)** | 97.37% | 92.86% | 100.00% | 100.00% | 0.9630 | 0.9934 | 0.9908 | 0.0216 |
| **SVM (RBF)** | 97.37% | 92.86% | 100.00% | 100.00% | 0.9630 | 0.9947 | 0.9927 | 0.0222 |
| **Logistic Regression** | 96.49% | 92.86% | 98.61% | 97.50% | 0.9512 | 0.9960 | 0.9943 | **0.0213** |
| **Random Forest** | 96.49% | 90.48% | 100.00% | 100.00% | 0.9500 | 0.9942 | 0.9911 | 0.0323 |
| **Gradient Boosting** | 96.49% | 90.48% | 100.00% | 100.00% | 0.9500 | 0.9944 | 0.9914 | 0.0334 |

## 5. Why Classical Ensembles Compete Strongly With Deep Learning Here
On small tabular biomedical benchmarks (`n = 569`, `30` continuous features), randomized axis-aligned splits (`Extra Trees`) achieve very low variance without needing thousands of training examples, whereas neural networks require regularization (`BatchNorm`, `Dropout`, `AdamW`, early stopping) to avoid overfitting and still exhibit slight variance on small held-out splits (`114` samples, where 1 sample = `0.88%`).
