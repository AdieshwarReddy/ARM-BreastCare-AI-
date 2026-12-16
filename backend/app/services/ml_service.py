import os
import json
import uuid
import time
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
import joblib
import numpy as np

from app.core.config import settings
from app.schemas.prediction import PredictionInput, PredictionResponse, FeatureContribution
from ml.preprocessing import FEATURE_NAMES, FEATURE_METADATA, normalize_input_features
from ml.explain import explain_single_prediction


RESEARCH_DISCLAIMER = (
    "EDUCATIONAL & RESEARCH OUTPUT ONLY: ARM BreastCare AI is an academic AI/ML demonstration "
    "trained on the 1995 Wisconsin Diagnostic Breast Cancer (WDBC) dataset. Outputs are research "
    "model scores and are NOT clinically validated. Do not use for screening, diagnosis, or treatment."
)


class MLService:
    _instance = None

    def __init__(self):
        self._pipelines: Dict[str, Any] = {}
        self._metadata: Optional[Dict[str, Any]] = None
        self._comparison: Dict[str, Any] = {}
        self._evaluation: Dict[str, Any] = {}
        self._dataset_summary: Dict[str, Any] = {}
        self._wdbc_samples: List[Dict[str, Any]] = []
        self._active_key: str = "pytorch_mlp"
        self._loaded: bool = False

    @classmethod
    def get_instance(cls) -> "MLService":
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def load_model(self, force: bool = False) -> None:
        """Loads all 6 serialized model pipelines and verification artifacts once."""
        if self._loaded and not force:
            return

        if not os.path.exists(settings.METADATA_PATH):
            print("[MLService] Model artifacts missing; running reproducible training pipeline...")
            from ml.train import train_and_evaluate_all
            train_and_evaluate_all()

        with open(settings.METADATA_PATH, "r") as f:
            self._metadata = json.load(f)

        self._active_key = self._metadata.get("model_key", "pytorch_mlp")

        if os.path.exists(settings.COMPARISON_PATH):
            with open(settings.COMPARISON_PATH, "r") as f:
                self._comparison = json.load(f)

        if os.path.exists(settings.EVALUATION_PATH):
            with open(settings.EVALUATION_PATH, "r") as f:
                self._evaluation = json.load(f)

        if os.path.exists(settings.DATASET_SUMMARY_PATH):
            with open(settings.DATASET_SUMMARY_PATH, "r") as f:
                self._dataset_summary = json.load(f)

        samples_catalog_path = os.path.join(settings.SAMPLE_DATA_DIR, "wdbc_samples.json")
        if os.path.exists(samples_catalog_path):
            with open(samples_catalog_path, "r") as f:
                self._wdbc_samples = json.load(f)

        loaded_pipelines: Dict[str, Any] = {}
        for key in self._comparison.keys():
            artifact_path = os.path.join(settings.ARTIFACTS_DIR, f"{key}.pkl")
            if os.path.exists(artifact_path):
                loaded_pipelines[key] = joblib.load(artifact_path)

        if not loaded_pipelines and os.path.exists(settings.MODEL_PATH):
            loaded_pipelines[self._active_key] = joblib.load(settings.MODEL_PATH)

        self._pipelines = loaded_pipelines
        self._loaded = len(self._pipelines) > 0 and self._metadata is not None
        print(
            f"[MLService] Loaded {len(self._pipelines)} models "
            f"(active default: {self._metadata.get('model_name')} [{self._active_key}])."
        )

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    @property
    def active_model_key(self) -> str:
        return self._active_key

    @property
    def available_model_keys(self) -> List[str]:
        return list(self._pipelines.keys())

    def resolve_model_key(self, requested_key: Optional[str]) -> str:
        if not self._loaded:
            self.load_model()
        if not requested_key or requested_key == "default":
            return self._active_key
        if requested_key in self._pipelines:
            return requested_key
        raise ValueError(
            f"Unsupported model_key '{requested_key}'. Available models: {list(self._pipelines.keys())}"
        )

    @property
    def metadata(self) -> Dict[str, Any]:
        if not self._loaded:
            self.load_model()
        data = dict(self._metadata or {})
        data["feature_metadata"] = FEATURE_METADATA
        return data

    @property
    def comparison(self) -> Dict[str, Any]:
        if not self._loaded:
            self.load_model()
        return self._comparison

    @property
    def evaluation(self) -> Dict[str, Any]:
        if not self._loaded:
            self.load_model()
        return self._evaluation

    @property
    def dataset_summary(self) -> Dict[str, Any]:
        if not self._loaded:
            self.load_model()
        return self._dataset_summary

    @property
    def wdbc_samples(self) -> List[Dict[str, Any]]:
        if not self._loaded:
            self.load_model()
        return self._wdbc_samples

    def get_pipeline(self, model_key: Optional[str] = None):
        key = self.resolve_model_key(model_key)
        return key, self._pipelines[key]

    def predict(self, input_data: PredictionInput, model_key_override: Optional[str] = None) -> PredictionResponse:
        if not self._loaded:
            self.load_model()

        requested = model_key_override or input_data.model_key
        key, pipeline = self.get_pipeline(requested)
        model_info = self._comparison.get(key, {})
        model_name = model_info.get("model_name", self._metadata.get("model_name", key))

        raw_dict = {fname: getattr(input_data, fname) for fname in FEATURE_NAMES}
        X_df = normalize_input_features(raw_dict)

        t0 = time.perf_counter()
        if hasattr(pipeline, "predict_proba"):
            proba_arr = pipeline.predict_proba(X_df)[0]
            prob_malignant = float(proba_arr[1])
        else:
            decision = pipeline.decision_function(X_df)[0]
            prob_malignant = float(1.0 / (1.0 + np.exp(-decision)))
        inference_ms = round((time.perf_counter() - t0) * 1000.0, 3)

        predicted_class = int(prob_malignant >= 0.5)
        prediction_label = "Malignant" if predicted_class == 1 else "Benign"
        confidence_percent = round(max(prob_malignant, 1.0 - prob_malignant) * 100.0, 2)

        if prob_malignant >= 0.60:
            risk_level = "HIGH"
        elif prob_malignant >= 0.30:
            risk_level = "MODERATE"
        else:
            risk_level = "LOW"

        explanation = explain_single_prediction(pipeline, key, model_name, X_df, top_k=8)
        top_contributions = [
            FeatureContribution(
                feature=c["feature"],
                label=c["label"],
                value=c["value"],
                importance=c["abs_contribution"],
                contribution=c["contribution"],
                direction=c["direction"],
                unit=c["unit"],
            )
            for c in explanation["contributions"]
        ]

        return PredictionResponse(
            id=str(uuid.uuid4()),
            prediction=prediction_label,
            predicted_benchmark_class=f"Predicted benchmark class: {prediction_label}",
            predicted_class=predicted_class,
            probability=round(prob_malignant, 4),
            model_score=round(prob_malignant, 4),
            score_type="Uncalibrated model score (WDBC benchmark; Brier=" + str(model_info.get("brier_score", "N/A")) + ")",
            confidence_percent=confidence_percent,
            risk_level=risk_level,
            model_key=key,
            model_name=model_name,
            model_version=self._metadata.get("version", settings.VERSION),
            sample_reference=input_data.sample_reference,
            explanation_method=explanation["method"],
            inference_latency_ms=inference_ms,
            input_features=raw_dict,
            top_contributing_features=top_contributions,
            benchmark_metrics={
                "accuracy": model_info.get("accuracy"),
                "precision": model_info.get("precision"),
                "recall": model_info.get("recall"),
                "specificity": model_info.get("specificity"),
                "f1": model_info.get("f1"),
                "roc_auc": model_info.get("roc_auc"),
                "brier_score": model_info.get("brier_score"),
            },
            medical_disclaimer=RESEARCH_DISCLAIMER,
            created_at=datetime.now(timezone.utc).isoformat(),
        )

    def explain(self, features: Dict[str, float], model_key: Optional[str] = None, top_k: int = 30) -> Dict[str, Any]:
        key, pipeline = self.get_pipeline(model_key)
        model_info = self._comparison.get(key, {})
        model_name = model_info.get("model_name", key)
        X_df = normalize_input_features(features)
        result = explain_single_prediction(pipeline, key, model_name, X_df, top_k=top_k)
        result["global_permutation_importance"] = (
            self._evaluation.get("models", {}).get(key, {}).get("permutation_importance", [])
        )
        return result


ml_service = MLService.get_instance()
