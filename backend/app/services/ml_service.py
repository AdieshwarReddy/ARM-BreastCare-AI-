import os
import json
import uuid
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
import joblib
import numpy as np
import pandas as pd

from app.core.config import settings
from app.schemas.prediction import PredictionInput, PredictionResponse, FeatureContribution
from ml.preprocessing import FEATURE_NAMES, FEATURE_METADATA


MEDICAL_DISCLAIMER = (
    "This application is an academic AI/ML demonstration and is not a medical diagnostic tool. "
    "Predictions must not be used for clinical decision-making. "
    "Consult qualified healthcare professionals for medical evaluation."
)


class MLService:
    _instance = None
    _pipeline = None
    _metadata = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(MLService, cls).__new__(cls)
            cls._instance._initialize()
        return cls._instance

    def _initialize(self):
        self.load_model()

    def load_model(self):
        """Loads serialized model pipeline and metadata."""
        if os.path.exists(settings.MODEL_PATH) and os.path.exists(settings.METADATA_PATH):
            try:
                self._pipeline = joblib.load(settings.MODEL_PATH)
                with open(settings.METADATA_PATH, "r") as f:
                    self._metadata = json.load(f)
                print(f"[MLService] Loaded model: {self._metadata.get('model_name')}")
            except Exception as e:
                print(f"[MLService] Error loading model: {e}")
                self._pipeline = None
                self._metadata = None
        else:
            print("[MLService] Model files not found. Auto-training now...")
            try:
                from ml.train import train_and_evaluate_all
                self._metadata = train_and_evaluate_all()
                self._pipeline = joblib.load(settings.MODEL_PATH)
            except Exception as e:
                print(f"[MLService] Failed to auto-train: {e}")

    @property
    def is_loaded(self) -> bool:
        return self._pipeline is not None and self._metadata is not None

    @property
    def metadata(self) -> Dict[str, Any]:
        if not self._metadata:
            return {
                "model_name": "Uninitialized",
                "version": "0.0.0",
                "dataset": "Wisconsin Diagnostic Breast Cancer",
                "accuracy": 0.0,
                "precision": 0.0,
                "recall": 0.0,
                "specificity": 0.0,
                "f1": 0.0,
                "roc_auc": 0.0,
                "features": FEATURE_NAMES,
                "feature_count": len(FEATURE_NAMES),
                "confusion_matrix": {"tp": 0, "fp": 0, "tn": 0, "fn": 0},
                "training_date": "N/A",
                "top_features": [],
                "models_compared": {},
                "feature_metadata": FEATURE_METADATA
            }
        data = dict(self._metadata)
        data["feature_metadata"] = FEATURE_METADATA
        return data

    def predict(self, input_data: PredictionInput) -> PredictionResponse:
        if not self.is_loaded:
            self.load_model()
            if not self.is_loaded:
                raise RuntimeError("ML Model is not loaded. Please ensure training artifacts exist.")

        raw_dict = input_data.model_dump()
        ordered_values = [raw_dict[name] for name in FEATURE_NAMES]
        X = pd.DataFrame([ordered_values], columns=FEATURE_NAMES)

        # Predict probability of Malignancy (Class 1)
        if hasattr(self._pipeline, "predict_proba"):
            proba_arr = self._pipeline.predict_proba(X)[0]
            # Class 1 = Malignant probability
            prob_malignant = float(proba_arr[1])
        else:
            # Decision function fallback
            decision = self._pipeline.decision_function(X)[0]
            prob_malignant = float(1 / (1 + np.exp(-decision)))

        predicted_class = int(prob_malignant >= 0.5)
        prediction_label = "Malignant" if predicted_class == 1 else "Benign"
        confidence_percent = round(max(prob_malignant, 1 - prob_malignant) * 100, 2)

        # Clinical Risk Stratification
        if prob_malignant >= 0.60:
            risk_level = "HIGH"
        elif prob_malignant >= 0.30:
            risk_level = "MODERATE"
        else:
            risk_level = "LOW"

        # Calculate top contributing features for explainability
        top_contributions = self._compute_feature_contributions(raw_dict)

        prediction_id = str(uuid.uuid4())
        created_at = datetime.now(timezone.utc).isoformat()

        return PredictionResponse(
            id=prediction_id,
            prediction=prediction_label,
            predicted_class=predicted_class,
            probability=round(prob_malignant, 4),
            confidence_percent=confidence_percent,
            risk_level=risk_level,
            model_name=self._metadata.get("model_name", "Best Pipeline"),
            model_version=self._metadata.get("version", "1.0.0"),
            input_features=raw_dict,
            top_contributing_features=top_contributions,
            medical_disclaimer=MEDICAL_DISCLAIMER,
            created_at=created_at
        )

    def _compute_feature_contributions(self, raw_features: Dict[str, float]) -> List[FeatureContribution]:
        """
        Calculates feature importance based on deviations from baseline defaults.
        """
        contributions = []
        top_weights = {item["feature"]: item["importance"] for item in self._metadata.get("top_features", [])}

        for fname in FEATURE_NAMES:
            user_val = raw_features.get(fname, FEATURE_METADATA[fname]["default"])
            base_default = FEATURE_METADATA[fname]["default"]
            unit = FEATURE_METADATA[fname].get("unit", "")
            
            # Relative deviation
            deviation = (user_val - base_default) / (base_default if base_default != 0 else 1.0)
            weight = top_weights.get(fname, 0.05)
            impact = abs(deviation) * weight

            contributions.append({
                "feature": fname,
                "label": FEATURE_METADATA[fname]["label"],
                "value": round(user_val, 4),
                "importance": round(impact, 4)
            })

        contributions.sort(key=lambda x: x["importance"], reverse=True)
        return [FeatureContribution(**item) for item in contributions[:5]]


ml_service = MLService()
