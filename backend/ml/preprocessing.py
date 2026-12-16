"""
ARM BreastCare AI — Feature Engineering, Dataset Verification, and Preprocessing.
Wisconsin Diagnostic Breast Cancer (WDBC) Dataset.
"""

from typing import List, Dict, Any, Tuple
import numpy as np
import pandas as pd
from sklearn.datasets import load_breast_cancer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

FEATURE_NAMES: List[str] = [
    "radius_mean",
    "texture_mean",
    "perimeter_mean",
    "area_mean",
    "smoothness_mean",
    "compactness_mean",
    "concavity_mean",
    "concave_points_mean",
    "symmetry_mean",
    "fractal_dimension_mean",
    "radius_se",
    "texture_se",
    "perimeter_se",
    "area_se",
    "smoothness_se",
    "compactness_se",
    "concavity_se",
    "concave_points_se",
    "symmetry_se",
    "fractal_dimension_se",
    "radius_worst",
    "texture_worst",
    "perimeter_worst",
    "area_worst",
    "smoothness_worst",
    "compactness_worst",
    "concavity_worst",
    "concave_points_worst",
    "symmetry_worst",
    "fractal_dimension_worst",
]

SKLEARN_TO_STANDARD_MAP: Dict[str, str] = {
    "mean radius": "radius_mean",
    "mean texture": "texture_mean",
    "mean perimeter": "perimeter_mean",
    "mean area": "area_mean",
    "mean smoothness": "smoothness_mean",
    "mean compactness": "compactness_mean",
    "mean concavity": "concavity_mean",
    "mean concave points": "concave_points_mean",
    "mean symmetry": "symmetry_mean",
    "mean fractal dimension": "fractal_dimension_mean",
    "radius error": "radius_se",
    "texture error": "texture_se",
    "perimeter error": "perimeter_se",
    "area error": "area_se",
    "smoothness error": "smoothness_se",
    "compactness error": "compactness_se",
    "concavity error": "concavity_se",
    "concave points error": "concave_points_se",
    "symmetry error": "symmetry_se",
    "fractal dimension error": "fractal_dimension_se",
    "worst radius": "radius_worst",
    "worst texture": "texture_worst",
    "worst perimeter": "perimeter_worst",
    "worst area": "area_worst",
    "worst smoothness": "smoothness_worst",
    "worst compactness": "compactness_worst",
    "worst concavity": "concavity_worst",
    "worst concave points": "concave_points_worst",
    "worst symmetry": "symmetry_worst",
    "worst fractal dimension": "fractal_dimension_worst",
}

# WDBC uses digitized FNA image geometry, grayscale intensity SD, and dimensionless shape ratios.
# Physical millimeter units are NOT documented in the UCI WDBC specification.
FEATURE_METADATA: Dict[str, Dict[str, Any]] = {
    "radius_mean": {"label": "Mean Radius", "group": "mean", "min": 1.0, "max": 50.0, "default": 14.13, "unit": "image units (FNA)", "desc": "Mean of distances from center to points on nuclear perimeter"},
    "texture_mean": {"label": "Mean Texture", "group": "mean", "min": 1.0, "max": 60.0, "default": 19.29, "unit": "gray-scale SD", "desc": "Mean standard deviation of gray-scale values"},
    "perimeter_mean": {"label": "Mean Perimeter", "group": "mean", "min": 10.0, "max": 300.0, "default": 91.97, "unit": "image units (FNA)", "desc": "Mean perimeter of cell nuclei"},
    "area_mean": {"label": "Mean Area", "group": "mean", "min": 50.0, "max": 3500.0, "default": 654.9, "unit": "image units² (FNA)", "desc": "Mean area of cell nuclei"},
    "smoothness_mean": {"label": "Mean Smoothness", "group": "mean", "min": 0.01, "max": 0.4, "default": 0.096, "unit": "dimensionless", "desc": "Mean local variation in radius lengths"},
    "compactness_mean": {"label": "Mean Compactness", "group": "mean", "min": 0.001, "max": 0.6, "default": 0.104, "unit": "dimensionless ratio", "desc": "Mean (perimeter² / area) - 1.0"},
    "concavity_mean": {"label": "Mean Concavity", "group": "mean", "min": 0.0, "max": 0.8, "default": 0.089, "unit": "dimensionless", "desc": "Mean severity of concave portions of the contour"},
    "concave_points_mean": {"label": "Mean Concave Points", "group": "mean", "min": 0.0, "max": 0.4, "default": 0.049, "unit": "count-normalized", "desc": "Mean number of concave portions of the contour"},
    "symmetry_mean": {"label": "Mean Symmetry", "group": "mean", "min": 0.05, "max": 0.6, "default": 0.181, "unit": "dimensionless", "desc": "Mean symmetry of cell nuclei"},
    "fractal_dimension_mean": {"label": "Mean Fractal Dim", "group": "mean", "min": 0.01, "max": 0.2, "default": 0.063, "unit": "dimensionless", "desc": "Mean coastline approximation - 1"},

    "radius_se": {"label": "Radius SE", "group": "se", "min": 0.01, "max": 10.0, "default": 0.405, "unit": "image units (SE)", "desc": "Standard error of nuclear radius"},
    "texture_se": {"label": "Texture SE", "group": "se", "min": 0.01, "max": 10.0, "default": 1.217, "unit": "gray-scale SD (SE)", "desc": "Standard error of gray-scale texture"},
    "perimeter_se": {"label": "Perimeter SE", "group": "se", "min": 0.1, "max": 40.0, "default": 2.866, "unit": "image units (SE)", "desc": "Standard error of nuclear perimeter"},
    "area_se": {"label": "Area SE", "group": "se", "min": 1.0, "max": 800.0, "default": 40.34, "unit": "image units² (SE)", "desc": "Standard error of nuclear area"},
    "smoothness_se": {"label": "Smoothness SE", "group": "se", "min": 0.0001, "max": 0.1, "default": 0.007, "unit": "dimensionless (SE)", "desc": "Standard error of local radius variation"},
    "compactness_se": {"label": "Compactness SE", "group": "se", "min": 0.0001, "max": 0.3, "default": 0.025, "unit": "dimensionless (SE)", "desc": "Standard error of nuclear compactness"},
    "concavity_se": {"label": "Concavity SE", "group": "se", "min": 0.0, "max": 0.5, "default": 0.032, "unit": "dimensionless (SE)", "desc": "Standard error of contour concavity"},
    "concave_points_se": {"label": "Concave Points SE", "group": "se", "min": 0.0, "max": 0.2, "default": 0.012, "unit": "dimensionless (SE)", "desc": "Standard error of concave contour portions"},
    "symmetry_se": {"label": "Symmetry SE", "group": "se", "min": 0.001, "max": 0.2, "default": 0.020, "unit": "dimensionless (SE)", "desc": "Standard error of nuclear symmetry"},
    "fractal_dimension_se": {"label": "Fractal Dim SE", "group": "se", "min": 0.0001, "max": 0.1, "default": 0.004, "unit": "dimensionless (SE)", "desc": "Standard error of fractal dimension"},

    "radius_worst": {"label": "Worst Radius", "group": "worst", "min": 1.0, "max": 60.0, "default": 16.27, "unit": "image units (FNA)", "desc": "Mean of the three largest nuclear radius measurements"},
    "texture_worst": {"label": "Worst Texture", "group": "worst", "min": 5.0, "max": 70.0, "default": 25.68, "unit": "gray-scale SD", "desc": "Mean of the three largest gray-scale texture values"},
    "perimeter_worst": {"label": "Worst Perimeter", "group": "worst", "min": 15.0, "max": 400.0, "default": 107.26, "unit": "image units (FNA)", "desc": "Mean of the three largest perimeter measurements"},
    "area_worst": {"label": "Worst Area", "group": "worst", "min": 50.0, "max": 5000.0, "default": 880.58, "unit": "image units² (FNA)", "desc": "Mean of the three largest nuclear area measurements"},
    "smoothness_worst": {"label": "Worst Smoothness", "group": "worst", "min": 0.01, "max": 0.5, "default": 0.132, "unit": "dimensionless", "desc": "Mean of the three largest smoothness measurements"},
    "compactness_worst": {"label": "Worst Compactness", "group": "worst", "min": 0.01, "max": 1.5, "default": 0.254, "unit": "dimensionless ratio", "desc": "Mean of the three largest compactness measurements"},
    "concavity_worst": {"label": "Worst Concavity", "group": "worst", "min": 0.0, "max": 1.5, "default": 0.272, "unit": "dimensionless", "desc": "Mean of the three largest concavity measurements"},
    "concave_points_worst": {"label": "Worst Concave Points", "group": "worst", "min": 0.0, "max": 0.6, "default": 0.115, "unit": "count-normalized", "desc": "Mean of the three largest concave-point measurements"},
    "symmetry_worst": {"label": "Worst Symmetry", "group": "worst", "min": 0.05, "max": 0.8, "default": 0.290, "unit": "dimensionless", "desc": "Mean of the three largest symmetry measurements"},
    "fractal_dimension_worst": {"label": "Worst Fractal Dim", "group": "worst", "min": 0.01, "max": 0.4, "default": 0.084, "unit": "dimensionless", "desc": "Mean of the three largest fractal dimension measurements"},
}


def load_verified_wdbc_dataset() -> Tuple[pd.DataFrame, pd.Series, Dict[str, Any]]:
    """
    Loads the Wisconsin Diagnostic Breast Cancer dataset via scikit-learn,
    remaps target labels so 1 = Malignant (positive class) and 0 = Benign (negative class),
    and returns verified dataset integrity metadata.
    """
    raw = load_breast_cancer(as_frame=True)
    X = raw.data.rename(columns=SKLEARN_TO_STANDARD_MAP)[FEATURE_NAMES].copy()
    # Raw sklearn encodes 0 = malignant, 1 = benign; remap to 1 = Malignant, 0 = Benign
    y = (raw.target == 0).astype(int)
    y.name = "diagnosis_malignant"

    missing_total = int(X.isna().sum().sum()) + int(y.isna().sum())
    duplicate_features = int(X.duplicated().sum())
    benign_count = int((y == 0).sum())
    malignant_count = int((y == 1).sum())

    integrity = {
        "name": "Wisconsin Diagnostic Breast Cancer (WDBC)",
        "source": "UCI Machine Learning Repository (ID 17) via scikit-learn",
        "license": "CC BY 4.0 (UCI dataset) / BSD-3-Clause (scikit-learn loader)",
        "sample_count": int(X.shape[0]),
        "feature_count": int(X.shape[1]),
        "positive_class": "Malignant (1)",
        "negative_class": "Benign (0)",
        "benign_count": benign_count,
        "malignant_count": malignant_count,
        "benign_percent": round(benign_count / len(y) * 100, 2),
        "malignant_percent": round(malignant_count / len(y) * 100, 2),
        "missing_values": missing_total,
        "duplicate_records": duplicate_features,
    }
    return X, y, integrity


def build_tabular_preprocessor() -> Pipeline:
    """
    Creates an unfitted preprocessing pipeline (median imputer + standard scaler)
    intended to be fitted strictly on training folds.
    """
    return Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])


def normalize_input_features(raw_features: Dict[str, float]) -> pd.DataFrame:
    """
    Aligns incoming dictionary features into a single-row DataFrame matching FEATURE_NAMES.
    Missing keys remain NaN so the fitted training imputer handles them consistently.
    """
    row = {}
    for name in FEATURE_NAMES:
        val = raw_features.get(name)
        row[name] = float(val) if val is not None else np.nan
    return pd.DataFrame([row], columns=FEATURE_NAMES)
