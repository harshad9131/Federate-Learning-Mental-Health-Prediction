"""
Training utilities: train one client round and compute metrics (accuracy, precision, recall, F1).
"""

import numpy as np
from tensorflow import keras
from sklearn.metrics import precision_recall_fscore_support, accuracy_score, confusion_matrix


def train_one_round(
    model: keras.Model,
    X: np.ndarray,
    y: np.ndarray,
    epochs: int = 5,
    batch_size: int = 32,
    verbose: int = 0,
) -> dict:
    """
    Train the model for one round on (X, y). Returns history and final loss.
    """
    history = model.fit(
        X, y,
        epochs=epochs,
        batch_size=min(batch_size, len(X)),
        verbose=verbose,
    )
    loss = float(history.history["loss"][-1])
    acc = float(history.history["accuracy"][-1])
    return {"loss": loss, "accuracy": acc, "history": history}


def evaluate_metrics(
    model: keras.Model,
    X: np.ndarray,
    y: np.ndarray,
) -> dict:
    """
    Compute accuracy, precision, recall, F1 (macro), and confusion matrix.
    """
    y_pred_proba = model.predict(X, verbose=0)
    y_pred = np.argmax(y_pred_proba, axis=1)
    acc = accuracy_score(y, y_pred)
    precision, recall, f1, _ = precision_recall_fscore_support(
        y, y_pred, average="macro", zero_division=0
    )
    cm = confusion_matrix(y, y_pred)
    loss = model.evaluate(X, y, verbose=0)
    if isinstance(loss, list):
        loss = loss[0]
    return {
        "accuracy": float(acc),
        "precision": float(precision),
        "recall": float(recall),
        "f1_score": float(f1),
        "loss": float(loss),
        "confusion_matrix": cm.tolist(),
    }
