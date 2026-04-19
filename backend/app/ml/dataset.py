"""
Dataset loading and partitioning for federated learning.
Each client gets a disjoint partition of the full dataset (simulated devices).
"""

import os
from pathlib import Path
from typing import List, Tuple

import numpy as np
import pandas as pd

from app.utils.preprocess import (
    FEATURE_COLUMNS,
    LABEL_COLUMN,
    load_and_clean_df,
    prepare_xy,
    StandardScaler,
)


def get_dataset_path() -> str:
    """Resolve path to smartphone_usage.csv (project root / dataset / smartphone_usage.csv)."""
    backend_dir = Path(__file__).resolve().parent.parent.parent
    project_root = backend_dir.parent
    return str(project_root / "dataset" / "smartphone_usage.csv")


def load_full_dataset(csv_path: str = None) -> pd.DataFrame:
    """Load and clean the full dataset."""
    path = csv_path or get_dataset_path()
    if not os.path.isfile(path):
        raise FileNotFoundError(
            f"Dataset not found at {path}. Run the dataset generator first."
        )
    return load_and_clean_df(path)


def partition_by_client(
    df: pd.DataFrame,
    num_clients: int = 5,
    feature_cols: List[str] = None,
    label_col: str = LABEL_COLUMN,
    random_state: int = 42,
) -> List[Tuple[np.ndarray, np.ndarray, StandardScaler]]:
    """
    Split dataframe into num_clients disjoint partitions (by rows).
    Each partition is (X, y, scaler) where scaler was fit on that partition only.
    Returns list of (X, y, scaler) for each client.
    """
    cols = feature_cols or FEATURE_COLUMNS
    df = df.sample(frac=1, random_state=random_state).reset_index(drop=True)
    n = len(df)
    client_data = []

    for i in range(num_clients):
        start = (i * n) // num_clients
        end = ((i + 1) * n) // num_clients
        subset = df.iloc[start:end]
        if len(subset) == 0:
            continue
        X = subset[cols].values.astype(np.float32)
        y = subset[label_col].values.astype(np.int32)
        scaler = StandardScaler()
        X = scaler.fit_transform(X)
        client_data.append((X, y, scaler))
    return client_data


def get_client_data(
    client_id: int,
    num_clients: int = 5,
    csv_path: str = None,
) -> Tuple[np.ndarray, np.ndarray, StandardScaler]:
    """
    Get (X, y, scaler) for a single client by ID (0-indexed).
    """
    df = load_full_dataset(csv_path)
    partitions = partition_by_client(df, num_clients=num_clients)
    if client_id >= len(partitions):
        raise IndexError(f"Client id {client_id} out of range (max {len(partitions)-1})")
    return partitions[client_id]
