"""
Flower Federated Learning client: loads local partition of data, trains model,
and sends updated weights to the server. Simulates one smartphone device.
"""

import os
import sys
from pathlib import Path

# Ensure backend root is on path when running as script
BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import flwr as fl
import numpy as np
from flwr.common import ndarrays_to_parameters, parameters_to_ndarrays

from app.ml.model import build_model, get_weights_as_numpy, set_weights_from_numpy
from app.ml.dataset import get_client_data
from app.ml.training import train_one_round, evaluate_metrics


class MentalHealthClient(fl.client.NumpyClient):
    """
    Flower client that trains on local smartphone usage data and returns
    updated parameters and metrics.
    """

    def __init__(self, client_id: int, num_clients: int = 5, epochs_per_round: int = 5):
        self.client_id = client_id
        self.num_clients = num_clients
        self.epochs_per_round = epochs_per_round
        self.model = build_model()
        X, y, _ = get_client_data(client_id, num_clients=num_clients)
        self.X_train = X
        self.y_train = y

    def get_parameters(self, config):  # noqa: ARG002
        return get_weights_as_numpy(self.model)

    def set_parameters(self, parameters):
        ndarrays = parameters_to_ndarrays(parameters)
        set_weights_from_numpy(self.model, ndarrays)

    def fit(self, parameters, config):  # noqa: ARG002
        self.set_parameters(parameters)
        result = train_one_round(
            self.model,
            self.X_train,
            self.y_train,
            epochs=self.epochs_per_round,
            batch_size=32,
            verbose=0,
        )
        return get_weights_as_numpy(self.model), len(self.X_train), result

    def evaluate(self, parameters, config):  # noqa: ARG002
        self.set_parameters(parameters)
        metrics = evaluate_metrics(self.model, self.X_train, self.y_train)
        loss = metrics["loss"]
        num_samples = len(self.X_train)
        return loss, num_samples, metrics


def run_client(
    client_id: int = 0,
    server_address: str = "localhost:8080",
    num_clients: int = 5,
    epochs_per_round: int = 5,
) -> None:
    """Start this client and connect to the Flower server."""
    client = MentalHealthClient(
        client_id=client_id,
        num_clients=num_clients,
        epochs_per_round=epochs_per_round,
    )
    fl.client.start_numpy_client(server_address=server_address, client=client)


if __name__ == "__main__":
    # Default: client 0. Override with CLI: python federated_client.py 1
    cid = int(os.environ.get("FL_CLIENT_ID", "0"))
    run_client(client_id=cid, server_address="localhost:8080", num_clients=5, epochs_per_round=5)
