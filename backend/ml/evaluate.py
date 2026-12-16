"""
ARM BreastCare AI — Standalone Model Evaluation & Artifact Verification Script.
Verifies all 6 trained models against the exact 114 held-out WDBC test samples.
"""

import os
import sys
import json
import joblib
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score, brier_score_loss
from sklearn.model_selection import train_test_split

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.abspath(os.path.join(CURRENT_DIR, ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from ml.preprocessing import load_verified_wdbc_dataset


def run_evaluation():
    models_dir = os.path.join(BACKEND_DIR, "models")
    artifacts_dir = os.path.join(models_dir, "artifacts")
    metadata_path = os.path.join(models_dir, "model_metadata.json")

    if not os.path.exists(metadata_path):
        print("Model metadata not found. Run ml/train.py first.")
        return

    with open(metadata_path, "r") as f:
        metadata = json.load(f)

    X, y, integrity = load_verified_wdbc_dataset()
    _, X_test, _, y_test = train_test_split(X, y, test_size=0.20, random_state=42, stratify=y)

    print("=" * 72)
    print(f"VERIFICATION REPORT — {metadata['dataset']} (n_test={len(X_test)})")
    print(f"Active Default Model: {metadata['model_name']} v{metadata['version']}")
    print("=" * 72)

    for model_key, info in metadata.get("models_by_key", {}).items():
        pkl_path = os.path.join(artifacts_dir, f"{model_key}.pkl")
        if not os.path.exists(pkl_path):
            print(f"[MISSING] {pkl_path}")
            continue
        pipe = joblib.load(pkl_path)
        y_pred = pipe.predict(X_test)
        y_proba = pipe.predict_proba(X_test)[:, 1]
        auc = roc_auc_score(y_test, y_proba)
        brier = brier_score_loss(y_test, y_proba)
        print(f"\n--- {info['model_name']} ({model_key}) ---")
        print(classification_report(y_test, y_pred, target_names=["Benign", "Malignant"], digits=4))
        print(f"ROC-AUC: {auc:.4f} | Brier Score: {brier:.4f}")
        print(f"Confusion Matrix:\n{confusion_matrix(y_test, y_pred)}")


if __name__ == "__main__":
    run_evaluation()
