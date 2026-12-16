import os
import sys
import tempfile
import pytest

# Ensure backend directory is first and filter external unreadable venv paths on host
sys.path = [p for p in sys.path if "Adhi" not in p]
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)


@pytest.fixture(scope="session", autouse=True)
def isolated_test_db():
    """Isolate SQLite prediction store to a temporary database during tests."""
    from app.services.prediction_store import prediction_store

    orig_path = prediction_store.db_path
    with tempfile.TemporaryDirectory() as tmpdir:
        prediction_store.db_path = os.path.join(tmpdir, "test_predictions.db")
        prediction_store._init_db()
        yield
    prediction_store.db_path = orig_path
