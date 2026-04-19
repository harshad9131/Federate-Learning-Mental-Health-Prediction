"""
Federated Clients API endpoints.

GET /clients       — Return all client states + aggregation status
GET /clients/{id}  — Return a single client's details
"""

import sys
from pathlib import Path
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/clients", tags=["clients"])


def _ensure_federated_import():
    """Ensure the federated module is importable."""
    backend_dir = Path(__file__).resolve().parent.parent.parent
    if str(backend_dir) not in sys.path:
        sys.path.insert(0, str(backend_dir))


@router.get("")
def get_all_clients():
    """Return all client states, current round, and aggregation status."""
    _ensure_federated_import()
    from federated.server import get_client_states
    return get_client_states()


@router.get("/{client_id}")
def get_client(client_id: int):
    """Return a single client's details by client_id (1-indexed)."""
    _ensure_federated_import()
    from federated.server import get_client_states

    data = get_client_states()
    for client in data["clients"]:
        if client["client_id"] == client_id:
            return client

    raise HTTPException(status_code=404, detail=f"Client {client_id} not found")
