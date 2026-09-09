import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "Breast Cancer Prediction AI Platform"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    
    # CORS
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:8080",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:8080",
        "http://127.0.0.1:3000",
        "https://pink-path-pro.vercel.app",
    ]

    # Model Configuration
    BASE_DIR: str = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    MODEL_PATH: str = os.path.join(os.path.dirname(BASE_DIR), "models", "best_model.pkl")
    METADATA_PATH: str = os.path.join(os.path.dirname(BASE_DIR), "models", "model_metadata.json")
    SAMPLE_DATA_DIR: str = os.path.join(os.path.dirname(BASE_DIR), "ml", "data")

    # Supabase (Optional on backend for direct sync)
    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "")
    SUPABASE_SERVICE_ROLE_KEY: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")

    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(BASE_DIR), ".env"),
        extra="ignore"
    )


settings = Settings()
