"""
Neural network model for mental health risk classification (3 classes: low, medium, high).
Input: 10 smartphone usage features. Output: softmax over 3 classes.
"""

import numpy as np
from tensorflow import keras
from tensorflow.keras import layers

NUM_FEATURES = 10
NUM_CLASSES = 3  # 0=low, 1=medium, 2=high


def build_model(input_dim: int = NUM_FEATURES, num_classes: int = NUM_CLASSES) -> keras.Model:
    """
    Build a small feedforward classifier.
    Architecture: Input -> Dense(64, relu) -> Dense(32, relu) -> Dense(3, softmax).
    """
    model = keras.Sequential([
        layers.Input(shape=(input_dim,)),
        layers.Dense(64, activation="relu", name="dense_1"),
        layers.Dense(32, activation="relu", name="dense_2"),
        layers.Dense(num_classes, activation="softmax", name="output"),
    ], name="mental_health_classifier")
    model.compile(
        optimizer=keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    return model


def get_weights_as_numpy(model: keras.Model) -> list:
    """Return list of numpy arrays (one per layer with weights) for Flower aggregation."""
    return [np.array(w) for w in model.get_weights()]


def set_weights_from_numpy(model: keras.Model, weights: list) -> None:
    """Set model weights from list of numpy arrays (from server)."""
    model.set_weights(weights)
