import csv
import io
import time
from typing import Dict, Any, List, Optional
import numpy as np
import pandas as pd
from pydantic import ValidationError

from app.core.config import settings
from app.schemas.prediction import FeatureVectorInput
from app.services.ml_service import ml_service, RESEARCH_DISCLAIMER
from ml.preprocessing import FEATURE_NAMES


FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def sanitize_csv_cell(value: Any) -> str:
    """
    Neutralizes spreadsheet formula injection (CWE-1236) on string outputs.
    Numeric values are formatted as strings safely when non-negative or strictly numeric.
    """
    if value is None:
        return ""
    if isinstance(value, (int, float, np.integer, np.floating)):
        return str(value)
    text = str(value)
    if text and text[0] in FORMULA_PREFIXES:
        return "'" + text
    return text


def build_safe_csv(headers: List[str], rows: List[List[Any]]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf, quoting=csv.QUOTE_MINIMAL)
    writer.writerow([sanitize_csv_cell(h) for h in headers])
    for row in rows:
        writer.writerow([sanitize_csv_cell(cell) for cell in row])
    return buf.getvalue()


def get_batch_template_csv() -> str:
    """Returns a 5-row public WDBC sample CSV template for batch classification."""
    samples = ml_service.wdbc_samples
    if not samples:
        # Fallback single default row
        defaults = FeatureVectorInput().model_dump()
        headers = ["sample_id"] + FEATURE_NAMES
        rows = [["WDBC-DEFAULT-01"] + [defaults[f] for f in FEATURE_NAMES]]
        return build_safe_csv(headers, rows)

    # Pick 3 Benign and 2 Malignant test-split public samples
    test_benign = [s for s in samples if s["split"] == "test" and s["true_label"] == "Benign"][:3]
    test_malig = [s for s in samples if s["split"] == "test" and s["true_label"] == "Malignant"][:2]
    chosen = test_benign + test_malig

    headers = ["sample_id"] + FEATURE_NAMES
    rows = []
    for item in chosen:
        rows.append([item["sample_id"]] + [item["features"][f] for f in FEATURE_NAMES])
    return build_safe_csv(headers, rows)


def process_batch_csv(
    raw_bytes: bytes,
    filename: str,
    model_key: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Validates uploaded CSV bytes in-memory (no disk persistence),
    runs batch inference using the selected trained pipeline,
    and returns structured row results, aggregate counts, and a sanitized CSV string.
    """
    t0 = time.perf_counter()

    if not filename.lower().endswith(".csv"):
        raise ValueError("Invalid file extension. Only .csv files are accepted.")

    if len(raw_bytes) == 0:
        raise ValueError("Uploaded CSV file is empty.")

    if len(raw_bytes) > settings.MAX_CSV_UPLOAD_BYTES:
        raise ValueError(
            f"File exceeds maximum allowed size of {settings.MAX_CSV_UPLOAD_BYTES // (1024 * 1024)} MB."
        )

    try:
        text = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise ValueError("CSV file must be valid UTF-8 encoded text.")

    try:
        df = pd.read_csv(io.StringIO(text))
    except Exception as exc:
        raise ValueError(f"Failed to parse CSV: {exc}")

    if df.empty:
        raise ValueError("CSV contains headers but zero data rows.")

    if len(df) > settings.MAX_BATCH_ROWS:
        raise ValueError(
            f"CSV has {len(df)} rows, exceeding the maximum batch limit of {settings.MAX_BATCH_ROWS} rows."
        )

    # Normalize column names (lowercase, strip)
    df.columns = [str(c).strip() for c in df.columns]
    missing_cols = [c for c in FEATURE_NAMES if c not in df.columns]
    if missing_cols:
        raise ValueError(
            f"Missing required WDBC feature columns ({len(missing_cols)}): {', '.join(missing_cols[:8])}"
            + ("..." if len(missing_cols) > 8 else "")
        )

    key, pipeline = ml_service.get_pipeline(model_key)
    model_info = ml_service.comparison.get(key, {})
    model_name = model_info.get("model_name", key)
    model_version = ml_service.metadata.get("version", settings.VERSION)

    has_sample_id = "sample_id" in df.columns
    valid_rows: List[Dict[str, Any]] = []
    valid_vectors: List[Dict[str, float]] = []
    results_rows: List[Dict[str, Any]] = []

    for row_idx, row in df.iterrows():
        row_num = int(row_idx) + 1
        sample_id = str(row["sample_id"]).strip() if has_sample_id and pd.notna(row["sample_id"]) else f"ROW-{row_num:03d}"

        missing_in_row = [f for f in FEATURE_NAMES if pd.isna(row[f])]
        row_dict: Dict[str, Any] = {}
        parse_errors: List[str] = []

        for f in FEATURE_NAMES:
            val = row[f]
            if pd.isna(val):
                # Allow pipeline SimpleImputer to handle up to 3 missing features; reject completely empty rows
                continue
            try:
                fval = float(val)
                if not np.isfinite(fval):
                    parse_errors.append(f"{f} is non-finite")
                else:
                    row_dict[f] = fval
            except (ValueError, TypeError):
                parse_errors.append(f"{f}='{val}' is not numeric")

        if len(missing_in_row) > 5:
            parse_errors.append(f"too many missing features ({len(missing_in_row)}/30)")

        if parse_errors:
            results_rows.append({
                "row_number": row_num,
                "sample_id": sample_id,
                "status": "invalid",
                "error": "; ".join(parse_errors[:3]),
                "missing_imputed_count": len(missing_in_row),
                "prediction": None,
                "predicted_benchmark_class": None,
                "model_score": None,
                "risk_level": None,
            })
            continue

        # Validate non-missing feature bounds with Pydantic schema
        try:
            validated = FeatureVectorInput(**row_dict)
            vec = validated.model_dump()
            # Restore NaNs for missing fields so training imputer handles them consistently
            for mf in missing_in_row:
                vec[mf] = np.nan
            valid_rows.append({
                "row_number": row_num,
                "sample_id": sample_id,
                "missing_imputed_count": len(missing_in_row),
            })
            valid_vectors.append(vec)
        except ValidationError as ve:
            first_err = ve.errors()[0]
            loc = ".".join(str(x) for x in first_err.get("loc", []))
            results_rows.append({
                "row_number": row_num,
                "sample_id": sample_id,
                "status": "invalid",
                "error": f"{loc}: {first_err.get('msg')}",
                "missing_imputed_count": len(missing_in_row),
                "prediction": None,
                "predicted_benchmark_class": None,
                "model_score": None,
                "risk_level": None,
            })

    if valid_vectors:
        X_batch = pd.DataFrame(valid_vectors, columns=FEATURE_NAMES)
        probs = pipeline.predict_proba(X_batch)[:, 1]
        for meta_row, prob in zip(valid_rows, probs):
            p = float(prob)
            pred_label = "Malignant" if p >= 0.5 else "Benign"
            risk_level = "HIGH" if p >= 0.60 else ("MODERATE" if p >= 0.30 else "LOW")
            results_rows.append({
                "row_number": meta_row["row_number"],
                "sample_id": meta_row["sample_id"],
                "status": "valid",
                "error": None,
                "missing_imputed_count": meta_row["missing_imputed_count"],
                "prediction": pred_label,
                "predicted_benchmark_class": f"Predicted benchmark class: {pred_label}",
                "model_score": round(p, 4),
                "confidence_percent": round(max(p, 1.0 - p) * 100.0, 2),
                "risk_level": risk_level,
            })

    results_rows.sort(key=lambda r: r["row_number"])
    valid_count = sum(1 for r in results_rows if r["status"] == "valid")
    invalid_count = len(results_rows) - valid_count
    benign_count = sum(1 for r in results_rows if r["prediction"] == "Benign")
    malignant_count = sum(1 for r in results_rows if r["prediction"] == "Malignant")
    latency_ms = round((time.perf_counter() - t0) * 1000.0, 2)

    csv_headers = [
        "row_number",
        "sample_id",
        "status",
        "predicted_benchmark_class",
        "model_score",
        "score_band",
        "model_name",
        "model_version",
        "missing_imputed_count",
        "validation_error",
    ]
    csv_rows = [
        [
            r["row_number"],
            r["sample_id"],
            r["status"],
            r.get("predicted_benchmark_class") or "",
            r.get("model_score") if r.get("model_score") is not None else "",
            r.get("risk_level") or "",
            model_name,
            model_version,
            r["missing_imputed_count"],
            r.get("error") or "",
        ]
        for r in results_rows
    ]
    safe_csv = build_safe_csv(csv_headers, csv_rows)

    return {
        "status": "success",
        "filename": sanitize_csv_cell(filename),
        "model_key": key,
        "model_name": model_name,
        "model_version": model_version,
        "total_rows": len(results_rows),
        "valid_rows": valid_count,
        "invalid_rows": invalid_count,
        "summary": {
            "benign_count": benign_count,
            "malignant_count": malignant_count,
        },
        "processing_time_ms": latency_ms,
        "results": results_rows,
        "export_csv": safe_csv,
        "disclaimer": RESEARCH_DISCLAIMER,
    }
