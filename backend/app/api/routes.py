import os
import json
from datetime import datetime, timezone
from typing import List, Dict, Any
from fastapi import APIRouter, HTTPException, status

from app.core.config import settings
from app.schemas.prediction import (
    PredictionInput,
    PredictionResponse,
    ModelInfoResponse,
    HealthResponse
)
from app.services.ml_service import ml_service
from app.services.prediction_store import prediction_store
from ml.preprocessing import FEATURE_METADATA, FEATURE_NAMES

router = APIRouter()


@router.get("/health", response_model=HealthResponse, tags=["System"])
def health_check():
    """Returns server and ML model health status."""
    return HealthResponse(
        status="healthy",
        service=settings.PROJECT_NAME,
        version=settings.VERSION,
        model_loaded=ml_service.is_loaded,
        timestamp=datetime.now(timezone.utc).isoformat()
    )


@router.get("/model-info", response_model=ModelInfoResponse, tags=["Model"])
def get_model_info():
    """Returns performance metrics, feature list, and metadata for currently served model."""
    meta = ml_service.metadata
    return ModelInfoResponse(
        model_name=meta.get("model_name", "Unknown"),
        version=meta.get("version", "1.0.0"),
        dataset=meta.get("dataset", "Wisconsin Diagnostic Breast Cancer"),
        feature_count=meta.get("feature_count", len(FEATURE_NAMES)),
        accuracy=meta.get("accuracy", 0.0),
        precision=meta.get("precision", 0.0),
        recall=meta.get("recall", 0.0),
        specificity=meta.get("specificity", 0.0),
        f1=meta.get("f1", 0.0),
        roc_auc=meta.get("roc_auc", 0.0),
        confusion_matrix=meta.get("confusion_matrix", {}),
        training_date=meta.get("training_date", "N/A"),
        top_features=meta.get("top_features", []),
        models_compared=meta.get("models_compared", {}),
        feature_metadata=meta.get("feature_metadata", FEATURE_METADATA)
    )


@router.get("/sample-data", tags=["Data"])
def get_sample_data():
    """Returns preset sample records (Benign and Malignant) for testing/autofilling."""
    benign_path = os.path.join(settings.SAMPLE_DATA_DIR, "sample_benign.json")
    malignant_path = os.path.join(settings.SAMPLE_DATA_DIR, "sample_malignant.json")

    samples: Dict[str, Any] = {
        "benign": {},
        "malignant": {}
    }

    if os.path.exists(benign_path):
        with open(benign_path, "r") as f:
            samples["benign"] = json.load(f)
    else:
        # Fallback to defaults
        samples["benign"] = {k: v["default"] for k, v in FEATURE_METADATA.items()}

    if os.path.exists(malignant_path):
        with open(malignant_path, "r") as f:
            samples["malignant"] = json.load(f)
    else:
        # Generate malignant sample
        samples["malignant"] = {k: v["default"] * 1.4 for k, v in FEATURE_METADATA.items()}

    return {
        "status": "success",
        "samples": samples
    }


@router.post("/predict", response_model=PredictionResponse, tags=["Prediction"])
def make_prediction(input_data: PredictionInput):
    """
    Performs real-time supervised ML inference on input cell nucleus characteristics.
    Returns prediction ('Benign' vs 'Malignant'), probability, risk tier, and feature contributions.
    """
    try:
        result = ml_service.predict(input_data)
        prediction_store.save(result)
        return result
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inference error: {str(e)}"
        )


@router.get("/predictions", response_model=List[Dict[str, Any]], tags=["Prediction History"])
def get_predictions(limit: int = 50):
    """Retrieves list of recently processed predictions."""
    return prediction_store.get_all(limit=limit)


@router.get("/predictions/{prediction_id}", tags=["Prediction History"])
def get_prediction_by_id(prediction_id: str):
    """Retrieves a specific prediction by its ID."""
    record = prediction_store.get_by_id(prediction_id)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Prediction with ID {prediction_id} not found."
        )
    return record


@router.delete("/predictions/{prediction_id}", tags=["Prediction History"])
def delete_prediction(prediction_id: str):
    """Deletes a prediction record from store."""
    success = prediction_store.delete(prediction_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Prediction with ID {prediction_id} not found."
        )
    return {"status": "success", "message": "Prediction deleted successfully"}
