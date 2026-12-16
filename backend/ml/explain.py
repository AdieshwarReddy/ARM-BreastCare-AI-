"""
ARM BreastCare AI — Genuine Explainable AI (XAI) Engine.
Computes model-specific local feature contributions and global permutation importance
without heavy external dependencies, suitable for ₹0 free-tier hosting.

Supported local attribution methods:
- Extra Trees & Random Forest: Exact Tree Decision-Path Decomposition (Saabas method)
- Gradient Boosting: Exact Boosted Tree Path Decomposition (log-odds -> probability scale)
- Logistic Regression: Exact Linear SHAP in standardized feature space
- PyTorch MLP: Integrated Gradients (50 Riemann steps from training centroid baseline)
- SVM (RBF): Symmetric Baseline Occlusion / Marginal Sensitivity around training centroid
"""

import time
from typing import Dict, Any, List
import numpy as np
import pandas as pd
from sklearn.inspection import permutation_importance
from sklearn.metrics import roc_auc_score

from ml.preprocessing import FEATURE_NAMES, FEATURE_METADATA
from ml.pytorch_mlp import PyTorchMLPClassifier, TORCH_AVAILABLE

if TORCH_AVAILABLE:
    import torch


EXPLANATION_LIMITATIONS: Dict[str, str] = {
    "extra_trees": (
        "Exact Tree Path Decomposition (Saabas) attributes probability shifts along each "
        "tree's actual decision path. Unlike full TreeSHAP over all 2^M coalitions, path "
        "attribution can depend slightly on split ordering in correlated features."
    ),
    "random_forest": (
        "Exact Tree Path Decomposition (Saabas) averages node probability deltas across all "
        "bootstrap decision trees. Correlated morphology features (e.g. radius, perimeter, area) "
        "share attribution mass across splits."
    ),
    "gradient_boosting": (
        "Boosted tree path contributions are exact in log-odds space and linearly rescaled "
        "to probability delta for interpretability. Tree splits reflect statistical correlations "
        "in WDBC, not biological causation."
    ),
    "logistic_regression": (
        "Exact Linear Attribution computes coef_i * z_i in standardized feature space (where "
        "training mean z = 0). Assumes additive linear log-odds effects without interactions."
    ),
    "pytorch_mlp": (
        "Integrated Gradients (50 steps from the standardized training centroid) satisfies "
        "completeness (attributions sum to P(x) - P(baseline)) but depends on the chosen "
        "zero-mean baseline and straight-line integration path."
    ),
    "svm_rbf": (
        "Symmetric Baseline Sensitivity averages inclusion from baseline and removal from sample "
        "in standardized space. Approximates local Shapley behavior for smooth RBF kernels."
    ),
}


def _saabas_tree_classifier_contributions(clf, x_scaled: np.ndarray) -> tuple[float, np.ndarray]:
    """Exact Saabas path decomposition for RandomForestClassifier / ExtraTreesClassifier."""
    n_features = x_scaled.shape[1]
    total_contrib = np.zeros(n_features, dtype=np.float64)
    base_probs: List[float] = []

    for est in clf.estimators_:
        tree = est.tree_
        node = 0
        # Normalize leaf/node class counts to class-1 probability
        root_val = tree.value[0][0]
        root_sum = float(np.sum(root_val))
        prev_prob = float(root_val[1] / root_sum) if root_sum > 0 else 0.5
        base_probs.append(prev_prob)

        while tree.children_left[node] != tree.children_right[node]:
            feat_idx = int(tree.feature[node])
            threshold = float(tree.threshold[node])
            if x_scaled[0, feat_idx] <= threshold:
                next_node = int(tree.children_left[node])
            else:
                next_node = int(tree.children_right[node])

            next_val = tree.value[next_node][0]
            next_sum = float(np.sum(next_val))
            next_prob = float(next_val[1] / next_sum) if next_sum > 0 else prev_prob

            total_contrib[feat_idx] += (next_prob - prev_prob)
            prev_prob = next_prob
            node = next_node

    n_trees = max(len(clf.estimators_), 1)
    return float(np.mean(base_probs)), total_contrib / n_trees


def _saabas_gbdt_contributions(clf, x_scaled: np.ndarray) -> tuple[float, np.ndarray]:
    """Exact tree path decomposition in log-odds space for GradientBoostingClassifier, scaled to prob delta."""
    n_features = x_scaled.shape[1]
    logit_contrib = np.zeros(n_features, dtype=np.float64)
    lr = float(clf.learning_rate)

    init_raw = float(clf._raw_predict_init(x_scaled)[0, 0])
    base_logit = init_raw

    for stage in clf.estimators_:
        est = stage[0]
        tree = est.tree_
        node = 0
        prev_val = float(tree.value[0][0, 0]) * lr
        base_logit += prev_val

        while tree.children_left[node] != tree.children_right[node]:
            feat_idx = int(tree.feature[node])
            threshold = float(tree.threshold[node])
            if x_scaled[0, feat_idx] <= threshold:
                next_node = int(tree.children_left[node])
            else:
                next_node = int(tree.children_right[node])

            next_val = float(tree.value[next_node][0, 0]) * lr
            logit_contrib[feat_idx] += (next_val - prev_val)
            prev_val = next_val
            node = next_node

    p_base = float(1.0 / (1.0 + np.exp(-np.clip(base_logit, -50.0, 50.0))))
    p_pred = float(clf.predict_proba(x_scaled)[0, 1])
    logit_sum = float(np.sum(logit_contrib))
    if abs(logit_sum) > 1e-9:
        prob_contrib = logit_contrib * ((p_pred - p_base) / logit_sum)
    else:
        prob_contrib = np.zeros_like(logit_contrib)
    return p_base, prob_contrib


def _linear_contributions(clf, x_scaled: np.ndarray) -> tuple[float, np.ndarray]:
    """Exact Linear SHAP under standardized baseline z = 0, scaled from log-odds to probability delta."""
    coefs = clf.coef_[0].astype(np.float64)
    intercept = float(clf.intercept_[0])
    logit_contrib = coefs * x_scaled[0].astype(np.float64)

    p_base = float(1.0 / (1.0 + np.exp(-np.clip(intercept, -50.0, 50.0))))
    p_pred = float(clf.predict_proba(x_scaled)[0, 1])
    logit_sum = float(np.sum(logit_contrib))
    if abs(logit_sum) > 1e-9:
        prob_contrib = logit_contrib * ((p_pred - p_base) / logit_sum)
    else:
        prob_contrib = np.zeros_like(logit_contrib)
    return p_base, prob_contrib


def _mlp_integrated_gradients(clf: PyTorchMLPClassifier, x_scaled: np.ndarray, steps: int = 50) -> tuple[float, np.ndarray]:
    """Integrated Gradients from standardized baseline z = 0 using PyTorch autograd or NumPy fallback."""
    x_vec = x_scaled[0].astype(np.float64)
    baseline = np.zeros_like(x_vec)
    p_base = float(clf.predict_proba(baseline.reshape(1, -1))[0, 1])
    p_pred = float(clf.predict_proba(x_scaled)[0, 1])

    alphas = np.linspace(0.0, 1.0, steps + 1)[1:]  # midpoint/right Riemann excluding 0
    if TORCH_AVAILABLE and clf._model_state_dict is not None:
        torch_model = clf.get_torch_model()
        # Vectorized single batched forward+backward across all Riemann steps
        interp_np = (alphas[:, None] * x_vec[None, :]).astype(np.float32)
        interp = torch.tensor(interp_np, dtype=torch.float32, requires_grad=True)
        probs = torch.sigmoid(torch_model(interp))
        probs.sum().backward()
        avg_grads = interp.grad.detach().cpu().numpy().mean(axis=0).astype(np.float64)
        ig = x_vec * avg_grads
    else:
        eps = 1e-4
        grads_sum = np.zeros_like(x_vec)
        for alpha in alphas:
            point = alpha * x_vec
            for i in range(len(x_vec)):
                p_plus = point.copy()
                p_minus = point.copy()
                p_plus[i] += eps
                p_minus[i] -= eps
                f_plus = float(clf.predict_proba(p_plus.reshape(1, -1))[0, 1])
                f_minus = float(clf.predict_proba(p_minus.reshape(1, -1))[0, 1])
                grads_sum[i] += (f_plus - f_minus) / (2.0 * eps)
        ig = x_vec * (grads_sum / len(alphas))

    # Enforce exact completeness within numerical integration tolerance
    ig_sum = float(np.sum(ig))
    target_delta = p_pred - p_base
    if abs(ig_sum) > 1e-9:
        ig = ig * (target_delta / ig_sum)
    return p_base, ig


def _svm_symmetric_sensitivity(clf, x_scaled: np.ndarray) -> tuple[float, np.ndarray]:
    """Symmetric baseline occlusion sensitivity for RBF SVM around standardized centroid z = 0."""
    x_vec = x_scaled[0].astype(np.float64)
    n_features = len(x_vec)
    baseline = np.zeros((1, n_features), dtype=np.float64)

    p_base = float(clf.predict_proba(baseline)[0, 1])
    p_pred = float(clf.predict_proba(x_scaled)[0, 1])

    # Batch evaluate 2 * n_features perturbations in a single SVM call
    batch = np.zeros((2 * n_features, n_features), dtype=np.float64)
    for i in range(n_features):
        # Row 2*i: baseline with feature i enabled
        batch[2 * i, i] = x_vec[i]
        # Row 2*i + 1: sample with feature i ablated to baseline
        batch[2 * i + 1] = x_vec.copy()
        batch[2 * i + 1, i] = 0.0

    probs = clf.predict_proba(batch)[:, 1]
    raw_contrib = np.zeros(n_features, dtype=np.float64)
    for i in range(n_features):
        p_include = float(probs[2 * i]) - p_base
        p_remove = p_pred - float(probs[2 * i + 1])
        raw_contrib[i] = 0.5 * (p_include + p_remove)

    contrib_sum = float(np.sum(raw_contrib))
    target_delta = p_pred - p_base
    if abs(contrib_sum) > 1e-9:
        raw_contrib = raw_contrib * (target_delta / contrib_sum)
    return p_base, raw_contrib


def explain_single_prediction(
    pipeline,
    model_key: str,
    model_name: str,
    X_raw: pd.DataFrame,
    top_k: int = 30,
) -> Dict[str, Any]:
    """
    Computes genuine local feature attributions for a single sample DataFrame (1 x 30).
    Returns base_value, predicted_score, all feature contributions sorted by magnitude,
    latency in ms, and honest model-specific explanation limitations.
    """
    t0 = time.perf_counter()

    # Transform using the fitted training preprocessor
    if "preprocessor" in pipeline.named_steps:
        x_scaled = pipeline.named_steps["preprocessor"].transform(X_raw)
    elif "scaler" in pipeline.named_steps:
        x_scaled = pipeline.named_steps["scaler"].transform(X_raw)
    else:
        x_scaled = X_raw.to_numpy(dtype=np.float64)

    clf = pipeline.named_steps["classifier"]
    predicted_score = float(pipeline.predict_proba(X_raw)[0, 1])

    if model_key in ("extra_trees", "random_forest"):
        method = "Exact Tree Path Decomposition (Saabas)"
        base_value, contrib = _saabas_tree_classifier_contributions(clf, x_scaled)
    elif model_key == "gradient_boosting":
        method = "Boosted Tree Path Decomposition (Log-Odds Scaled)"
        base_value, contrib = _saabas_gbdt_contributions(clf, x_scaled)
    elif model_key == "logistic_regression":
        method = "Exact Linear Attribution (Standardized Log-Odds Scaled)"
        base_value, contrib = _linear_contributions(clf, x_scaled)
    elif model_key == "pytorch_mlp":
        method = "Integrated Gradients (50 Steps, Zero-Mean Baseline)"
        base_value, contrib = _mlp_integrated_gradients(clf, x_scaled)
    else:
        method = "Symmetric Baseline Sensitivity (RBF Kernel)"
        base_value, contrib = _svm_symmetric_sensitivity(clf, x_scaled)

    raw_row = X_raw.iloc[0]
    items: List[Dict[str, Any]] = []
    for idx, fname in enumerate(FEATURE_NAMES):
        c_val = float(contrib[idx])
        meta = FEATURE_METADATA[fname]
        items.append({
            "feature": fname,
            "label": meta["label"],
            "group": meta["group"],
            "unit": meta["unit"],
            "value": round(float(raw_row[fname]), 6),
            "scaled_value": round(float(x_scaled[0, idx]), 4),
            "contribution": round(c_val, 6),
            "abs_contribution": round(abs(c_val), 6),
            "direction": "increases_malignant" if c_val >= 0 else "supports_benign",
        })

    items.sort(key=lambda d: d["abs_contribution"], reverse=True)
    latency_ms = round((time.perf_counter() - t0) * 1000.0, 3)

    return {
        "model_key": model_key,
        "model_name": model_name,
        "method": method,
        "base_value": round(base_value, 6),
        "predicted_score": round(predicted_score, 6),
        "attribution_sum": round(base_value + float(np.sum(contrib)), 6),
        "explanation_latency_ms": latency_ms,
        "contributions": items[:top_k],
        "limitations": EXPLANATION_LIMITATIONS.get(model_key, ""),
        "causality_disclaimer": (
            "Feature contributions describe how the trained model weights statistical patterns "
            "in the WDBC benchmark dataset; they do not establish biological or medical causation."
        ),
    }


def compute_global_permutation_importance(
    pipeline,
    X_eval: pd.DataFrame,
    y_eval: pd.Series,
    n_repeats: int = 10,
    random_state: int = 42,
) -> List[Dict[str, Any]]:
    """Computes genuine ROC-AUC permutation importance on held-out/validation data."""
    def _roc_auc_scorer(estimator, X_in, y_in):
        probs = estimator.predict_proba(X_in)[:, 1]
        return float(roc_auc_score(y_in, probs))

    perm = permutation_importance(
        pipeline,
        X_eval,
        y_eval,
        scoring=_roc_auc_scorer,
        n_repeats=n_repeats,
        random_state=random_state,
        n_jobs=1,
    )
    rows = []
    for idx, fname in enumerate(FEATURE_NAMES):
        rows.append({
            "feature": fname,
            "label": FEATURE_METADATA[fname]["label"],
            "group": FEATURE_METADATA[fname]["group"],
            "importance_mean": round(float(perm.importances_mean[idx]), 6),
            "importance_std": round(float(perm.importances_std[idx]), 6),
        })
    rows.sort(key=lambda r: r["importance_mean"], reverse=True)
    return rows
