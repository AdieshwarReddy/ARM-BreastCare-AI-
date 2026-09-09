"""
Breast Cancer Prediction - Feature Engineering and Preprocessing Pipeline.
Wisconsin Diagnostic Breast Cancer (WDBC) Dataset.
"""

from typing import List, Dict, Any
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler

# 30 standard features in WDBC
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

# Clinical/UI Friendly descriptions and typical statistical bounds for validation
FEATURE_METADATA: Dict[str, Dict[str, Any]] = {
    "radius_mean": {"label": "Mean Radius", "min": 5.0, "max": 40.0, "default": 14.13, "unit": "mm", "desc": "Mean of distances from center to points on perimeter"},
    "texture_mean": {"label": "Mean Texture", "min": 5.0, "max": 50.0, "default": 19.29, "unit": "grayscale", "desc": "Standard deviation of gray-scale values"},
    "perimeter_mean": {"label": "Mean Perimeter", "min": 30.0, "max": 250.0, "default": 91.97, "unit": "mm", "desc": "Mean size of the core tumor"},
    "area_mean": {"label": "Mean Area", "min": 100.0, "max": 3000.0, "default": 654.9, "unit": "mm²", "desc": "Mean area of cell nuclei"},
    "smoothness_mean": {"label": "Mean Smoothness", "min": 0.04, "max": 0.25, "default": 0.096, "unit": "index", "desc": "Local variation in radius lengths"},
    "compactness_mean": {"label": "Mean Compactness", "min": 0.01, "max": 0.45, "default": 0.104, "unit": "index", "desc": "(Perimeter² / area - 1.0)"},
    "concavity_mean": {"label": "Mean Concavity", "min": 0.0, "max": 0.55, "default": 0.089, "unit": "index", "desc": "Severity of concave portions of the contour"},
    "concave_points_mean": {"label": "Mean Concave Points", "min": 0.0, "max": 0.25, "default": 0.049, "unit": "index", "desc": "Number of concave portions of the contour"},
    "symmetry_mean": {"label": "Mean Symmetry", "min": 0.08, "max": 0.4, "default": 0.181, "unit": "index", "desc": "Symmetry of cell nuclei"},
    "fractal_dimension_mean": {"label": "Mean Fractal Dim", "min": 0.03, "max": 0.12, "default": 0.063, "unit": "index", "desc": "Coastline approximation - 1"},
    
    "radius_se": {"label": "Radius SE", "min": 0.05, "max": 4.0, "default": 0.405, "unit": "mm", "desc": "Standard error for mean radius"},
    "texture_se": {"label": "Texture SE", "min": 0.1, "max": 6.0, "default": 1.217, "unit": "index", "desc": "Standard error for texture"},
    "perimeter_se": {"label": "Perimeter SE", "min": 0.5, "max": 30.0, "default": 2.866, "unit": "mm", "desc": "Standard error for perimeter"},
    "area_se": {"label": "Area SE", "min": 5.0, "max": 600.0, "default": 40.34, "unit": "mm²", "desc": "Standard error for area"},
    "smoothness_se": {"label": "Smoothness SE", "min": 0.001, "max": 0.04, "default": 0.007, "unit": "index", "desc": "Standard error for smoothness"},
    "compactness_se": {"label": "Compactness SE", "min": 0.001, "max": 0.15, "default": 0.025, "unit": "index", "desc": "Standard error for compactness"},
    "concavity_se": {"label": "Concavity SE", "min": 0.0, "max": 0.4, "default": 0.032, "unit": "index", "desc": "Standard error for concavity"},
    "concave_points_se": {"label": "Concave Points SE", "min": 0.0, "max": 0.06, "default": 0.012, "unit": "index", "desc": "Standard error for concave points"},
    "symmetry_se": {"label": "Symmetry SE", "min": 0.005, "max": 0.09, "default": 0.020, "unit": "index", "desc": "Standard error for symmetry"},
    "fractal_dimension_se": {"label": "Fractal Dim SE", "min": 0.0005, "max": 0.035, "default": 0.004, "unit": "index", "desc": "Standard error for fractal dimension"},
    
    "radius_worst": {"label": "Worst Radius", "min": 6.0, "max": 45.0, "default": 16.27, "unit": "mm", "desc": "Largest ('worst') radius value"},
    "texture_worst": {"label": "Worst Texture", "min": 10.0, "max": 60.0, "default": 25.68, "unit": "grayscale", "desc": "Largest ('worst') texture value"},
    "perimeter_worst": {"label": "Worst Perimeter", "min": 40.0, "max": 300.0, "default": 107.26, "unit": "mm", "desc": "Largest ('worst') perimeter value"},
    "area_worst": {"label": "Worst Area", "min": 150.0, "max": 4500.0, "default": 880.58, "unit": "mm²", "desc": "Largest ('worst') area value"},
    "smoothness_worst": {"label": "Worst Smoothness", "min": 0.05, "max": 0.3, "default": 0.132, "unit": "index", "desc": "Largest ('worst') smoothness value"},
    "compactness_worst": {"label": "Worst Compactness", "min": 0.02, "max": 1.2, "default": 0.254, "unit": "index", "desc": "Largest ('worst') compactness value"},
    "concavity_worst": {"label": "Worst Concavity", "min": 0.0, "max": 1.3, "default": 0.272, "unit": "index", "desc": "Largest ('worst') concavity value"},
    "concave_points_worst": {"label": "Worst Concave Points", "min": 0.0, "max": 0.35, "default": 0.115, "unit": "index", "desc": "Largest ('worst') concave points value"},
    "symmetry_worst": {"label": "Worst Symmetry", "min": 0.1, "max": 0.7, "default": 0.290, "unit": "index", "desc": "Largest ('worst') symmetry value"},
    "fractal_dimension_worst": {"label": "Worst Fractal Dim", "min": 0.04, "max": 0.25, "default": 0.084, "unit": "index", "desc": "Largest ('worst') fractal dimension value"},
}


def normalize_input_features(raw_features: Dict[str, float]) -> np.ndarray:
    """
    Ensures input features match the exact training feature order.
    Missing features fallback to standard defaults.
    """
    ordered_values = []
    for name in FEATURE_NAMES:
        if name in raw_features and raw_features[name] is not None:
            ordered_values.append(float(raw_features[name]))
        else:
            ordered_values.append(FEATURE_METADATA[name]["default"])
    return np.array(ordered_values).reshape(1, -1)
