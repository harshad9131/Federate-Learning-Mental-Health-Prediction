"""
Federated Learning model for mental health risk classification.

Uses LogisticRegression (sklearn) — coefficients are simple numpy arrays
ideal for Flower weight aggregation, and compatible with SHAP LinearExplainer.
"""

import numpy as np
import pandas as pd
import joblib
from pathlib import Path
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import accuracy_score, log_loss
from typing import List, Tuple, Optional

# Feature columns used for prediction
FEATURE_COLUMNS = [
    "screen_time_hours",
    "daily_unlocks",
    "app_usage_social",
    "sleep_hours",
    "night_phone_usage",
    "call_frequency",
    "message_frequency",
]

LABEL_COLUMN = "mental_health_risk"
RISK_LABELS = {0: "Low", 1: "Medium", 2: "High"}
NUM_CLASSES = 3

# Paths
BACKEND_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = BACKEND_DIR.parent / "dataset"
MODELS_DIR = BACKEND_DIR / "models"


def create_model() -> LogisticRegression:
    """Create a fresh LogisticRegression model."""
    return LogisticRegression(
        max_iter=300,
        multi_class="multinomial",
        solver="lbfgs",
        warm_start=True,  # allows incremental training
        C=1.0,
        random_state=42,
    )


def get_parameters(model: LogisticRegression) -> List[np.ndarray]:
    """Extract model parameters as list of numpy arrays (for Flower)."""
    return [model.coef_.copy(), model.intercept_.copy()]


def set_parameters(model: LogisticRegression, parameters: List[np.ndarray]) -> LogisticRegression:
    """Set model parameters from list of numpy arrays (from Flower server)."""
    model.coef_ = parameters[0].copy()
    model.intercept_ = parameters[1].copy()
    # Set required sklearn attributes so predict works
    model.classes_ = np.arange(NUM_CLASSES)
    model.n_features_in_ = len(FEATURE_COLUMNS)
    return model


def load_dataset(path: Optional[str] = None) -> pd.DataFrame:
    """Load the smartphone usage dataset."""
    if path is None:
        path = str(DATASET_DIR / "smartphone_usage.csv")
    return pd.read_csv(path)


def partition_data(df: pd.DataFrame, num_clients: int = 5, seed: int = 42) -> List[pd.DataFrame]:
    """Split dataset into non-overlapping partitions for FL clients."""
    shuffled = df.sample(frac=1, random_state=seed).reset_index(drop=True)
    partitions = np.array_split(shuffled, num_clients)
    return [p.reset_index(drop=True) for p in partitions]


def prepare_xy(df: pd.DataFrame) -> Tuple[np.ndarray, np.ndarray]:
    """Extract feature matrix X and label vector y from a dataframe."""
    X = df[FEATURE_COLUMNS].values.astype(np.float64)
    y = df[LABEL_COLUMN].values.astype(int)
    return X, y


def train_model(
    model: LogisticRegression,
    X_train: np.ndarray,
    y_train: np.ndarray,
    scaler: Optional[StandardScaler] = None,
) -> Tuple[LogisticRegression, StandardScaler]:
    """Train the model on local data. Returns updated model and scaler."""
    if scaler is None:
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X_train)
    else:
        X_scaled = scaler.transform(X_train)

    model.fit(X_scaled, y_train)
    return model, scaler


def evaluate_model(
    model: LogisticRegression,
    X_test: np.ndarray,
    y_test: np.ndarray,
    scaler: StandardScaler,
) -> dict:
    """Evaluate model and return metrics."""
    X_scaled = scaler.transform(X_test)
    y_pred = model.predict(X_scaled)
    y_proba = model.predict_proba(X_scaled)

    acc = accuracy_score(y_test, y_pred)
    loss = log_loss(y_test, y_proba, labels=[0, 1, 2])

    return {"accuracy": float(acc), "loss": float(loss), "num_samples": len(y_test)}


def save_global_model(
    model: LogisticRegression,
    scaler: StandardScaler,
    version: int = 1,
    accuracy: float = 0.0,
) -> str:
    """Save the global federated model as a .pkl bundle."""
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    path = MODELS_DIR / "global_model.pkl"

    bundle = {
        "model": model,
        "scaler": scaler,
        "feature_columns": FEATURE_COLUMNS,
        "label_map": RISK_LABELS,
        "model_type": "LogisticRegression (Federated)",
        "version": version,
        "accuracy": accuracy,
    }
    joblib.dump(bundle, path)
    return str(path)


def load_global_model(path: Optional[str] = None) -> Optional[dict]:
    """Load the global federated model bundle."""
    if path is None:
        path = str(MODELS_DIR / "global_model.pkl")
    p = Path(path)
    if not p.exists():
        return None
    return joblib.load(p)


