"""
Federated Learning API endpoints.

POST /federated/train  — Trigger FL training round
GET  /federated/status — Training status + round history
GET  /model/info       — Current global model info
"""

import threading
from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import Optional

router = APIRouter(tags=["federated"])


class TrainRequest(BaseModel):
    num_rounds: int = Field(default=3, ge=1, le=20, description="Number of federated rounds")
    num_clients: int = Field(default=5, ge=2, le=10, description="Number of simulated clients")
    dp_noise_std: float = Field(default=0.01, ge=0, le=1.0, description="Differential privacy noise (0 = disabled)")


@router.post("/federated/train")
def start_training(request: TrainRequest):
    """
    Trigger federated learning training round.
    Runs Flower simulation in a background thread.
    """
    # Import here to avoid circular imports and keep server.py isolated
    import sys
    from pathlib import Path
    backend_dir = Path(__file__).resolve().parent.parent.parent
    if str(backend_dir) not in sys.path:
        sys.path.insert(0, str(backend_dir))

    from federated.server import run_federated_training, get_training_status

    status = get_training_status()
    if status["is_training"]:
        return {"message": "Training already in progress", "status": status}

    # Run training in a background thread so API remains responsive
    def _train():
        result = run_federated_training(
            num_rounds=request.num_rounds,
            num_clients=request.num_clients,
            dp_noise_std=request.dp_noise_std,
        )
        # Reload the model in predict module after training completes
        try:
            from app.api.predict import load_model
            load_model()
        except Exception:
            pass

    thread = threading.Thread(target=_train, daemon=True)
    thread.start()

    return {
        "message": f"Federated training started: {request.num_rounds} rounds, {request.num_clients} clients",
        "dp_noise_std": request.dp_noise_std,
    }


@router.get("/federated/status")
def training_status():
    """Return current training status and history of completed rounds."""
    import sys
    from pathlib import Path
    backend_dir = Path(__file__).resolve().parent.parent.parent
    if str(backend_dir) not in sys.path:
        sys.path.insert(0, str(backend_dir))

    from federated.server import get_training_status
    return get_training_status()


@router.get("/model/info")
def model_info():
    """Return info about the currently loaded global model."""
    from app.api.predict import _model_bundle, MODEL_PATH
    from pathlib import Path
    import os

    global_path = MODEL_PATH.parent / "global_model.pkl"
    fallback_path = MODEL_PATH

    # Determine which model is loaded
    if _model_bundle is None:
        return {
            "loaded": False,
            "message": "No model loaded. Run training first.",
        }

    model_type = _model_bundle.get("model_type", "Unknown")
    version = _model_bundle.get("version", 0)
    accuracy = _model_bundle.get("accuracy", 0.0)
    model_class = type(_model_bundle.get("model")).__name__

    # File info
    active_path = global_path if global_path.exists() else fallback_path
    file_size = os.path.getsize(active_path) / 1024 if active_path.exists() else 0

    return {
        "loaded": True,
        "model_class": model_class,
        "model_type": model_type,
        "version": version,
        "accuracy": round(accuracy, 4),
        "file_path": str(active_path),
        "file_size_kb": round(file_size, 1),
        "features": _model_bundle.get("feature_columns", []),
    }
