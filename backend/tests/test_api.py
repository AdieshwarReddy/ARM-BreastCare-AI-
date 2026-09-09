import sys
import os
import pytest
from fastapi.testclient import TestClient

# Add backend directory to sys.path
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from app.main import app
from app.services.ml_service import ml_service


@pytest.fixture(scope="session", autouse=True)
def setup_model():
    """Ensure ML model is loaded before running tests."""
    ml_service.load_model()


@pytest.fixture
def client():
    return TestClient(app)


def test_health_check(client):
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "version" in data
    assert "timestamp" in data
    assert data["model_loaded"] is True


def test_model_info(client):
    response = client.get("/api/model-info")
    assert response.status_code == 200
    data = response.json()
    assert "model_name" in data
    assert data["feature_count"] == 30
    assert "accuracy" in data
    assert "recall" in data
    assert "precision" in data
    assert "roc_auc" in data
    assert "models_compared" in data
    assert "feature_metadata" in data
    assert len(data["top_features"]) > 0


def test_sample_data(client):
    response = client.get("/api/sample-data")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert "benign" in data["samples"]
    assert "malignant" in data["samples"]
    assert "radius_mean" in data["samples"]["benign"]


def test_predict_benign_sample(client):
    sample_resp = client.get("/api/sample-data")
    benign_sample = sample_resp.json()["samples"]["benign"]

    response = client.post("/api/predict", json=benign_sample)
    assert response.status_code == 200
    data = response.json()
    assert data["prediction"] in ["Benign", "Malignant"]
    assert data["predicted_class"] in [0, 1]
    assert 0.0 <= data["probability"] <= 1.0
    assert data["risk_level"] in ["LOW", "MODERATE", "HIGH"]
    assert len(data["top_contributing_features"]) > 0
    assert "academic AI/ML demonstration" in data["medical_disclaimer"]


def test_predict_malignant_sample(client):
    sample_resp = client.get("/api/sample-data")
    malignant_sample = sample_resp.json()["samples"]["malignant"]

    response = client.post("/api/predict", json=malignant_sample)
    assert response.status_code == 200
    data = response.json()
    assert data["prediction"] in ["Benign", "Malignant"]
    assert 0.0 <= data["probability"] <= 1.0
    assert data["risk_level"] in ["LOW", "MODERATE", "HIGH"]


def test_predict_invalid_bounds(client):
    """Radius mean < 1.0 should fail validation with 422 Unprocessable Entity."""
    invalid_data = {"radius_mean": -10.0}
    response = client.post("/api/predict", json=invalid_data)
    assert response.status_code == 422


def test_predict_malformed_input(client):
    """String value where float expected should fail validation."""
    invalid_data = {"radius_mean": "not-a-number"}
    response = client.post("/api/predict", json=invalid_data)
    assert response.status_code == 422


def test_predictions_store_crud(client):
    # 1. Make a prediction
    sample_resp = client.get("/api/sample-data")
    sample = sample_resp.json()["samples"]["benign"]
    pred_resp = client.post("/api/predict", json=sample)
    pred_data = pred_resp.json()
    pred_id = pred_data["id"]

    # 2. Get all predictions
    list_resp = client.get("/api/predictions")
    assert list_resp.status_code == 200
    assert any(p["id"] == pred_id for p in list_resp.json())

    # 3. Get by ID
    get_resp = client.get(f"/api/predictions/{pred_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["id"] == pred_id

    # 4. Delete
    del_resp = client.delete(f"/api/predictions/{pred_id}")
    assert del_resp.status_code == 200

    # 5. Verify deleted
    get_after_del = client.get(f"/api/predictions/{pred_id}")
    assert get_after_del.status_code == 404
