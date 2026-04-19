"""
Flower Federated Learning client.

Each client holds a local partition of the dataset, trains a LogisticRegression
model on its data, and sends only model weights to the server.
"""

import numpy as np
import flwr as fl
from sklearn.preprocessing import StandardScaler
from typing import Dict, List, Tuple

from federated.model import (
    create_model,
    get_parameters,
    set_parameters,
    prepare_xy,
    FEATURE_COLUMNS,
    NUM_CLASSES,
)


class MentalHealthClient(fl.client.NumPyClient):
    """Flower NumPyClient for mental health risk prediction."""

    def __init__(self, X_train: np.ndarray, y_train: np.ndarray, X_test: np.ndarray, y_test: np.ndarray):
        self.X_train = X_train
        self.y_train = y_train
        self.X_test = X_test
        self.y_test = y_test
        self.model = create_model()
        self.scaler = StandardScaler()
        self.scaler.fit(self.X_train)

        # Initialize model with a quick fit so coef_ exists
        X_scaled = self.scaler.transform(self.X_train)
        self.model.fit(X_scaled, self.y_train)

    def get_parameters(self, config: Dict) -> List[np.ndarray]:
        """Return current model parameters."""
        return get_parameters(self.model)

    def fit(self, parameters: List[np.ndarray], config: Dict) -> Tuple[List[np.ndarray], int, Dict]:
        """Train model on local data with parameters received from server."""
        # Set global parameters
        set_parameters(self.model, parameters)

        # Train on local data
        X_scaled = self.scaler.transform(self.X_train)
        self.model.fit(X_scaled, self.y_train)

        # Return updated parameters
        return get_parameters(self.model), len(self.X_train), {}

    def evaluate(self, parameters: List[np.ndarray], config: Dict) -> Tuple[float, int, Dict]:
        """Evaluate the model with parameters received from server."""
        set_parameters(self.model, parameters)

        X_scaled = self.scaler.transform(self.X_test)
        y_pred = self.model.predict(X_scaled)
        y_proba = self.model.predict_proba(X_scaled)

        from sklearn.metrics import accuracy_score, log_loss
        accuracy = accuracy_score(self.y_test, y_pred)
        loss = log_loss(self.y_test, y_proba, labels=[0, 1, 2])

        return float(loss), len(self.X_test), {"accuracy": float(accuracy)}


def create_client_fn(partitions: list, test_X: np.ndarray, test_y: np.ndarray):
    """Create a client_fn for Flower simulation."""
    def client_fn(cid: str) -> fl.client.NumPyClient:
        idx = int(cid)
        X_train, y_train = partitions[idx]
        return MentalHealthClient(X_train, y_train, test_X, test_y).to_client()
    return client_fn
