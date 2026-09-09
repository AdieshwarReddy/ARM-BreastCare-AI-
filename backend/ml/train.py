"""
Breast Cancer ML & DL Training and Evaluation Pipeline.
Loads Wisconsin Diagnostic Breast Cancer (WDBC) dataset, trains classical ML models + DL MLP,
evaluates metrics comprehensively, and serializes the best performing pipeline and metadata.
"""

import os
import sys
import json
import joblib
from datetime import datetime, timezone
import numpy as np
import pandas as pd
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
    classification_report
)

# Relative imports / local setup
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from preprocessing import FEATURE_NAMES, FEATURE_METADATA

# Explicit sklearn name -> our standard feature name mapping
SKLEARN_TO_STANDARD_MAP = {
    'mean radius': 'radius_mean',
    'mean texture': 'texture_mean',
    'mean perimeter': 'perimeter_mean',
    'mean area': 'area_mean',
    'mean smoothness': 'smoothness_mean',
    'mean compactness': 'compactness_mean',
    'mean concavity': 'concavity_mean',
    'mean concave points': 'concave_points_mean',
    'mean symmetry': 'symmetry_mean',
    'mean fractal dimension': 'fractal_dimension_mean',
    'radius error': 'radius_se',
    'texture error': 'texture_se',
    'perimeter error': 'perimeter_se',
    'area error': 'area_se',
    'smoothness error': 'smoothness_se',
    'compactness error': 'compactness_se',
    'concavity error': 'concavity_se',
    'concave points error': 'concave_points_se',
    'symmetry error': 'symmetry_se',
    'fractal dimension error': 'fractal_dimension_se',
    'worst radius': 'radius_worst',
    'worst texture': 'texture_worst',
    'worst perimeter': 'perimeter_worst',
    'worst area': 'area_worst',
    'worst smoothness': 'smoothness_worst',
    'worst compactness': 'compactness_worst',
    'worst concavity': 'concavity_worst',
    'worst concave points': 'concave_points_worst',
    'worst symmetry': 'symmetry_worst',
    'worst fractal dimension': 'fractal_dimension_worst'
}


def train_and_evaluate_all():
    print("=" * 60)
    print("BREAST CANCER ML/DL TRAINING & EVALUATION PIPELINE")
    print("=" * 60)

    # 1. Load Dataset
    data = load_breast_cancer(as_frame=True)
    X = data.data
    y = data.target  # 0 = Malignant, 1 = Benign in standard scikit-learn dataset

    # In our clinical UI context:
    # 1 = Malignant (positive condition / high risk)
    # 0 = Benign (negative condition / low risk)
    y_clinical = (y == 0).astype(int)

    # Clean column names using explicit mapping
    X_clean = X.rename(columns=SKLEARN_TO_STANDARD_MAP)
    # Ensure exact column order
    X_clean = X_clean[FEATURE_NAMES]

    print(f"Dataset Loaded: {X_clean.shape[0]} samples, {X_clean.shape[1]} features.")
    print(f"Class Distribution: {int(y_clinical.sum())} Malignant, {int((y_clinical == 0).sum())} Benign")

    # 2. Train/Test Split (Stratified, 80/20)
    X_train, X_test, y_train, y_test = train_test_split(
        X_clean, y_clinical, test_size=0.20, random_state=42, stratify=y_clinical
    )
    print(f"Training Set: {X_train.shape[0]} samples | Test Set: {X_test.shape[0]} samples")

    # 3. Define candidate models
    models = {
        "Logistic Regression": LogisticRegression(max_iter=1000, C=1.0, random_state=42),
        "Random Forest": RandomForestClassifier(n_estimators=100, max_depth=6, random_state=42),
        "Support Vector Machine (RBF)": SVC(kernel="rbf", probability=True, C=1.0, random_state=42),
        "K-Nearest Neighbors": KNeighborsClassifier(n_neighbors=5),
        "Gradient Boosting": GradientBoostingClassifier(n_estimators=100, learning_rate=0.1, max_depth=3, random_state=42),
        "Multi-Layer Perceptron (Deep Learning)": MLPClassifier(
            hidden_layer_sizes=(64, 32),
            activation="relu",
            max_iter=500,
            early_stopping=True,
            random_state=42
        ),
    }

    results = {}
    fitted_pipelines = {}

    print("\nTraining and Evaluating Models on Test Split:")
    print("-" * 60)

    for name, model in models.items():
        # Encapsulate with StandardScaler in a Pipeline to prevent data leakage
        pipeline = Pipeline([
            ("scaler", StandardScaler()),
            ("classifier", model)
        ])

        # Train pipeline
        pipeline.fit(X_train, y_train)
        fitted_pipelines[name] = pipeline

        # Predictions & probabilities
        y_pred = pipeline.predict(X_test)
        if hasattr(pipeline, "predict_proba"):
            y_proba = pipeline.predict_proba(X_test)[:, 1]
        else:
            y_proba = pipeline.decision_function(X_test)

        # Compute metrics
        acc = float(accuracy_score(y_test, y_pred))
        prec = float(precision_score(y_test, y_pred, zero_division=0))
        rec = float(recall_score(y_test, y_pred, zero_division=0))  # Critical: Sensitivity for Malignant
        f1 = float(f1_score(y_test, y_pred, zero_division=0))
        roc = float(roc_auc_score(y_test, y_proba))
        tn, fp, fn, tp = confusion_matrix(y_test, y_pred).ravel()
        specificity = float(tn / (tn + fp)) if (tn + fp) > 0 else 0.0

        results[name] = {
            "accuracy": round(acc, 4),
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "specificity": round(specificity, 4),
            "f1": round(f1, 4),
            "roc_auc": round(roc, 4),
            "confusion_matrix": {
                "true_positive": int(tp),
                "false_positive": int(fp),
                "true_negative": int(tn),
                "false_negative": int(fn)
            },
            "is_deep_learning": "Multi-Layer Perceptron" in name
        }

        print(f"-> {name:<38} | Acc: {acc:.4f} | Rec: {rec:.4f} | Prec: {prec:.4f} | F1: {f1:.4f} | AUC: {roc:.4f}")

    # 4. Select Best Model
    # In clinical cancer screening, Recall (minimizing False Negatives) is paramount,
    # followed by ROC-AUC and F1-Score.
    best_model_name = max(
        results.keys(),
        key=lambda k: (results[k]["recall"], results[k]["roc_auc"], results[k]["f1"])
    )
    best_pipeline = fitted_pipelines[best_model_name]
    best_metrics = results[best_model_name]

    print("-" * 60)
    print(f"Selected Best Model: {best_model_name}")
    print(f"Recall: {best_metrics['recall']} | ROC-AUC: {best_metrics['roc_auc']} | Accuracy: {best_metrics['accuracy']}")
    print("-" * 60)

    # 5. Extract Feature Importance or Coefficients if available
    classifier_step = best_pipeline.named_steps["classifier"]
    feature_importance = {}
    if hasattr(classifier_step, "feature_importances_"):
        for fname, imp in zip(FEATURE_NAMES, classifier_step.feature_importances_):
            feature_importance[fname] = round(float(imp), 4)
    elif hasattr(classifier_step, "coef_"):
        coefs = np.abs(classifier_step.coef_[0])
        norm_coefs = coefs / np.sum(coefs)
        for fname, imp in zip(FEATURE_NAMES, norm_coefs):
            feature_importance[fname] = round(float(imp), 4)
    else:
        # Fallback using Random Forest feature importances for explainability
        rf_step = fitted_pipelines["Random Forest"].named_steps["classifier"]
        for fname, imp in zip(FEATURE_NAMES, rf_step.feature_importances_):
            feature_importance[fname] = round(float(imp), 4)

    # Sort top important features
    sorted_features = sorted(feature_importance.items(), key=lambda x: x[1], reverse=True)
    top_features = [{"feature": k, "importance": v, "label": FEATURE_METADATA[k]["label"]} for k, v in sorted_features[:10]]

    # 6. Save Artifacts in backend/models/
    models_dir = os.path.abspath(os.path.join(CURRENT_DIR, "..", "models"))
    os.makedirs(models_dir, exist_ok=True)

    model_path = os.path.join(models_dir, "best_model.pkl")
    joblib.dump(best_pipeline, model_path)
    print(f"Saved best model pipeline to: {model_path}")

    # Build model metadata
    model_metadata = {
        "model_name": best_model_name,
        "version": "1.0.0",
        "dataset": "Wisconsin Diagnostic Breast Cancer (WDBC)",
        "features": FEATURE_NAMES,
        "feature_count": len(FEATURE_NAMES),
        "target_classes": {
            "0": "Benign (Low Risk)",
            "1": "Malignant (High Risk)"
        },
        "accuracy": best_metrics["accuracy"],
        "precision": best_metrics["precision"],
        "recall": best_metrics["recall"],
        "specificity": best_metrics["specificity"],
        "f1": best_metrics["f1"],
        "roc_auc": best_metrics["roc_auc"],
        "confusion_matrix": best_metrics["confusion_matrix"],
        "training_date": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
        "top_features": top_features,
        "models_compared": results
    }

    metadata_path = os.path.join(models_dir, "model_metadata.json")
    with open(metadata_path, "w") as f:
        json.dump(model_metadata, f, indent=2)
    print(f"Saved model metadata to: {metadata_path}")

    comparison_path = os.path.join(models_dir, "model_comparison.json")
    with open(comparison_path, "w") as f:
        json.dump(results, f, indent=2)
    print(f"Saved comparison results to: {comparison_path}")

    # 7. Create Preset Sample Data for Testing / Frontend Autofill
    benign_indices = np.where(y_test.values == 0)[0]
    malignant_indices = np.where(y_test.values == 1)[0]

    sample_benign = {k: float(v) for k, v in X_test.iloc[benign_indices[0]].to_dict().items()}
    sample_malignant = {k: float(v) for k, v in X_test.iloc[malignant_indices[0]].to_dict().items()}

    samples_dir = os.path.abspath(os.path.join(CURRENT_DIR, "data"))
    os.makedirs(samples_dir, exist_ok=True)

    with open(os.path.join(samples_dir, "sample_benign.json"), "w") as f:
        json.dump(sample_benign, f, indent=2)
    with open(os.path.join(samples_dir, "sample_malignant.json"), "w") as f:
        json.dump(sample_malignant, f, indent=2)
    print(f"Saved sample benign and malignant cases to: {samples_dir}")

    print("\nTraining completed successfully!")
    return model_metadata


if __name__ == "__main__":
    train_and_evaluate_all()
