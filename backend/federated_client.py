"""
Entry point to run a Flower federated client. From backend directory:
  set FL_CLIENT_ID=0
  python federated_client.py
Run multiple clients in separate terminals with FL_CLIENT_ID=0, 1, 2, ...
"""
import os
from app.ml.federated_client import run_client

if __name__ == "__main__":
    cid = int(os.environ.get("FL_CLIENT_ID", "0"))
    run_client(client_id=cid, server_address="localhost:8080", num_clients=5, epochs_per_round=5)
