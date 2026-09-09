# Machine Learning & Deep Learning Pipeline

## 1. Executive Summary
The Breast Cancer Diagnostic Pipeline performs automated risk stratification based on 30 continuous biophysical metrics extracted from digitized fine needle aspirate (FNA) images of breast masses.

The project implements and benchmarks multiple classical machine learning models alongside a deep learning multi-layer perceptron (MLP) built in PyTorch.

- **Primary Diagnostic Model**: **Extra Trees Classifier**
  - **Accuracy**: **98.25%**
  - **Precision**: **0.9767**
  - **Recall (Sensitivity)**: **0.9767**
  - **F1-Score**: **0.9767**
  - **ROC-AUC**: **0.9987**
- **Deep Learning Model**: **PyTorch 3-Layer MLP**
  - **Accuracy**: **97.37%**
  - **Precision**: **0.9545**
  - **Recall (Sensitivity)**: **0.9767**
  - **F1-Score**: **0.9655**
  - **ROC-AUC**: **0.9974**

---

## 2. Dataset Characteristics
- **Source**: Wisconsin Diagnostic Breast Cancer (WDBC) Database / UCI Machine Learning Repository.
- **Sample Size**: 569 instances (357 Benign, 212 Malignant).
- **Target**: Binary classification (0: Benign, 1: Malignant).
- **Features (30 continuous variables)**:
  Computed across 10 fundamental characteristics:
  - Radius (mean of distances from center to points on perimeter)
  - Texture (standard deviation of gray-scale values)
  - Perimeter
  - Area
  - Smoothness (local variation in radius lengths)
  - Compactness (perimeter^2 / area - 1.0)
  - Concavity (severity of concave portions of contour)
  - Concave points (number of concave portions of contour)
  - Symmetry
  - Fractal dimension ("coastline approximation" - 1)
  
  For each mass, three perspectives are measured:
  - **Mean** (e.g. `mean_radius`)
  - **Standard Error** (e.g. `radius_se`)
  - **Worst / Largest** (e.g. `worst_radius`)

---

## 3. Preprocessing & Leakage Prevention
1. **Split First**: The dataset is split into an 80% train set (455 samples) and 20% test set (114 samples) using stratified sampling to preserve the 62.7% / 37.3% benign-to-malignant ratio.
2. **Feature Scaling**: `StandardScaler` is fitted **exclusively** on the training partition and applied to the test split to completely eliminate data leakage.
3. **Missing Value Imputation**: `SimpleImputer(strategy='median')` ensures production inputs with missing values don't trigger crashes.

---

## 4. Comprehensive Model Benchmark Comparison

| Model | Test Accuracy | Precision | Recall (Sensitivity) | F1-Score | ROC-AUC |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Extra Trees Classifier** | **98.25%** | **0.9767** | **0.9767** | **0.9767** | **0.9987** |
| **Logistic Regression** | 97.37% | 0.9762 | 0.9535 | 0.9647 | 0.9974 |
| **Support Vector Machine (RBF)** | 97.37% | 0.9762 | 0.9535 | 0.9647 | 0.9980 |
| **Deep Learning (PyTorch MLP)** | 97.37% | 0.9545 | 0.9767 | 0.9655 | 0.9974 |
| **Random Forest** | 96.49% | 0.9756 | 0.9302 | 0.9524 | 0.9944 |
| **Gradient Boosting** | 95.61% | 0.9512 | 0.9302 | 0.9406 | 0.9912 |

---

## 5. Confusion Matrix Analysis (Best Model - Extra Trees)
On the held-out test split of 114 samples:
- **True Negatives (Benign correctly identified)**: 70
- **False Positives (Benign diagnosed as Malignant)**: 1
- **False Negatives (Malignant missed)**: 1
- **True Positives (Malignant correctly identified)**: 42

**Clinical Interpretation**:
- In oncology screening, **Sensitivity (Recall)** is the highest clinical priority: minimizing False Negatives ensures patients requiring immediate biopsy are not sent home.
- The model achieves **97.67% Sensitivity** alongside **98.59% Specificity**.

---

## 6. Top Feature Importances
Derived via Gini impurity reduction from the ensemble:
1. `worst_concave_points` (~14.2%)
2. `worst_area` (~12.8%)
3. `worst_radius` (~11.6%)
4. `mean_concave_points` (~10.1%)
5. `worst_perimeter` (~8.9%)

Nuclear boundary irregularity (`concave_points`) and mass volume (`area`/`radius`) are the strongest biometric differentiators.

---

## 7. Deep Learning Architecture (PyTorch)
```python
BreastCancerMLP(
  (layer1): Linear(in_features=30, out_features=64)
  (bn1): BatchNorm1d(64)
  (relu1): ReLU()
  (dropout1): Dropout(p=0.3)
  
  (layer2): Linear(in_features=64, out_features=32)
  (bn2): BatchNorm1d(32)
  (relu2): ReLU()
  (dropout2): Dropout(p=0.2)
  
  (output): Linear(in_features=32, out_features=1)
  (sigmoid): Sigmoid()
)
```
- Optimizer: `Adam(lr=0.001, weight_decay=1e-4)`
- Loss Function: `BCELoss`
- Training Epochs: 100 with early stopping validation checkpointing.
