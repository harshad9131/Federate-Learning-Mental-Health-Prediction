"""
Training API: POST /train — trigger or report federated training.
Since actual FL runs in separate processes (Flower server + clients), this endpoint
returns instructions and can run an in-process simulation for demo.
"""

import json
from pathlib import Path

from fastapi import APIRouter, HTTPException

from app.database.db import init_db, SessionLocal, TrainingRun, FederatedMetrics

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
METRICS_PATH = BACKEND_DIR / "fl_metrics.json"
GLOBAL_WEIGHTS_PATH = BACKEND_DIR / "global_weights.npz"

router = APIRouter(prefix="/train", tags=["train"])


@router.post("", response_model=dict)
def train() -> dict:
    """
    Document how to run federated training (server + clients in separate terminals).
    Optionally run a one-round in-process simulation and update metrics.
    """
    # Option: run a quick in-process FL simulation (one round) so user can see metrics without separate processes
    try:
        from app.ml.federated_simulation import run_one_round_simulation
        result = run_one_round_simulation()
        _persist_metrics_to_db(result)
        return {
            "message": "Federated training round completed (in-process simulation).",
            "round": result.get("round", 1),
            "metrics": result.get("metrics", {}),
            "clients_used": result.get("num_clients", 5),
        }
    except Exception as e:
        return {
            "message": "To run full federated training, start the Flower server and clients manually.",
            "instructions": {
                "1_server": "In a terminal: cd backend && python -m app.ml.federated_server",
                "2_clients": "In 2+ other terminals: cd backend && set FL_CLIENT_ID=0 && python -m app.ml.federated_client (then 1, 2, ...)",
            },
            "error": str(e),
        }


def _persist_metrics_to_db(result: dict) -> None:
    """Save latest metrics to DB for GET /metrics and dashboard."""
    init_db()
    db = SessionLocal()
    try:
        metrics = result.get("metrics", {})
        run = TrainingRun(
            rounds=result.get("round", 1),
            num_clients=result.get("num_clients", 5),
            accuracy=metrics.get("accuracy"),
            precision=metrics.get("precision"),
            recall=metrics.get("recall"),
            f1_score=metrics.get("f1_score"),
            loss=metrics.get("loss"),
            notes="In-process simulation",
        )
        db.add(run)
        # Update single row of federated_metrics for dashboard
        fm = db.query(FederatedMetrics).first()
        if fm is None:
            fm = FederatedMetrics(
                round_number=result.get("round", 0),
                accuracy=metrics.get("accuracy", 0),
                precision=metrics.get("precision", 0),
                recall=metrics.get("recall", 0),
                f1_score=metrics.get("f1_score", 0),
                loss=metrics.get("loss", 0),
            )
            db.add(fm)
        else:
            fm.round_number = result.get("round", 0)
            fm.accuracy = metrics.get("accuracy", 0)
            fm.precision = metrics.get("precision", 0)
            fm.recall = metrics.get("recall", 0)
            fm.f1_score = metrics.get("f1_score", 0)
            fm.loss = metrics.get("loss", 0)
        db.commit()
    finally:
        db.close()
