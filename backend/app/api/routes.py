import os
import json
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Header, Query, Request, status
from fastapi.responses import Response

from app.core.config import settings
from app.core.limiter import limiter
from app.schemas.prediction import (
    PredictionInput,
    PredictionResponse,
    ModelInfoResponse,
    HealthResponse,
    ExplainRequest,
    ReportRequest,
)
from app.services.ml_service import ml_service
from app.services.batch_service import (
    get_batch_template_csv,
    process_batch_csv,
    build_safe_csv,
)
from app.services.report_service import generate_research_pdf, generate_single_csv_report
from app.services.metrics_service import metrics_service
from app.services.prediction_store import prediction_store
from ml.preprocessing import FEATURE_METADATA, FEATURE_NAMES

router = APIRouter()


@router.get("/health", response_model=HealthResponse, tags=["System"])
def health_check():
    """Returns server and ML model registry health status."""
    return HealthResponse(
        status="healthy" if ml_service.is_loaded else "degraded",
        service=settings.PROJECT_NAME,
        subtitle=settings.PROJECT_SUBTITLE,
        version=settings.VERSION,
        model_loaded=ml_service.is_loaded,
        loaded_models_count=len(ml_service.available_model_keys),
        active_model_key=ml_service.active_model_key,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


@router.get("/ready", tags=["System"])
def readiness_check():
    """Readiness probe verifying all ML artifacts and dataset summaries are initialized."""
    if not ml_service.is_loaded or len(ml_service.available_model_keys) < 6:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model registry is not fully initialized.",
        )
    return {
        "ready": True,
        "loaded_models": ml_service.available_model_keys,
        "active_model_key": ml_service.active_model_key,
        "version": settings.VERSION,
    }


@router.get("/models", tags=["Model"])
def list_models():
    """Returns all 6 trained research models, hyperparameters, CV scores, test metrics, latency, and artifact size."""
    comparison = ml_service.comparison
    active_key = ml_service.active_model_key
    items = []
    for key, details in comparison.items():
        entry = dict(details)
        entry["is_active_default"] = key == active_key
        items.append(entry)
    return {
        "active_model_key": active_key,
        "version": ml_service.metadata.get("version", settings.VERSION),
        "models": items,
    }


@router.get("/model/info", response_model=ModelInfoResponse, tags=["Model"])
@router.get("/model-info", response_model=ModelInfoResponse, tags=["Model"], include_in_schema=False)
def get_model_info():
    """Returns performance metrics, feature metadata, and benchmark comparison for the active model."""
    meta = ml_service.metadata
    return ModelInfoResponse(
        model_key=meta.get("model_key", ml_service.active_model_key),
        model_name=meta.get("model_name", "Unknown"),
        version=meta.get("version", settings.VERSION),
        dataset=meta.get("dataset", "Wisconsin Diagnostic Breast Cancer (WDBC)"),
        feature_count=meta.get("feature_count", len(FEATURE_NAMES)),
        accuracy=meta.get("accuracy", 0.0),
        balanced_accuracy=meta.get("balanced_accuracy", 0.0),
        precision=meta.get("precision", 0.0),
        recall=meta.get("recall", 0.0),
        specificity=meta.get("specificity", 0.0),
        f1=meta.get("f1", 0.0),
        roc_auc=meta.get("roc_auc", 0.0),
        pr_auc=meta.get("pr_auc", 0.0),
        brier_score=meta.get("brier_score", 0.0),
        confusion_matrix=meta.get("confusion_matrix", {}),
        confidence_intervals_95=meta.get("confidence_intervals_95", {}),
        training_date=meta.get("training_date", "N/A"),
        top_features=meta.get("top_features", []),
        models_compared=meta.get("models_compared", {}),
        models_by_key=meta.get("models_by_key", {}),
        feature_metadata=meta.get("feature_metadata", FEATURE_METADATA),
        dataset_integrity=meta.get("dataset_integrity", {}),
        split_summary=meta.get("split_summary", {}),
    )


@router.get("/metrics", tags=["Model"])
def get_evaluation_metrics():
    """Returns full ROC curves, PR curves, calibration curves, error analysis, and PyTorch epoch history."""
    return {
        "metadata": ml_service.metadata,
        "comparison": ml_service.comparison,
        "evaluation": ml_service.evaluation,
    }


@router.get("/dataset", tags=["Data"])
def get_dataset_explorer():
    """Returns verified WDBC dataset statistics, feature distributions, correlation matrix, and 2D PCA projection."""
    return ml_service.dataset_summary


@router.get("/samples", tags=["Data"])
def get_public_samples(
    split: str = Query("all", pattern="^(all|train|test)$"),
    label: str = Query("all", pattern="^(all|Benign|Malignant)$"),
    limit: int = Query(50, ge=1, le=569),
    offset: int = Query(0, ge=0),
):
    """Returns paginated public WDBC research samples for interactive inspection and demo autofill."""
    all_samples = ml_service.wdbc_samples
    filtered = [
        s
        for s in all_samples
        if (split == "all" or s["split"] == split)
        and (label == "all" or s["true_label"] == label)
    ]
    return {
        "total": len(filtered),
        "limit": limit,
        "offset": offset,
        "samples": filtered[offset : offset + limit],
    }


@router.get("/sample-data", tags=["Data"])
def get_sample_data():
    """Returns preset Benign and Malignant held-out test records from WDBC."""
    benign_path = os.path.join(settings.SAMPLE_DATA_DIR, "sample_benign.json")
    malignant_path = os.path.join(settings.SAMPLE_DATA_DIR, "sample_malignant.json")

    samples: Dict[str, Any] = {"benign": {}, "malignant": {}}
    if os.path.exists(benign_path):
        with open(benign_path, "r") as f:
            samples["benign"] = json.load(f)
    else:
        samples["benign"] = {k: v["default"] for k, v in FEATURE_METADATA.items()}

    if os.path.exists(malignant_path):
        with open(malignant_path, "r") as f:
            samples["malignant"] = json.load(f)
    else:
        samples["malignant"] = {k: v["default"] for k, v in FEATURE_METADATA.items()}

    return {"status": "success", "samples": samples}


@router.post("/predict", response_model=PredictionResponse, tags=["Prediction"])
@limiter.limit("60/minute")
def make_prediction(
    request: Request,
    input_data: PredictionInput,
    model_key: Optional[str] = Query(default=None, description="Optional override model key"),
    save_history: bool = Query(default=True, description="Save to local anonymous SQLite log"),
):
    """
    Runs real-time classification on 30 FNA morphology features using the selected model.
    Returns research class label, model score, genuine local feature attributions, and disclaimer.
    """
    try:
        result = ml_service.predict(input_data, model_key_override=model_key)
        if save_history:
            prediction_store.save(result)
        return result
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inference error: {str(exc)}",
        )


@router.post("/explain", tags=["Explainability"])
@limiter.limit("60/minute")
def explain_prediction(request: Request, payload: ExplainRequest):
    """Computes genuine local feature attributions and global permutation importance for a sample."""
    try:
        raw_dict = {fname: getattr(payload, fname) for fname in FEATURE_NAMES}
        return ml_service.explain(raw_dict, model_key=payload.model_key, top_k=payload.top_k)
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Explainability error: {str(exc)}",
        )


@router.get("/batch-template", tags=["Batch Classification"])
def download_batch_template():
    """Downloads a 5-row public WDBC CSV template for batch research classification."""
    csv_text = get_batch_template_csv()
    return Response(
        content=csv_text,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="arm_breastcare_wdbc_template.csv"'},
    )


@router.post("/batch-predict", tags=["Batch Classification"])
@limiter.limit("20/minute")
async def batch_predict(
    request: Request,
    file: UploadFile = File(...),
    model_key: Optional[str] = Form(default=None),
):
    """
    Validates an uploaded CSV file (<= 2 MB, <= 500 rows, strict 30-feature schema),
    runs batch classification in-memory without retaining uploaded files, and returns
    per-row results plus CSV-injection-safe export content.
    """
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing filename.")

    allowed_mimes = {"text/csv", "application/csv", "application/vnd.ms-excel", "text/plain", "application/octet-stream", ""}
    if (file.content_type or "").lower() not in allowed_mimes:
        raise HTTPException(status_code=400, detail=f"Unsupported MIME type: {file.content_type}")

    raw_bytes = await file.read(settings.MAX_CSV_UPLOAD_BYTES + 1)
    if len(raw_bytes) > settings.MAX_CSV_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Uploaded file exceeds maximum limit of {settings.MAX_CSV_UPLOAD_BYTES // (1024 * 1024)} MB.",
        )

    try:
        return process_batch_csv(raw_bytes, file.filename, model_key=model_key)
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Batch processing error: {str(exc)}",
        )


@router.post("/report", tags=["Reports"])
@limiter.limit("30/minute")
def generate_report(request: Request, payload: ReportRequest):
    """Generates downloadable educational PDF (ReportLab) or sanitized CSV research reports."""
    try:
        if payload.format == "csv":
            if payload.report_type == "single" and payload.prediction_result:
                csv_text = generate_single_csv_report(payload.prediction_result)
                return Response(
                    content=csv_text,
                    media_type="text/csv; charset=utf-8",
                    headers={"Content-Disposition": 'attachment; filename="arm_breastcare_research_report.csv"'},
                )
            elif payload.report_type == "batch" and payload.batch_result and payload.batch_result.get("export_csv"):
                return Response(
                    content=payload.batch_result["export_csv"],
                    media_type="text/csv; charset=utf-8",
                    headers={"Content-Disposition": 'attachment; filename="arm_breastcare_batch_results.csv"'},
                )
            raise ValueError("Missing prediction_result or batch_result for CSV report.")

        pdf_bytes, report_id = generate_research_pdf(
            report_type=payload.report_type,
            prediction_result=payload.prediction_result,
            batch_result=payload.batch_result,
        )
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{report_id}.pdf"'},
        )
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Report generation error: {str(exc)}")


@router.get("/predictions", response_model=List[Dict[str, Any]], tags=["Prediction History"])
def get_predictions(
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    prediction: Optional[str] = Query(default=None),
    model: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort: str = Query("newest", pattern="^(newest|oldest|score_desc|score_asc)$"),
):
    """Retrieves stored local research experiment records with search, filtering, sorting, and pagination."""
    return prediction_store.get_all(
        limit=limit,
        offset=offset,
        prediction_filter=prediction,
        model_filter=model,
        search=search,
        sort=sort,
    )


@router.get("/predictions/export", tags=["Prediction History"])
def export_predictions_csv():
    """Exports local prediction history as a formula-injection-safe CSV."""
    rows_data = prediction_store.get_all(limit=500)
    headers = [
        "id",
        "created_at",
        "sample_reference",
        "model_name",
        "model_version",
        "prediction",
        "model_score",
        "score_band",
    ]
    rows = [
        [
            r.get("id"),
            r.get("created_at"),
            r.get("sample_reference") or "",
            r.get("model_name"),
            r.get("model_version"),
            r.get("prediction"),
            r.get("probability"),
            r.get("risk_level"),
        ]
        for r in rows_data
    ]
    return Response(
        content=build_safe_csv(headers, rows),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="arm_breastcare_history.csv"'},
    )


@router.get("/predictions/{prediction_id}", tags=["Prediction History"])
def get_prediction_by_id(prediction_id: str):
    record = prediction_store.get_by_id(prediction_id)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Prediction with ID {prediction_id} not found.",
        )
    return record


@router.delete("/predictions/{prediction_id}", tags=["Prediction History"])
def delete_prediction(prediction_id: str):
    success = prediction_store.delete(prediction_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Prediction with ID {prediction_id} not found.",
        )
    return {"status": "success", "message": "Prediction deleted successfully"}


@router.delete("/predictions", tags=["Prediction History"])
def delete_all_predictions():
    deleted_count = prediction_store.delete_all()
    return {"status": "success", "deleted_count": deleted_count}


@router.get("/admin/metrics", tags=["Admin"])
def get_admin_metrics(x_admin_key: Optional[str] = Header(default=None)):
    """Protected runtime telemetry endpoint. Requires ADMIN_API_KEY configuration and matching X-Admin-Key header."""
    if not settings.ADMIN_API_KEY or not x_admin_key or x_admin_key != settings.ADMIN_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator authorization required.",
        )
    return metrics_service.snapshot(
        model_loaded=ml_service.is_loaded,
        model_version=ml_service.metadata.get("version", settings.VERSION),
        active_model=ml_service.active_model_key,
    )
