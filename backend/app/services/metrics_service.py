import os
import time
from collections import deque
from datetime import datetime, timezone
from typing import Dict, Any
import numpy as np


class MetricsService:
    """Tracks genuine in-memory runtime API telemetry (never fabricated)."""

    def __init__(self, max_samples: int = 1000):
        self.started_at = datetime.now(timezone.utc).isoformat()
        self._start_monotonic = time.monotonic()
        self.request_count = 0
        self.error_count = 0
        self._latencies_ms: deque[float] = deque(maxlen=max_samples)

    def record_request(self, latency_ms: float, status_code: int) -> None:
        self.request_count += 1
        if status_code >= 500:
            self.error_count += 1
        self._latencies_ms.append(float(latency_ms))

    def snapshot(self, model_loaded: bool, model_version: str, active_model: str) -> Dict[str, Any]:
        lats = list(self._latencies_ms)
        if lats:
            arr = np.array(lats, dtype=np.float64)
            avg_ms = round(float(np.mean(arr)), 3)
            p95_ms = round(float(np.percentile(arr, 95)), 3)
            p99_ms = round(float(np.percentile(arr, 99)), 3)
        else:
            avg_ms = p95_ms = p99_ms = 0.0

        error_rate = round((self.error_count / self.request_count) * 100.0, 2) if self.request_count else 0.0

        mem_mb = None
        cpu_pct = None
        try:
            import psutil
            proc = psutil.Process(os.getpid())
            mem_mb = round(proc.memory_info().rss / (1024 * 1024), 2)
            cpu_pct = round(proc.cpu_percent(interval=None), 2)
        except Exception:
            pass

        return {
            "started_at": self.started_at,
            "uptime_seconds": round(time.monotonic() - self._start_monotonic, 1),
            "request_count": self.request_count,
            "error_count": self.error_count,
            "error_rate_percent": error_rate,
            "avg_response_time_ms": avg_ms,
            "p95_latency_ms": p95_ms,
            "p99_latency_ms": p99_ms,
            "model_loaded": model_loaded,
            "active_model_key": active_model,
            "model_version": model_version,
            "memory_rss_mb": mem_mb,
            "cpu_percent": cpu_pct,
        }


metrics_service = MetricsService()
