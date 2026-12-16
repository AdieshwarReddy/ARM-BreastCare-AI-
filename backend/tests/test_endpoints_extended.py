import io
import json
import os
import sys
import pytest
from fastapi.testclient import TestClient

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from app.main import app
from app.services.ml_service import ml_service
from app.services.batch_service import sanitize_csv_cell


@pytest.fixture(scope="session", autouse=True)
def setup_model():
    ml_service.load_model()


@pytest.fixture
def client():
    return TestClient(app)


def test_readiness_and_models_registry(client):
    ready = client.get("/api/ready")
    assert ready.status_code == 200
    assert ready.json()["ready"] is True
    assert len(ready.json()["loaded_models"]) == 6

    models_resp = client.get("/api/models")
    assert models_resp.status_code == 200
    data = models_resp.json()
    keys = {m["model_key"] for m in data["models"]}
    assert keys == {
        "extra_trees",
        "pytorch_mlp",
        "svm_rbf",
        "logistic_regression",
        "random_forest",
        "gradient_boosting",
    }


def test_metrics_and_dataset_and_samples_endpoints(client):
    metrics_resp = client.get("/api/metrics")
    assert metrics_resp.status_code == 200
    mdata = metrics_resp.json()
    assert "pytorch_training" in mdata["evaluation"]
    assert len(mdata["evaluation"]["pytorch_training"]["history"]["epoch"]) >= 1

    ds_resp = client.get("/api/dataset")
    assert ds_resp.status_code == 200
    ds = ds_resp.json()
    assert ds["integrity"]["sample_count"] == 569
    assert len(ds["pca_2d"]["points"]) == 569

    samples_resp = client.get("/api/samples?split=test&label=Malignant&limit=5")
    assert samples_resp.status_code == 200
    sdata = samples_resp.json()
    assert len(sdata["samples"]) == 5
    assert all(s["true_label"] == "Malignant" for s in sdata["samples"])


def test_predict_model_selection_and_unsupported_model(client):
    benign = client.get("/api/sample-data").json()["samples"]["benign"]

    for key in ["extra_trees", "pytorch_mlp", "logistic_regression"]:
        resp = client.post(f"/api/predict?model_key={key}&save_history=false", json=benign)
        assert resp.status_code == 200
        body = resp.json()
        assert body["model_key"] == key
        assert body["predicted_benchmark_class"].startswith("Predicted benchmark class:")

    bad = client.post("/api/predict?model_key=nonexistent_model&save_history=false", json=benign)
    assert bad.status_code == 400


def test_explain_endpoint(client):
    malignant = client.get("/api/sample-data").json()["samples"]["malignant"]
    payload = {**malignant, "model_key": "extra_trees", "top_k": 10}
    resp = client.post("/api/explain", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["model_key"] == "extra_trees"
    assert len(data["contributions"]) == 10
    assert len(data["global_permutation_importance"]) > 0


def test_batch_template_and_batch_predict_and_invalid_csv(client):
    tpl = client.get("/api/batch-template")
    assert tpl.status_code == 200
    assert "radius_mean" in tpl.text

    # Valid batch upload
    resp = client.post(
        "/api/batch-predict",
        files={"file": ("sample.csv", tpl.content, "text/csv")},
        data={"model_key": "extra_trees"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["total_rows"] == 5
    assert body["valid_rows"] == 5
    assert body["invalid_rows"] == 0

    # Invalid extension rejected
    bad_ext = client.post(
        "/api/batch-predict",
        files={"file": ("evil.exe", b"abc", "application/octet-stream")},
    )
    assert bad_ext.status_code == 400

    # Missing required columns rejected
    bad_cols = client.post(
        "/api/batch-predict",
        files={"file": ("bad.csv", b"col1,col2\n1,2\n", "text/csv")},
    )
    assert bad_cols.status_code == 400


def test_csv_formula_injection_neutralization():
    assert sanitize_csv_cell("=CMD|'/C calc'!A0").startswith("'=")
    assert sanitize_csv_cell("+1+1").startswith("'+")
    assert sanitize_csv_cell("-2+3").startswith("'-")
    assert sanitize_csv_cell("@SUM(1,1)").startswith("'@")
    assert sanitize_csv_cell("WDBC-001") == "WDBC-001"


def test_report_generation_pdf_and_csv(client):
    benign = client.get("/api/sample-data").json()["samples"]["benign"]
    pred = client.post("/api/predict?save_history=false", json=benign).json()

    pdf_resp = client.post(
        "/api/report",
        json={"report_type": "single", "format": "pdf", "prediction_result": pred},
    )
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert pdf_resp.content[:4] == b"%PDF"

    csv_resp = client.post(
        "/api/report",
        json={"report_type": "single", "format": "csv", "prediction_result": pred},
    )
    assert csv_resp.status_code == 200
    assert "Predicted benchmark class:" in csv_resp.text


def test_admin_metrics_locked_without_key(client, monkeypatch):
    resp = client.get("/api/admin/metrics")
    assert resp.status_code == 403

    from app.core.config import settings
    monkeypatch.setattr(settings, "ADMIN_API_KEY", "test-secret-admin-key")
    bad = client.get("/api/admin/metrics", headers={"X-Admin-Key": "wrong"})
    assert bad.status_code == 403
    ok = client.get("/api/admin/metrics", headers={"X-Admin-Key": "test-secret-admin-key"})
    assert ok.status_code == 200
    assert "request_count" in ok.json()


def test_batch_limits_imputation_and_csv_injection(client):
    tpl = client.get("/api/batch-template").text.splitlines()
    header = tpl[0]
    row1 = tpl[1]

    # 1. Oversized file (> 2 MB) -> 413
    big_bytes = (header + "\n" + (row1 + "\n") * 20000).encode("utf-8")
    assert len(big_bytes) > 2 * 1024 * 1024
    big_resp = client.post(
        "/api/batch-predict",
        files={"file": ("big.csv", big_bytes, "text/csv")},
    )
    assert big_resp.status_code == 413

    # 2. > 500 rows -> 400
    too_many_rows = (header + "\n" + (row1 + "\n") * 505).encode("utf-8")
    rows_resp = client.post(
        "/api/batch-predict",
        files={"file": ("many.csv", too_many_rows, "text/csv")},
    )
    assert rows_resp.status_code == 400

    # 3. Formula injection in sample_id + 1 missing numeric field imputed cleanly
    parts = row1.split(",")
    parts[0] = "=CMD|'/C calc'!A0"
    parts[1] = ""  # missing radius_mean -> imputed by pipeline SimpleImputer
    injected_csv = (header + "\n" + ",".join(parts) + "\n").encode("utf-8")
    inj_resp = client.post(
        "/api/batch-predict",
        files={"file": ("inj.csv", injected_csv, "text/csv")},
    )
    assert inj_resp.status_code == 200
    body = inj_resp.json()
    assert body["valid_rows"] == 1
    assert body["results"][0]["missing_imputed_count"] == 1
    assert "'=CMD" in body["export_csv"]


def test_history_export_and_clear(client):
    benign = client.get("/api/sample-data").json()["samples"]["benign"]
    p = client.post("/api/predict?save_history=true", json=benign)
    assert p.status_code == 200

    exp = client.get("/api/predictions/export")
    assert exp.status_code == 200
    assert "model_score" in exp.text


def test_security_headers_present(client):
    resp = client.get("/health")
    assert resp.headers.get("x-content-type-options") == "nosniff"
    assert resp.headers.get("x-frame-options") == "DENY"
    assert resp.headers.get("referrer-policy") == "strict-origin-when-cross-origin"
