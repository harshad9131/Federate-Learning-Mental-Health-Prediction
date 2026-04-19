"""
Preprocessing utilities for smartphone usage and mental health risk prediction.
Handles scaling, feature selection, and train/test splits.
"""

import numpy as np
import pandas as pd
from typing import Tuple, List, Optional
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split

# Feature columns used by the model (must match dataset)
FEATURE_COLUMNS = [
    "screen_time_hours",
    "daily_unlocks",
    "app_usage_social",
    "app_usage_productivity",
    "sleep_hours",
    "night_phone_usage",
    "call_frequency",
    "message_frequency",
    "location_variance",
    "battery_usage",
]

LABEL_COLUMN = "mental_health_risk"


def load_and_clean_df(csv_path: str) -> pd.DataFrame:
    """
    Load CSV and ensure required columns exist; drop rows with missing target.
    """
    df = pd.read_csv(csv_path)
    required = FEATURE_COLUMNS + [LABEL_COLUMN]
    missing = [c for c in required if c not in df.columns]
    if missing:
        raise ValueError(f"Dataset missing columns: {missing}")
    df = df.dropna(subset=required)
    return df


def prepare_xy(
    df: pd.DataFrame,
    feature_cols: Optional[List[str]] = None,
    label_col: str = LABEL_COLUMN,
    test_size: float = 0.2,
    random_state: int = 42,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, StandardScaler]:
    """
    Split into train/test and scale features. Returns X_train, X_test, y_train, y_test, scaler.
    """
    cols = feature_cols or FEATURE_COLUMNS
    X = df[cols].values.astype(np.float32)
    y = df[label_col].values.astype(np.int32)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state, stratify=y
    )

    scaler = StandardScaler()
    X_train = scaler.fit_transform(X_train)
    X_test = scaler.transform(X_test)

    return X_train, X_test, y_train, y_test, scaler


def scale_features(X: np.ndarray, scaler: StandardScaler) -> np.ndarray:
    """Apply existing scaler to new data."""
    return scaler.transform(X.astype(np.float32))
