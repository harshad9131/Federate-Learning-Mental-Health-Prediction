"""
Entry point to run the Flower federated server. From backend directory:
  python federated_server.py
"""
from app.ml.federated_server import run_server

if __name__ == "__main__":
    run_server(num_rounds=5, min_fit_clients=2, min_available_clients=2)
