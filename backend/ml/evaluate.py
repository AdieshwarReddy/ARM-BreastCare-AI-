"""
Model evaluation script for standalone evaluation reporting and verification.
"""

import os
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score
from preprocessing import FEATURE_NAMES


def run_evaluation():
    models_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "models"))
    model_path = os.path.join(models_dir, "best_model.pkl")
    metadata_path = os.path.join(models_dir, "model_metadata.json")

    if not os.path.exists(model_path):
        print("Model not found. Please run train.py first.")
        return

    pipeline = joblib.load(model_path)
    with open(metadata_path, "r") as f:
        metadata = json.load(f)

    # Load test data
    data = load_breast_cancer(as_frame=True)
    X = data.data
    y = (data.target == 0).astype(int)  # 1 = Malignant, 0 = Benign

    feature_map = {}
    for col in X.columns:
        parts = col.split()
        if len(parts) == 2:
            mapped = f"{parts[1]}_{parts[0]}"
        elif len(parts) == 3:
            mapped = f"{parts[0]}_{parts[1]}_{parts[2]}"
        else:
            mapped = col.replace(" ", "_")
        feature_map[col] = mapped

    X_clean = X.rename(columns=feature_map)[FEATURE_NAMES]
    _, X_test, _, y_test = train_test_split(X_clean, y, test_size=0.20, random_state=42, stratify=y)

    y_pred = pipeline.predict(X_test)
    y_proba = pipeline.predict_proba(X_test)[:, 1]

    print("=" * 60)
    print(f"EVALUATION REPORT FOR: {metadata['model_name']} v{metadata['version']}")
    print("=" * 60)
    print(classification_report(y_test, y_pred, target_names=["Benign", "Malignant"]))
    print(f"ROC-AUC Score: {roc_auc_score(y_test, y_proba):.4f}")
    print("\nConfusion Matrix:")
    print(confusion_matrix(y_test, y_pred))
    print("=" * 60)


if __name__ == "__main__":
    run_evaluation()
