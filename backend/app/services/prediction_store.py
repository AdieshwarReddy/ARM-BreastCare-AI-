import os
import sqlite3
import json
from typing import List, Optional, Dict, Any
from app.schemas.prediction import PredictionResponse

DB_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "predictions.db")


class SQLitePredictionStore:
    """
    Persistent SQLite database store for patient predictions,
    ensuring out-of-the-box SQL database connectivity with zero configuration.
    """
    def __init__(self, db_path: str = DB_PATH):
        self.db_path = db_path
        self._init_db()

    def _get_connection(self):
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS predictions (
                    id TEXT PRIMARY KEY,
                    prediction TEXT NOT NULL,
                    predicted_class INTEGER,
                    probability REAL NOT NULL,
                    confidence_percent REAL NOT NULL,
                    risk_level TEXT NOT NULL,
                    model_name TEXT NOT NULL,
                    model_version TEXT,
                    created_at TEXT NOT NULL,
                    medical_disclaimer TEXT,
                    features_json TEXT NOT NULL,
                    top_contributing_features_json TEXT
                )
            """)
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_pred_created ON predictions (created_at DESC)")
            conn.commit()

    def save(self, record: PredictionResponse) -> Dict[str, Any]:
        data = record.model_dump()
        features_json = json.dumps(data.get("input_features", {}))
        top_features_json = json.dumps(data.get("top_contributing_features", []))

        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT OR REPLACE INTO predictions (
                    id, prediction, predicted_class, probability, confidence_percent,
                    risk_level, model_name, model_version, created_at, medical_disclaimer,
                    features_json, top_contributing_features_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                data["id"],
                data["prediction"],
                data.get("predicted_class", 0),
                data["probability"],
                data.get("confidence_percent", 0.0),
                data["risk_level"],
                data["model_name"],
                data.get("model_version", "1.0.0"),
                data["created_at"],
                data.get("medical_disclaimer", ""),
                features_json,
                top_features_json
            ))
            conn.commit()
        return data

    def get_all(self, limit: int = 50) -> List[Dict[str, Any]]:
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM predictions ORDER BY created_at DESC LIMIT ?", (limit,))
            rows = cursor.fetchall()
            results = []
            for row in rows:
                item = dict(row)
                item["input_features"] = json.loads(item.pop("features_json", "{}"))
                item["top_contributing_features"] = json.loads(item.pop("top_contributing_features_json", "[]"))
                results.append(item)
            return results

    def get_by_id(self, prediction_id: str) -> Optional[Dict[str, Any]]:
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM predictions WHERE id = ?", (prediction_id,))
            row = cursor.fetchone()
            if not row:
                return None
            item = dict(row)
            item["input_features"] = json.loads(item.pop("features_json", "{}"))
            item["top_contributing_features"] = json.loads(item.pop("top_contributing_features_json", "[]"))
            return item

    def delete(self, prediction_id: str) -> bool:
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM predictions WHERE id = ?", (prediction_id,))
            conn.commit()
            return cursor.rowcount > 0


prediction_store = SQLitePredictionStore()
