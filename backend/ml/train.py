"""
ARM BreastCare AI — Reproducible ML & PyTorch Deep Learning Training Pipeline.
Loads WDBC dataset, checks integrity/duplicates, performs stratified 80/20 split,
runs 5-fold Stratified Cross-Validation strictly within the training partition,
trains all 6 models (including genuine PyTorch MLP), evaluates once on the 114
held-out test samples, computes calibration/curves/CIs/permutation importance,
and serializes versioned artifacts.
"""

import os
import sys
import json
import time
from datetime import datetime, timezone
from typing import Dict, Any, Callable, List, Tuple
import joblib
import numpy as np
import pandas as pd
from sklearn.calibration import calibration_curve
from sklearn.decomposition import PCA
from sklearn.ensemble import (
    ExtraTreesClassifier,
    GradientBoostingClassifier,
    RandomForestClassifier,
)
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    balanced_accuracy_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import StratifiedKFold, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.abspath(os.path.join(CURRENT_DIR, ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from ml.preprocessing import (
    FEATURE_NAMES,
    FEATURE_METADATA,
    build_tabular_preprocessor,
    load_verified_wdbc_dataset,
)
from ml.pytorch_mlp import PyTorchMLPClassifier
from ml.explain import compute_global_permutation_importance


MODEL_VERSION = "2.0.0"

MODEL_REGISTRY_SPECS: Dict[str, Dict[str, Any]] = {
    "extra_trees": {
        "name": "Extra Trees Classifier",
        "family": "Classical Ensemble (Extremely Randomized Trees)",
        "is_deep_learning": False,
        "hyperparameters": {
            "n_estimators": 200,
            "max_depth": None,
            "min_samples_split": 2,
            "random_state": 42,
        },
        "factory": lambda: ExtraTreesClassifier(
            n_estimators=200, max_depth=None, min_samples_split=2, random_state=42
        ),
    },
    "pytorch_mlp": {
        "name": "PyTorch MLP (Deep Learning)",
        "family": "Deep Learning (Tabular Neural Network)",
        "is_deep_learning": True,
        "hyperparameters": {
            "hidden_dims": [64, 32],
            "dropout_rates": [0.30, 0.20],
            "lr": 0.001,
            "weight_decay": 0.0001,
            "batch_size": 32,
            "max_epochs": 120,
            "patience": 18,
            "random_state": 42,
        },
        "factory": lambda: PyTorchMLPClassifier(
            input_dim=len(FEATURE_NAMES),
            hidden_dims=(64, 32),
            dropout_rates=(0.30, 0.20),
            lr=1e-3,
            weight_decay=1e-4,
            batch_size=32,
            max_epochs=120,
            patience=18,
            val_fraction=0.20,
            random_state=42,
        ),
    },
    "svm_rbf": {
        "name": "Support Vector Machine (RBF)",
        "family": "Classical Kernel Method",
        "is_deep_learning": False,
        "hyperparameters": {
            "kernel": "rbf",
            "C": 1.0,
            "gamma": "scale",
            "probability": True,
            "random_state": 42,
        },
        "factory": lambda: SVC(
            kernel="rbf", probability=True, C=1.0, gamma="scale", random_state=42
        ),
    },
    "logistic_regression": {
        "name": "Logistic Regression",
        "family": "Linear Generalized Model",
        "is_deep_learning": False,
        "hyperparameters": {
            "C": 1.0,
            "max_iter": 1000,
            "solver": "lbfgs",
            "random_state": 42,
        },
        "factory": lambda: LogisticRegression(
            max_iter=1000, C=1.0, solver="lbfgs", random_state=42
        ),
    },
    "random_forest": {
        "name": "Random Forest Classifier",
        "family": "Classical Ensemble (Bagged Trees)",
        "is_deep_learning": False,
        "hyperparameters": {
            "n_estimators": 200,
            "max_depth": None,
            "random_state": 42,
        },
        "factory": lambda: RandomForestClassifier(
            n_estimators=200, max_depth=None, random_state=42
        ),
    },
    "gradient_boosting": {
        "name": "Gradient Boosting Classifier",
        "family": "Classical Ensemble (Boosted Trees)",
        "is_deep_learning": False,
        "hyperparameters": {
            "n_estimators": 150,
            "learning_rate": 0.05,
            "max_depth": 3,
            "random_state": 42,
        },
        "factory": lambda: GradientBoostingClassifier(
            n_estimators=150, learning_rate=0.05, max_depth=3, random_state=42
        ),
    },
}


def _compute_metrics_dict(y_true: np.ndarray, y_pred: np.ndarray, y_proba: np.ndarray) -> Dict[str, Any]:
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()
    specificity = float(tn / (tn + fp)) if (tn + fp) > 0 else 0.0
    fpr_val = float(fp / (fp + tn)) if (fp + tn) > 0 else 0.0
    fnr_val = float(fn / (fn + tp)) if (fn + tp) > 0 else 0.0

    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "balanced_accuracy": round(float(balanced_accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "sensitivity": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "specificity": round(specificity, 4),
        "f1": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_true, y_proba)), 4),
        "pr_auc": round(float(average_precision_score(y_true, y_proba)), 4),
        "brier_score": round(float(brier_score_loss(y_true, y_proba)), 4),
        "false_positive_rate": round(fpr_val, 4),
        "false_negative_rate": round(fnr_val, 4),
        "confusion_matrix": {
            "true_negative": int(tn),
            "false_positive": int(fp),
            "false_negative": int(fn),
            "true_positive": int(tp),
        },
    }


def _stratified_bootstrap_ci(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    y_proba: np.ndarray,
    n_bootstrap: int = 1000,
    seed: int = 42,
) -> Dict[str, List[float]]:
    rng = np.random.default_rng(seed)
    pos_idx = np.where(y_true == 1)[0]
    neg_idx = np.where(y_true == 0)[0]

    accs, recs, f1s, aucs = [], [], [], []
    for _ in range(n_bootstrap):
        b_pos = rng.choice(pos_idx, size=len(pos_idx), replace=True)
        b_neg = rng.choice(neg_idx, size=len(neg_idx), replace=True)
        idx = np.concatenate([b_pos, b_neg])

        yt, yp, ypr = y_true[idx], y_pred[idx], y_proba[idx]
        accs.append(accuracy_score(yt, yp))
        recs.append(recall_score(yt, yp, zero_division=0))
        f1s.append(f1_score(yt, yp, zero_division=0))
        aucs.append(roc_auc_score(yt, ypr))

    def ci95(arr: List[float]) -> List[float]:
        return [round(float(np.percentile(arr, 2.5)), 4), round(float(np.percentile(arr, 97.5)), 4)]

    return {
        "accuracy": ci95(accs),
        "recall": ci95(recs),
        "f1": ci95(f1s),
        "roc_auc": ci95(aucs),
    }


def _evaluate_5fold_cv(
    factory: Callable[[], Any], X_train: pd.DataFrame, y_train: pd.Series
) -> Dict[str, Any]:
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    fold_metrics = []
    for tr_idx, val_idx in skf.split(X_train, y_train):
        X_f_tr, X_f_val = X_train.iloc[tr_idx], X_train.iloc[val_idx]
        y_f_tr, y_f_val = y_train.iloc[tr_idx], y_train.iloc[val_idx]

        pipe = Pipeline([
            ("preprocessor", build_tabular_preprocessor()),
            ("classifier", factory()),
        ])
        pipe.fit(X_f_tr, y_f_tr)
        y_pred = pipe.predict(X_f_val)
        y_proba = pipe.predict_proba(X_f_val)[:, 1]
        fold_metrics.append(_compute_metrics_dict(y_f_val.to_numpy(), y_pred, y_proba))

    summary = {}
    for metric in ["accuracy", "balanced_accuracy", "precision", "recall", "specificity", "f1", "roc_auc", "pr_auc", "brier_score"]:
        vals = [m[metric] for m in fold_metrics]
        summary[f"{metric}_mean"] = round(float(np.mean(vals)), 4)
        summary[f"{metric}_std"] = round(float(np.std(vals, ddof=1)), 4)
    return summary


def _build_dataset_summary(X: pd.DataFrame, y: pd.Series, integrity: Dict[str, Any]) -> Dict[str, Any]:
    """Computes real WDBC statistics, correlation matrix, and 2D PCA coordinates for Dataset Explorer."""
    feature_stats = {}
    for fname in FEATURE_NAMES:
        col = X[fname]
        benign_col = col[y == 0]
        malig_col = col[y == 1]
        feature_stats[fname] = {
            "label": FEATURE_METADATA[fname]["label"],
            "group": FEATURE_METADATA[fname]["group"],
            "unit": FEATURE_METADATA[fname]["unit"],
            "desc": FEATURE_METADATA[fname]["desc"],
            "overall": {
                "mean": round(float(col.mean()), 4),
                "std": round(float(col.std()), 4),
                "min": round(float(col.min()), 4),
                "q25": round(float(col.quantile(0.25)), 4),
                "median": round(float(col.median()), 4),
                "q75": round(float(col.quantile(0.75)), 4),
                "max": round(float(col.max()), 4),
            },
            "benign": {
                "mean": round(float(benign_col.mean()), 4),
                "std": round(float(benign_col.std()), 4),
                "min": round(float(benign_col.min()), 4),
                "q25": round(float(benign_col.quantile(0.25)), 4),
                "median": round(float(benign_col.median()), 4),
                "q75": round(float(benign_col.quantile(0.75)), 4),
                "max": round(float(benign_col.max()), 4),
            },
            "malignant": {
                "mean": round(float(malig_col.mean()), 4),
                "std": round(float(malig_col.std()), 4),
                "min": round(float(malig_col.min()), 4),
                "q25": round(float(malig_col.quantile(0.25)), 4),
                "median": round(float(malig_col.median()), 4),
                "q75": round(float(malig_col.quantile(0.75)), 4),
                "max": round(float(malig_col.max()), 4),
            },
        }

    # Correlation matrix on top 10 mean features for clean visualization + full 30x30 matrix
    mean_features = [f for f in FEATURE_NAMES if f.endswith("_mean")]
    corr_mean = X[mean_features].corr().round(3)
    corr_target = X.apply(lambda c: float(c.corr(y))).round(4).to_dict()

    # 2D PCA projection on standardized features (exploratory visualization of all 569 public samples)
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    pca = PCA(n_components=2, random_state=42)
    coords = pca.fit_transform(X_scaled)
    pca_points = [
        {
            "index": int(idx),
            "pc1": round(float(coords[idx, 0]), 4),
            "pc2": round(float(coords[idx, 1]), 4),
            "label": "Malignant" if int(y.iloc[idx]) == 1 else "Benign",
            "target": int(y.iloc[idx]),
        }
        for idx in range(len(X))
    ]

    return {
        "integrity": integrity,
        "feature_stats": feature_stats,
        "mean_correlation_matrix": {
            "features": mean_features,
            "matrix": corr_mean.values.tolist(),
        },
        "target_correlations": corr_target,
        "pca_2d": {
            "explained_variance_ratio": [round(float(v), 4) for v in pca.explained_variance_ratio_],
            "points": pca_points,
        },
    }


def train_and_evaluate_all() -> Dict[str, Any]:
    print("=" * 72)
    print("ARM BREASTCARE AI — ML & PYTORCH TRAINING & VERIFICATION PIPELINE")
    print("=" * 72)

    X, y, integrity = load_verified_wdbc_dataset()
    print(f"Dataset: {integrity['name']} | {integrity['sample_count']} samples x {integrity['feature_count']} features")
    print(f"Classes: {integrity['benign_count']} Benign (0) | {integrity['malignant_count']} Malignant (1)")
    print(f"Integrity: {integrity['missing_values']} missing | {integrity['duplicate_records']} duplicates")

    # Stratified 80/20 Split BEFORE any preprocessing fitting
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )
    print(f"Split: {len(X_train)} train | {len(X_test)} held-out test")

    models_dir = os.path.join(BACKEND_DIR, "models")
    artifacts_dir = os.path.join(models_dir, "artifacts")
    os.makedirs(artifacts_dir, exist_ok=True)

    comparison_results: Dict[str, Dict[str, Any]] = {}
    evaluation_details: Dict[str, Dict[str, Any]] = {}
    fitted_pipelines: Dict[str, Pipeline] = {}
    pytorch_history: Dict[str, Any] = {}
    pytorch_arch_meta: Dict[str, Any] = {}

    y_test_np = y_test.to_numpy()
    single_sample_df = X_test.iloc[[0]]

    print("-" * 72)
    for model_key, spec in MODEL_REGISTRY_SPECS.items():
        name = spec["name"]
        print(f"Training & cross-validating: {name} ({model_key})...")

        # 1. 5-Fold Stratified CV strictly inside X_train
        cv_summary = _evaluate_5fold_cv(spec["factory"], X_train, y_train)

        # 2. Final fit on full X_train (PyTorch MLP uses internal val split for early stopping)
        t_start = time.perf_counter()
        pipeline = Pipeline([
            ("preprocessor", build_tabular_preprocessor()),
            ("classifier", spec["factory"]()),
        ])
        pipeline.fit(X_train, y_train)
        train_time_sec = round(time.perf_counter() - t_start, 4)

        fitted_pipelines[model_key] = pipeline

        # 3. Single evaluation on the 114 held-out test samples
        y_pred = pipeline.predict(X_test)
        y_proba = pipeline.predict_proba(X_test)[:, 1]
        test_metrics = _compute_metrics_dict(y_test_np, y_pred, y_proba)
        ci_95 = _stratified_bootstrap_ci(y_test_np, y_pred, y_proba, n_bootstrap=1000, seed=42)

        # Curves
        fpr_arr, tpr_arr, _ = roc_curve(y_test_np, y_proba)
        prec_arr, rec_arr, _ = precision_recall_curve(y_test_np, y_proba)
        prob_true, prob_pred = calibration_curve(y_test_np, y_proba, n_bins=8, strategy="uniform")

        # Measure single-sample inference latency (100 runs)
        lat_ms = []
        for _ in range(100):
            t0 = time.perf_counter()
            _ = pipeline.predict_proba(single_sample_df)
            lat_ms.append((time.perf_counter() - t0) * 1000.0)
        lat_ms.sort()

        # Save per-model artifact
        artifact_path = os.path.join(artifacts_dir, f"{model_key}.pkl")
        joblib.dump(pipeline, artifact_path, compress=3)
        artifact_size_kb = round(os.path.getsize(artifact_path) / 1024.0, 2)

        # Save PyTorch checkpoint & history separately
        clf = pipeline.named_steps["classifier"]
        if model_key == "pytorch_mlp" and isinstance(clf, PyTorchMLPClassifier):
            pt_path = os.path.join(artifacts_dir, "pytorch_mlp.pt")
            npz_path = os.path.join(artifacts_dir, "pytorch_mlp_weights.npz")
            clf.save_checkpoint(pt_path, npz_path)
            pytorch_history = clf.history_
            pytorch_arch_meta = clf.training_metadata_

        # Error analysis on test set
        errors = []
        for i in range(len(y_test_np)):
            if int(y_pred[i]) != int(y_test_np[i]):
                errors.append({
                    "dataset_index": int(X_test.index[i]),
                    "true_label": "Malignant" if int(y_test_np[i]) == 1 else "Benign",
                    "predicted_label": "Malignant" if int(y_pred[i]) == 1 else "Benign",
                    "error_type": "False Negative" if int(y_test_np[i]) == 1 else "False Positive",
                    "model_score": round(float(y_proba[i]), 4),
                })

        # Permutation importance on test set (for comparative scientific analysis)
        perm_imp = compute_global_permutation_importance(pipeline, X_test, y_test, n_repeats=10, random_state=42)

        comparison_results[model_key] = {
            "model_key": model_key,
            "model_name": name,
            "family": spec["family"],
            "is_deep_learning": spec["is_deep_learning"],
            "hyperparameters": spec["hyperparameters"],
            **test_metrics,
            "confidence_intervals_95": ci_95,
            "cv_5fold": cv_summary,
            "training_time_sec": train_time_sec,
            "inference_latency_ms": {
                "mean": round(float(np.mean(lat_ms)), 3),
                "p50": round(float(np.percentile(lat_ms, 50)), 3),
                "p95": round(float(np.percentile(lat_ms, 95)), 3),
                "p99": round(float(np.percentile(lat_ms, 99)), 3),
            },
            "artifact_size_kb": artifact_size_kb,
        }

        evaluation_details[model_key] = {
            "roc_curve": {
                "fpr": [round(float(x), 4) for x in fpr_arr],
                "tpr": [round(float(x), 4) for x in tpr_arr],
            },
            "pr_curve": {
                "precision": [round(float(x), 4) for x in prec_arr],
                "recall": [round(float(x), 4) for x in rec_arr],
            },
            "calibration_curve": {
                "prob_true": [round(float(x), 4) for x in prob_true],
                "prob_pred": [round(float(x), 4) for x in prob_pred],
            },
            "permutation_importance": perm_imp[:15],
            "error_analysis": errors,
        }

        print(
            f"  -> Test Acc: {test_metrics['accuracy']:.4f} | Sens: {test_metrics['recall']:.4f} | "
            f"Spec: {test_metrics['specificity']:.4f} | F1: {test_metrics['f1']:.4f} | "
            f"AUC: {test_metrics['roc_auc']:.4f} | Brier: {test_metrics['brier_score']:.4f} | "
            f"CV5-AUC: {cv_summary['roc_auc_mean']:.4f}±{cv_summary['roc_auc_std']:.4f}"
        )

    # Select active default model using 5-fold CV (recall -> roc_auc -> f1) on training data ONLY (no test snooping)
    best_model_key = max(
        comparison_results.keys(),
        key=lambda k: (
            comparison_results[k]["cv_5fold"]["recall_mean"],
            comparison_results[k]["cv_5fold"]["roc_auc_mean"],
            comparison_results[k]["cv_5fold"]["f1_mean"],
        ),
    )
    best_pipeline = fitted_pipelines[best_model_key]
    best_comp = comparison_results[best_model_key]
    print("-" * 72)
    print(f"Selected Active Default Model (via 5-fold CV on train set): {best_comp['model_name']} ({best_model_key})")
    print(f"Held-out Test: Acc={best_comp['accuracy']} Sens={best_comp['recall']} AUC={best_comp['roc_auc']}")

    # Save legacy best_model.pkl for compatibility
    best_model_path = os.path.join(models_dir, "best_model.pkl")
    joblib.dump(best_pipeline, best_model_path, compress=3)

    # Top global features from selected model's permutation importance
    best_perm = evaluation_details[best_model_key]["permutation_importance"]
    top_features = [
        {
            "feature": item["feature"],
            "label": item["label"],
            "importance": item["importance_mean"],
            "importance_std": item["importance_std"],
        }
        for item in best_perm[:10]
    ]

    # Backward-compatible models_compared keyed by display name AND key-indexed models_by_key
    models_compared_by_name = {
        v["model_name"]: v for v in comparison_results.values()
    }

    training_date = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    model_metadata = {
        "model_key": best_model_key,
        "model_name": best_comp["model_name"],
        "version": MODEL_VERSION,
        "dataset": integrity["name"],
        "dataset_integrity": integrity,
        "split_summary": {
            "strategy": "Stratified 80/20 split before preprocessing (random_state=42)",
            "train_samples": int(len(X_train)),
            "test_samples": int(len(X_test)),
            "cv_folds": 5,
            "selection_criterion": "5-fold Stratified CV on training partition (recall -> roc_auc -> f1)",
        },
        "features": FEATURE_NAMES,
        "feature_count": len(FEATURE_NAMES),
        "target_classes": {"0": "Benign", "1": "Malignant"},
        "accuracy": best_comp["accuracy"],
        "balanced_accuracy": best_comp["balanced_accuracy"],
        "precision": best_comp["precision"],
        "recall": best_comp["recall"],
        "specificity": best_comp["specificity"],
        "f1": best_comp["f1"],
        "roc_auc": best_comp["roc_auc"],
        "pr_auc": best_comp["pr_auc"],
        "brier_score": best_comp["brier_score"],
        "confusion_matrix": best_comp["confusion_matrix"],
        "confidence_intervals_95": best_comp["confidence_intervals_95"],
        "training_date": training_date,
        "top_features": top_features,
        "models_by_key": comparison_results,
        "models_compared": models_compared_by_name,
        "pytorch_architecture": pytorch_arch_meta,
    }

    with open(os.path.join(models_dir, "model_metadata.json"), "w") as f:
        json.dump(model_metadata, f, indent=2)

    with open(os.path.join(models_dir, "model_comparison.json"), "w") as f:
        json.dump(comparison_results, f, indent=2)

    eval_artifacts = {
        "version": MODEL_VERSION,
        "training_date": training_date,
        "active_model_key": best_model_key,
        "test_sample_count": int(len(X_test)),
        "models": evaluation_details,
        "pytorch_training": {
            "architecture": pytorch_arch_meta,
            "history": pytorch_history,
        },
    }
    with open(os.path.join(models_dir, "evaluation_artifacts.json"), "w") as f:
        json.dump(eval_artifacts, f, indent=2)

    dataset_summary = _build_dataset_summary(X, y, integrity)
    with open(os.path.join(models_dir, "dataset_summary.json"), "w") as f:
        json.dump(dataset_summary, f, indent=2)

    # Save canonical public WDBC test samples (benign & malignant) + curated test catalog
    samples_dir = os.path.join(CURRENT_DIR, "data")
    os.makedirs(samples_dir, exist_ok=True)

    benign_idx = np.where(y_test_np == 0)[0][0]
    malig_idx = np.where(y_test_np == 1)[0][0]

    sample_benign = {k: float(v) for k, v in X_test.iloc[benign_idx].to_dict().items()}
    sample_malignant = {k: float(v) for k, v in X_test.iloc[malig_idx].to_dict().items()}

    with open(os.path.join(samples_dir, "sample_benign.json"), "w") as f:
        json.dump(sample_benign, f, indent=2)
    with open(os.path.join(samples_dir, "sample_malignant.json"), "w") as f:
        json.dump(sample_malignant, f, indent=2)

    # Save full held-out test records catalog (public WDBC benchmark samples for interactive explorer/demo)
    public_samples = []
    for pos in range(len(X)):
        public_samples.append({
            "sample_id": f"WDBC-{int(X.index[pos]):03d}",
            "dataset_index": int(X.index[pos]),
            "split": "test" if int(X.index[pos]) in set(X_test.index.tolist()) else "train",
            "true_label": "Malignant" if int(y.iloc[pos]) == 1 else "Benign",
            "features": {k: round(float(v), 6) for k, v in X.iloc[pos].to_dict().items()},
        })
    with open(os.path.join(samples_dir, "wdbc_samples.json"), "w") as f:
        json.dump(public_samples, f)

    print("Saved all model artifacts, evaluation curves, dataset summary, and WDBC sample catalog.")
    return model_metadata


if __name__ == "__main__":
    train_and_evaluate_all()
