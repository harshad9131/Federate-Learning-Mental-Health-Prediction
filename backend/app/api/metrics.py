"""
Metrics API: GET /metrics — current model accuracy, precision, recall, F1.
Reads from DB (FederatedMetrics) or from fl_metrics.json; optionally re-evaluates global model.
"""

import json
from pathlib import Path

from fastapi import APIRouter

from app.database.db import init_db, SessionLocal, FederatedMetrics

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
METRICS_PATH = BACKEND_DIR / "fl_metrics.json"
GLOBAL_WEIGHTS_PATH = BACKEND_DIR / "global_weights.npz"

router = APIRouter(prefix="/metrics", tags=["metrics"])


@router.get("", response_model=dict)
def get_metrics() -> dict:
    """
    Return the latest federated model metrics: accuracy, precision, recall, f1_score.
    Prefer database; fallback to fl_metrics.json if no DB row.
    """
    init_db()
    db = SessionLocal()
    try:
        row = db.query(FederatedMetrics).first()
        if row is not None:
            res = {
                "accuracy": row.accuracy,
                "precision": row.precision,
                "recall": row.recall,
                "f1_score": row.f1_score,
                "loss": row.loss,
                "round_number": row.round_number,
            }
            # Confusion matrix not stored in DB; only in fl_metrics.json
            if METRICS_PATH.exists():
                with open(METRICS_PATH) as f:
                    data = json.load(f)
                if "confusion_matrix" in data:
                    res["confusion_matrix"] = data["confusion_matrix"]
            return res
    finally:
        db.close()

    # Fallback: read from file written by FL server or simulation
    if METRICS_PATH.exists():
        with open(METRICS_PATH) as f:
            data = json.load(f)
        res = {
            "accuracy": data.get("accuracy", 0.0),
            "precision": data.get("precision", 0.0),
            "recall": data.get("recall", 0.0),
            "f1_score": data.get("f1_score", 0.0),
            "loss": data.get("loss", 0.0),
            "round_number": data.get("round", 0),
        }
        if "confusion_matrix" in data:
            res["confusion_matrix"] = data["confusion_matrix"]
        return res

    return {
        "accuracy": 0.0,
        "precision": 0.0,
        "recall": 0.0,
        "f1_score": 0.0,
        "loss": 0.0,
        "round_number": 0,
        "message": "No metrics yet. Run federated training (POST /train) first.",
    }
