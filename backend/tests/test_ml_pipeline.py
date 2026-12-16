import sys
import os
import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from ml.preprocessing import (
    FEATURE_NAMES,
    FEATURE_METADATA,
    load_verified_wdbc_dataset,
    build_tabular_preprocessor,
    normalize_input_features,
)
from ml.explain import explain_single_prediction


def test_wdbc_dataset_verification():
    X, y, integrity = load_verified_wdbc_dataset()
    assert X.shape == (569, 30)
    assert list(X.columns) == FEATURE_NAMES
    assert integrity["sample_count"] == 569
    assert integrity["feature_count"] == 30
    assert integrity["benign_count"] == 357
    assert integrity["malignant_count"] == 212
    assert integrity["missing_values"] == 0
    assert integrity["duplicate_records"] == 0
    # Verify explicit encoding: 1 = Malignant (212), 0 = Benign (357)
    assert int((y == 1).sum()) == 212
    assert int((y == 0).sum()) == 357


def test_no_invented_mm_units():
    for fname, meta in FEATURE_METADATA.items():
        assert "mm" not in meta["unit"].lower(), f"Invented mm unit found in {fname}: {meta['unit']}"


def test_leakage_free_preprocessor():
    X, y, _ = load_verified_wdbc_dataset()
    X_train, X_test, _, _ = train_test_split(X, y, test_size=0.20, random_state=42, stratify=y)
    prep = build_tabular_preprocessor()
    X_tr_scaled = prep.fit_transform(X_train)
    X_te_scaled = prep.transform(X_test)
    # Fitted strictly on train -> train standardized mean ~ 0, std ~ 1; test mean != 0 exactly
    assert np.allclose(X_tr_scaled.mean(axis=0), 0.0, atol=1e-6)
    assert not np.allclose(X_te_scaled.mean(axis=0), 0.0, atol=1e-4)


def test_all_six_models_load_and_predict_consistently():
    artifacts_dir = os.path.join(BASE_DIR, "models", "artifacts")
    X, y, _ = load_verified_wdbc_dataset()
    _, X_test, _, y_test = train_test_split(X, y, test_size=0.20, random_state=42, stratify=y)

    expected_keys = [
        "extra_trees",
        "pytorch_mlp",
        "svm_rbf",
        "logistic_regression",
        "random_forest",
        "gradient_boosting",
    ]
    sample_df = X_test.iloc[[0]]

    for key in expected_keys:
        path = os.path.join(artifacts_dir, f"{key}.pkl")
        assert os.path.exists(path), f"Missing model artifact: {path}"
        pipe = joblib.load(path)
        probs1 = pipe.predict_proba(sample_df)
        probs2 = pipe.predict_proba(sample_df)
        assert probs1.shape == (1, 2)
        assert np.allclose(probs1, probs2, atol=1e-6)
        assert 0.0 <= probs1[0, 1] <= 1.0
        # Held-out accuracy sanity check (>90%)
        acc = float((pipe.predict(X_test) == y_test).mean())
        assert acc >= 0.90, f"Model {key} accuracy dropped unexpectedly: {acc}"


def test_pytorch_checkpoint_and_numpy_fallback_parity():
    artifacts_dir = os.path.join(BASE_DIR, "models", "artifacts")
    pt_path = os.path.join(artifacts_dir, "pytorch_mlp.pt")
    npz_path = os.path.join(artifacts_dir, "pytorch_mlp_weights.npz")
    assert os.path.exists(pt_path)
    assert os.path.exists(npz_path)

    pipe = joblib.load(os.path.join(artifacts_dir, "pytorch_mlp.pkl"))
    X, _, _ = load_verified_wdbc_dataset()
    X_sample = X.iloc[:10]
    X_scaled = pipe.named_steps["preprocessor"].transform(X_sample)
    clf = pipe.named_steps["classifier"]

    torch_probs = clf.predict_proba(X_scaled)[:, 1]
    numpy_probs = clf._forward_numpy(X_scaled)
    assert np.allclose(torch_probs, numpy_probs, atol=1e-5)


def test_explainability_completeness_across_models():
    artifacts_dir = os.path.join(BASE_DIR, "models", "artifacts")
    X, _, _ = load_verified_wdbc_dataset()
    sample = normalize_input_features(X.iloc[0].to_dict())

    for key in ["extra_trees", "pytorch_mlp", "svm_rbf", "logistic_regression", "random_forest", "gradient_boosting"]:
        pipe = joblib.load(os.path.join(artifacts_dir, f"{key}.pkl"))
        exp = explain_single_prediction(pipe, key, key, sample, top_k=30)
        assert len(exp["contributions"]) == 30
        assert abs(exp["attribution_sum"] - exp["predicted_score"]) < 0.02
        assert "not establish biological or medical causation" in exp["causality_disclaimer"]
