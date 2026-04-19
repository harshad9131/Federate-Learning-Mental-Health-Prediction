"""
Flower Federated Learning server: aggregates client model weights using FedAvg
and saves the global model and metrics for the FastAPI app to use.
"""

import os
import json
from pathlib import Path
from typing import List, Optional, Tuple

import flwr as fl
import numpy as np
from flwr.common import FitRes, Parameters, Scalar, ndarrays_to_parameters, parameters_to_ndarrays
from flwr.server.client_proxy import ClientProxy
from flwr.server.criterion import Criterion
from flwr.server.server_config import ServerConfig
from flwr.server.strategy import FedAvg

from app.ml.model import build_model, get_weights_as_numpy, set_weights_from_numpy, NUM_FEATURES, NUM_CLASSES

# Where to persist global weights and metrics (read by FastAPI)
BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
GLOBAL_WEIGHTS_PATH = BACKEND_DIR / "global_weights.npz"
METRICS_PATH = BACKEND_DIR / "fl_metrics.json"


def save_global_weights(ndarrays: List[np.ndarray]) -> None:
    """Save aggregated weights to disk so FastAPI can load the global model."""
    # savez_compressed with *args stores as arr_0, arr_1, ... (load order preserved)
    np.savez_compressed(GLOBAL_WEIGHTS_PATH, *ndarrays)


def save_metrics(round_num: int, metrics: dict) -> None:
    """Save latest round metrics to JSON."""
    data = {"round": round_num, **metrics}
    with open(METRICS_PATH, "w") as f:
        json.dump(data, f, indent=2)


class SaveGlobalStrategy(FedAvg):
    """FedAvg strategy that saves aggregated weights and optional metrics after each round."""

    def aggregate_fit(
        self,
        server_round: int,
        results: List[Tuple[ClientProxy, FitRes]],
        failures: List[Tuple[ClientProxy, BaseException]],
    ) -> Tuple[Optional[Parameters], dict]:
        aggregated_parameters, aggregated_metrics = super().aggregate_fit(server_round, results, failures)
        if aggregated_parameters is not None:
            ndarrays = parameters_to_ndarrays(aggregated_parameters)
            save_global_weights(ndarrays)
            save_metrics(server_round, aggregated_metrics or {})
        return aggregated_parameters, aggregated_metrics


def get_initial_parameters() -> Parameters:
    """Return initial model parameters (so server can send them to clients)."""
    model = build_model()
    weights = get_weights_as_numpy(model)
    return ndarrays_to_parameters(weights)


def run_server(
    server_address: str = "0.0.0.0:8080",
    num_rounds: int = 5,
    min_fit_clients: int = 2,
    min_available_clients: int = 2,
) -> None:
    """Run the Flower server (blocking)."""
    strategy = SaveGlobalStrategy(
        initial_parameters=get_initial_parameters(),
        min_fit_clients=min_fit_clients,
        min_available_clients=min_available_clients,
    )
    config = ServerConfig(num_rounds=num_rounds)
    fl.server.start_server(
        server_address=server_address,
        config=config,
        strategy=strategy,
    )


if __name__ == "__main__":
    run_server(num_rounds=5, min_fit_clients=2, min_available_clients=2)
