"""
Custom Federated Averaging strategy with:
- Differential privacy noise addition to aggregated weights
- Model versioning after each round
"""

import numpy as np
from typing import Dict, List, Optional, Tuple, Union
from logging import WARNING

import flwr as fl
from flwr.common import (
    FitRes,
    Parameters,
    Scalar,
    ndarrays_to_parameters,
    parameters_to_ndarrays,
)
from flwr.server.client_proxy import ClientProxy


class DPFedAvg(fl.server.strategy.FedAvg):
    """
    Federated Averaging with optional Differential Privacy.
    Adds Gaussian noise to aggregated parameters after each round.
    """

    def __init__(
        self,
        dp_noise_std: float = 0.01,
        *args,
        **kwargs,
    ):
        super().__init__(*args, **kwargs)
        self.dp_noise_std = dp_noise_std
        self.current_round = 0

    def aggregate_fit(
        self,
        server_round: int,
        results: List[Tuple[ClientProxy, FitRes]],
        failures: List[Union[Tuple[ClientProxy, FitRes], BaseException]],
    ) -> Tuple[Optional[Parameters], Dict[str, Scalar]]:
        """Aggregate fit results and add DP noise."""
        self.current_round = server_round

        # Standard FedAvg aggregation
        aggregated_parameters, aggregated_metrics = super().aggregate_fit(
            server_round, results, failures
        )

        if aggregated_parameters is not None and self.dp_noise_std > 0:
            # Add differential privacy noise
            ndarrays = parameters_to_ndarrays(aggregated_parameters)
            noisy_ndarrays = []
            for arr in ndarrays:
                noise = np.random.normal(0, self.dp_noise_std, arr.shape)
                noisy_ndarrays.append(arr + noise.astype(arr.dtype))
            aggregated_parameters = ndarrays_to_parameters(noisy_ndarrays)

        return aggregated_parameters, aggregated_metrics
