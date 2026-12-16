# DATASET_CARD.md — Wisconsin Diagnostic Breast Cancer (WDBC) Dataset

## 1. Overview
- **Dataset Name:** Breast Cancer Wisconsin (Diagnostic) Data Set (WDBC)
- **Creators / Donors:** Dr. William H. Wolberg, W. Nick Street, Olvi L. Mangasarian (University of Wisconsin, November 1995)
- **Primary Source:** UCI Machine Learning Repository (Dataset ID 17), loaded reproducibly via `scikit-learn` (`sklearn.datasets.load_breast_cancer`)
- **Dataset License:** Creative Commons Attribution 4.0 International (CC BY 4.0) via UCI ML Repository; `scikit-learn` loader under BSD-3-Clause
- **Task:** Binary tabular classification (`0 = Benign`, `1 = Malignant`)

## 2. Verified Dataset Statistics
Verified directly against `sklearn.datasets.load_breast_cancer(as_frame=True)`:
- **Total Samples:** `569`
- **Total Input Features:** `30` continuous numerical attributes
- **Class Distribution:**
  - **Benign (Negative Class = `0`):** `357` samples (`62.74%`) *(note: encoded as `1` in raw `sklearn.datasets.load_breast_cancer`, explicitly remapped to `0` in our pipeline)*
  - **Malignant (Positive Class = `1`):** `212` samples (`37.26%`) *(note: encoded as `0` in raw `sklearn.datasets.load_breast_cancer`, explicitly remapped to `1` in our pipeline)*
- **Missing Values:** `0` across all 569 rows × 31 columns
- **Duplicate Feature Vectors:** `0`
- **Duplicate Full Rows:** `0`

## 3. Feature Schema & Documented Units
Features are computed from digitized images of Fine Needle Aspirates (FNA) of breast masses, describing characteristics of cell nuclei present in each image. For each of 10 base nuclear morphology descriptors, three aggregations are computed across the nuclei in the image:
1. **Mean** (`*_mean`, features 1–10)
2. **Standard Error** (`*_se`, features 11–20)
3. **Worst / Largest** (`*_worst`, mean of the three largest values, features 21–30)

> **Unit Integrity Note:** The original UCI WDBC documentation reports these values in digitized image / pixel-derived geometric coordinates, gray-scale standard deviations, and dimensionless shape ratios (`perimeter² / area - 1.0`, fractal dimension coastline approximation). It does **not** document physical millimeter (`mm`) or clinical lab reference ranges. Previous hardcoded `mm`/`mm²` units in the legacy codebase have been corrected to accurate digitized-image / dimensionless descriptions.

| Base Characteristic | Mean Feature | SE Feature | Worst Feature | Documented Definition |
|---|---|---|---|---|
| Radius | `radius_mean` | `radius_se` | `radius_worst` | Mean of distances from center to points on perimeter |
| Texture | `texture_mean` | `texture_se` | `texture_worst` | Standard deviation of gray-scale values |
| Perimeter | `perimeter_mean` | `perimeter_se` | `perimeter_worst` | Nuclear perimeter in digitized FNA image |
| Area | `area_mean` | `area_se` | `area_worst` | Nuclear area in digitized FNA image |
| Smoothness | `smoothness_mean` | `smoothness_se` | `smoothness_worst` | Local variation in radius lengths |
| Compactness | `compactness_mean` | `compactness_se` | `compactness_worst` | `(perimeter² / area) - 1.0` |
| Concavity | `concavity_mean` | `concavity_se` | `concavity_worst` | Severity of concave portions of the contour |
| Concave Points | `concave_points_mean` | `concave_points_se` | `concave_points_worst` | Number of concave portions of the contour |
| Symmetry | `symmetry_mean` | `symmetry_se` | `symmetry_worst` | Nuclear boundary symmetry |
| Fractal Dimension | `fractal_dimension_mean` | `fractal_dimension_se` | `fractal_dimension_worst` | `"Coastline approximation" - 1` |

## 4. Scientific & Research Limitations
1. **Small Cohort Size (`n = 569`):** A 20% held-out test split contains only `114` samples (`71` Benign, `43` Malignant in stratified split), so single-sample misclassifications shift accuracy by ~0.88 percentage points.
2. **Single-Institution Historical Dataset (1995):** Collected at University of Wisconsin Hospitals using a specific 1990s FNA digitization pipeline; does not represent modern multi-center, multi-scanner imaging or diverse global clinical cohorts.
3. **No Patient Demographics or Clinical History:** Contains no age, genetics (`BRCA1/2`), receptor status, histopathology subtype, or longitudinal outcomes.
4. **Educational / Research Benchmark Only:** Must never be used for medical diagnosis, clinical screening, or treatment decisions.

## 5. References
- W. N. Street, W. H. Wolberg, and O. L. Mangasarian (1993). *Nuclear feature extraction for breast tumor diagnosis.* IS&T/SPIE International Symposium on Electronic Imaging, Vol. 1905, pp. 861–870.
- O. L. Mangasarian, W. N. Street, and W. H. Wolberg (1995). *Breast cancer diagnosis and prognosis via linear programming.* Operations Research, 43(4), 570–577.
- UCI Machine Learning Repository: [Breast Cancer Wisconsin (Diagnostic)](https://archive.ics.uci.edu/dataset/17/breast+cancer+wisconsin+diagnostic).
