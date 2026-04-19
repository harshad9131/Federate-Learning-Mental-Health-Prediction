"""
In-process federated learning simulation: one round of FedAvg without running
separate Flower server/client processes. Used by POST /train for quick demo.
"""

from pathlib import Path

import numpy as np

from app.ml.model import build_model, get_weights_as_numpy, set_weights_from_numpy
from app.ml.dataset import load_full_dataset, partition_by_client, get_dataset_path
from app.ml.training import train_one_round, evaluate_metrics
from app.utils.preprocess import FEATURE_COLUMNS, prepare_xy

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
GLOBAL_WEIGHTS_PATH = BACKEND_DIR / "global_weights.npz"
SCALER_PATH = BACKEND_DIR / "scaler.npz"
METRICS_PATH = BACKEND_DIR / "fl_metrics.json"


def run_one_round_simulation(
    num_clients: int = 5,
    epochs_per_round: int = 5,
) -> dict:
    """
    Run one round of federated averaging in-process:
    1. Load dataset and partition for clients
    2. Train each client locally
    3. Aggregate weights (average)
    4. Evaluate global model on a held-out test set
    5. Save global weights and scaler for API
    """
    csv_path = get_dataset_path()
    df = load_full_dataset(csv_path)
    partitions = partition_by_client(df, num_clients=num_clients)
    if not partitions:
        raise ValueError("No data partitions available")

    # Global model
    global_model = build_model()
    global_weights = get_weights_as_numpy(global_model)

    # Train each client and collect weight updates
    client_weights = []
    client_sizes = []
    for (X, y, _) in partitions:
        client_model = build_model()
        set_weights_from_numpy(client_model, global_weights)
        train_one_round(client_model, X, y, epochs=epochs_per_round, batch_size=32, verbose=0)
        client_weights.append(get_weights_as_numpy(client_model))
        client_sizes.append(len(X))

    # Federated averaging: weighted average by number of samples
    total = sum(client_sizes)
    aggregated = []
    for i in range(len(global_weights)):
        w = sum(cw[i] * (n / total) for cw, n in zip(client_weights, client_sizes))
        aggregated.append(w)
    set_weights_from_numpy(global_model, aggregated)

    # Save global weights
    np.savez_compressed(GLOBAL_WEIGHTS_PATH, *aggregated)

    # Build a single global scaler from full dataset for API predict/eval
    X_train, X_test, y_train, y_test, scaler = prepare_xy(df)
    np.savez_compressed(SCALER_PATH, mean=scaler.mean_, scale=scaler.scale_)

    # Evaluate global model on test set
    metrics = evaluate_metrics(global_model, X_test, y_test)
    cm = metrics.pop("confusion_matrix", None)

    import json
    out = {"round": 1, **metrics}
    if cm is not None:
        out["confusion_matrix"] = cm
    with open(METRICS_PATH, "w") as f:
        json.dump(out, f, indent=2)

    return {
        "round": 1,
        "num_clients": num_clients,
        "metrics": metrics,
    }
