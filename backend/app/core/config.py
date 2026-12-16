import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "ARM BreastCare AI"
    PROJECT_SUBTITLE: str = "Explainable Breast Cancer Classification Research Platform"
    PROJECT_TAGLINE: str = "Data. Intelligence. Transparency."
    VERSION: str = "2.0.0"
    API_V1_STR: str = "/api"

    # CORS
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:8080",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:8080",
        "http://127.0.0.1:3000",
    ]

    # Paths
    BASE_DIR: str = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    MODELS_DIR: str = os.path.join(os.path.dirname(BASE_DIR), "models")
    ARTIFACTS_DIR: str = os.path.join(MODELS_DIR, "artifacts")
    MODEL_PATH: str = os.path.join(MODELS_DIR, "best_model.pkl")
    METADATA_PATH: str = os.path.join(MODELS_DIR, "model_metadata.json")
    COMPARISON_PATH: str = os.path.join(MODELS_DIR, "model_comparison.json")
    EVALUATION_PATH: str = os.path.join(MODELS_DIR, "evaluation_artifacts.json")
    DATASET_SUMMARY_PATH: str = os.path.join(MODELS_DIR, "dataset_summary.json")
    SAMPLE_DATA_DIR: str = os.path.join(os.path.dirname(BASE_DIR), "ml", "data")

    # Upload / Batch Guardrails
    MAX_CSV_UPLOAD_BYTES: int = 2 * 1024 * 1024  # 2 MB
    MAX_BATCH_ROWS: int = 500
    REQUEST_TIMEOUT_SEC: int = 30

    # Optional Admin Key (leave empty to keep admin endpoint locked)
    ADMIN_API_KEY: str = os.getenv("ADMIN_API_KEY", "")

    # Optional Supabase Server Config (never exposed to frontend)
    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "")
    SUPABASE_SERVICE_ROLE_KEY: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")

    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(BASE_DIR), ".env"),
        extra="ignore",
    )


settings = Settings()
