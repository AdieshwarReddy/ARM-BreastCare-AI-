from typing import Dict, Any, List, Optional, Literal
from pydantic import BaseModel, Field, ConfigDict


class FeatureVectorInput(BaseModel):
    # 10 Mean Features
    radius_mean: float = Field(14.13, ge=1.0, le=50.0, description="Mean nuclear radius (image units)")
    texture_mean: float = Field(19.29, ge=1.0, le=60.0, description="Mean gray-scale texture SD")
    perimeter_mean: float = Field(91.97, ge=10.0, le=300.0, description="Mean nuclear perimeter (image units)")
    area_mean: float = Field(654.9, ge=50.0, le=3500.0, description="Mean nuclear area (image units²)")
    smoothness_mean: float = Field(0.096, ge=0.01, le=0.4, description="Mean local radius variation")
    compactness_mean: float = Field(0.104, ge=0.001, le=0.6, description="Mean (perimeter² / area) - 1.0")
    concavity_mean: float = Field(0.089, ge=0.0, le=0.8, description="Mean severity of concave portions")
    concave_points_mean: float = Field(0.049, ge=0.0, le=0.4, description="Mean concave portions count")
    symmetry_mean: float = Field(0.181, ge=0.05, le=0.6, description="Mean nuclear symmetry")
    fractal_dimension_mean: float = Field(0.063, ge=0.01, le=0.2, description="Mean coastline approximation - 1")

    # 10 SE Features
    radius_se: float = Field(0.405, ge=0.01, le=10.0, description="Standard error for radius")
    texture_se: float = Field(1.217, ge=0.01, le=10.0, description="Standard error for texture")
    perimeter_se: float = Field(2.866, ge=0.1, le=40.0, description="Standard error for perimeter")
    area_se: float = Field(40.34, ge=1.0, le=800.0, description="Standard error for area")
    smoothness_se: float = Field(0.007, ge=0.0001, le=0.1, description="Standard error for smoothness")
    compactness_se: float = Field(0.025, ge=0.0001, le=0.3, description="Standard error for compactness")
    concavity_se: float = Field(0.032, ge=0.0, le=0.5, description="Standard error for concavity")
    concave_points_se: float = Field(0.012, ge=0.0, le=0.2, description="Standard error for concave points")
    symmetry_se: float = Field(0.020, ge=0.001, le=0.2, description="Standard error for symmetry")
    fractal_dimension_se: float = Field(0.004, ge=0.0001, le=0.1, description="Standard error for fractal dimension")

    # 10 Worst Features
    radius_worst: float = Field(16.27, ge=1.0, le=60.0, description="Largest/worst radius")
    texture_worst: float = Field(25.68, ge=5.0, le=70.0, description="Largest/worst texture")
    perimeter_worst: float = Field(107.26, ge=15.0, le=400.0, description="Largest/worst perimeter")
    area_worst: float = Field(880.58, ge=50.0, le=5000.0, description="Largest/worst area")
    smoothness_worst: float = Field(0.132, ge=0.01, le=0.5, description="Largest/worst smoothness")
    compactness_worst: float = Field(0.254, ge=0.01, le=1.5, description="Largest/worst compactness")
    concavity_worst: float = Field(0.272, ge=0.0, le=1.5, description="Largest/worst concavity")
    concave_points_worst: float = Field(0.115, ge=0.0, le=0.6, description="Largest/worst concave points")
    symmetry_worst: float = Field(0.290, ge=0.05, le=0.8, description="Largest/worst symmetry")
    fractal_dimension_worst: float = Field(0.084, ge=0.01, le=0.4, description="Largest/worst fractal dimension")


class PredictionInput(FeatureVectorInput):
    model_key: Optional[str] = Field(
        default=None,
        description="Optional model identifier: extra_trees, pytorch_mlp, svm_rbf, logistic_regression, random_forest, gradient_boosting",
    )
    sample_reference: Optional[str] = Field(
        default=None,
        max_length=64,
        description="Optional public WDBC sample identifier (e.g., WDBC-000)",
    )

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "model_key": "pytorch_mlp",
                "sample_reference": "WDBC-000",
                "radius_mean": 17.99,
                "texture_mean": 10.38,
                "perimeter_mean": 122.8,
                "area_mean": 1001.0,
                "smoothness_mean": 0.1184,
                "compactness_mean": 0.2776,
                "concavity_mean": 0.3001,
                "concave_points_mean": 0.1471,
                "symmetry_mean": 0.2419,
                "fractal_dimension_mean": 0.07871,
                "radius_se": 1.095,
                "texture_se": 0.9053,
                "perimeter_se": 8.589,
                "area_se": 153.4,
                "smoothness_se": 0.006399,
                "compactness_se": 0.04904,
                "concavity_se": 0.05373,
                "concave_points_se": 0.01587,
                "symmetry_se": 0.03003,
                "fractal_dimension_se": 0.006193,
                "radius_worst": 25.38,
                "texture_worst": 17.33,
                "perimeter_worst": 184.6,
                "area_worst": 2019.0,
                "smoothness_worst": 0.1622,
                "compactness_worst": 0.6656,
                "concavity_worst": 0.7119,
                "concave_points_worst": 0.2654,
                "symmetry_worst": 0.4601,
                "fractal_dimension_worst": 0.1189,
            }
        }
    )


class FeatureContribution(BaseModel):
    feature: str
    label: str
    value: float
    importance: float  # absolute magnitude for backward compatibility
    contribution: float = 0.0  # signed contribution toward positive (Malignant) class
    direction: str = "increases_malignant"
    unit: str = ""


class PredictionResponse(BaseModel):
    id: str
    prediction: str  # "Benign" or "Malignant"
    predicted_benchmark_class: str  # "Predicted benchmark class: Benign" or "Malignant"
    predicted_class: int  # 0 = Benign, 1 = Malignant
    probability: float  # Uncalibrated/model score for positive class (0..1)
    model_score: float
    score_type: str
    confidence_percent: float
    risk_level: str  # Score band: "LOW", "MODERATE", "HIGH"
    model_key: str
    model_name: str
    model_version: str
    sample_reference: Optional[str] = None
    explanation_method: str
    inference_latency_ms: float
    input_features: Dict[str, float]
    top_contributing_features: List[FeatureContribution]
    benchmark_metrics: Dict[str, Any]
    medical_disclaimer: str
    created_at: str


class ExplainRequest(FeatureVectorInput):
    model_key: Optional[str] = None
    top_k: int = Field(default=15, ge=1, le=30)


class ReportRequest(BaseModel):
    report_type: Literal["single", "batch"] = "single"
    format: Literal["pdf", "csv"] = "pdf"
    prediction_result: Optional[Dict[str, Any]] = None
    batch_result: Optional[Dict[str, Any]] = None


class ModelInfoResponse(BaseModel):
    model_key: str
    model_name: str
    version: str
    dataset: str
    feature_count: int
    accuracy: float
    balanced_accuracy: float = 0.0
    precision: float
    recall: float
    specificity: float
    f1: float
    roc_auc: float
    pr_auc: float = 0.0
    brier_score: float = 0.0
    confusion_matrix: Dict[str, int]
    confidence_intervals_95: Dict[str, List[float]] = {}
    training_date: str
    top_features: List[Dict[str, Any]]
    models_compared: Dict[str, Any]
    models_by_key: Dict[str, Any] = {}
    feature_metadata: Dict[str, Any]
    dataset_integrity: Dict[str, Any] = {}
    split_summary: Dict[str, Any] = {}


class HealthResponse(BaseModel):
    status: str
    service: str
    subtitle: str
    version: str
    model_loaded: bool
    loaded_models_count: int
    active_model_key: str
    timestamp: str
