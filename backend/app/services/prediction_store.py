import os
import sqlite3
import json
from typing import List, Optional, Dict, Any
from app.schemas.prediction import PredictionResponse

DB_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "predictions.db",
)


class SQLitePredictionStore:
    """
    Persistent local SQLite store for anonymous/local research experiment logs.
    Supports filtering, searching, sorting, pagination, individual delete, and clear-all.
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
                    sample_reference TEXT,
                    created_at TEXT NOT NULL,
                    medical_disclaimer TEXT,
                    features_json TEXT NOT NULL,
                    top_contributing_features_json TEXT
                )
            """)
            # Migrate existing DBs safely if sample_reference column does not yet exist
            cols = {row[1] for row in cursor.execute("PRAGMA table_info(predictions)").fetchall()}
            if "sample_reference" not in cols:
                cursor.execute("ALTER TABLE predictions ADD COLUMN sample_reference TEXT")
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
                    risk_level, model_name, model_version, sample_reference, created_at,
                    medical_disclaimer, features_json, top_contributing_features_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                data["id"],
                data["prediction"],
                data.get("predicted_class", 0),
                data["probability"],
                data.get("confidence_percent", 0.0),
                data["risk_level"],
                data["model_name"],
                data.get("model_version", "2.0.0"),
                data.get("sample_reference"),
                data["created_at"],
                data.get("medical_disclaimer", ""),
                features_json,
                top_features_json,
            ))
            conn.commit()
        return data

    def _row_to_dict(self, row: sqlite3.Row) -> Dict[str, Any]:
        item = dict(row)
        item["input_features"] = json.loads(item.pop("features_json", "{}"))
        item["top_contributing_features"] = json.loads(item.pop("top_contributing_features_json", "[]"))
        return item

    def get_all(
        self,
        limit: int = 50,
        offset: int = 0,
        prediction_filter: Optional[str] = None,
        model_filter: Optional[str] = None,
        search: Optional[str] = None,
        sort: str = "newest",
    ) -> List[Dict[str, Any]]:
        clauses = []
        params: List[Any] = []

        if prediction_filter and prediction_filter.lower() in ("benign", "malignant"):
            clauses.append("LOWER(prediction) = ?")
            params.append(prediction_filter.lower())

        if model_filter:
            clauses.append("model_name LIKE ?")
            params.append(f"%{model_filter}%")

        if search:
            clauses.append("(id LIKE ? OR COALESCE(sample_reference, '') LIKE ? OR model_name LIKE ?)")
            term = f"%{search}%"
            params.extend([term, term, term])

        where_sql = ("WHERE " + " AND ".join(clauses)) if clauses else ""
        order_sql = {
            "newest": "created_at DESC",
            "oldest": "created_at ASC",
            "score_desc": "probability DESC",
            "score_asc": "probability ASC",
        }.get(sort, "created_at DESC")

        query = f"SELECT * FROM predictions {where_sql} ORDER BY {order_sql} LIMIT ? OFFSET ?"
        params.extend([limit, offset])

        with self._get_connection() as conn:
            cursor = conn.cursor()
            rows = cursor.execute(query, params).fetchall()
            return [self._row_to_dict(row) for row in rows]

    def get_by_id(self, prediction_id: str) -> Optional[Dict[str, Any]]:
        with self._get_connection() as conn:
            row = conn.execute("SELECT * FROM predictions WHERE id = ?", (prediction_id,)).fetchone()
            return self._row_to_dict(row) if row else None

    def delete(self, prediction_id: str) -> bool:
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM predictions WHERE id = ?", (prediction_id,))
            conn.commit()
            return cursor.rowcount > 0

    def delete_all(self) -> int:
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM predictions")
            conn.commit()
            return int(cursor.rowcount)


prediction_store = SQLitePredictionStore()
