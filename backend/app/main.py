"""
Federated Mental Health Detection — FastAPI application.
Serves prediction, batch prediction, history, federated training, and model info APIs.
Loads pre-trained model at startup for fast predictions.
"""

import sys
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.predict import router as predict_router, load_model
from app.api.data import router as data_router
from app.api.federated import router as federated_router
from app.api.clients import router as clients_router
from app.database.db import init_db

# Ensure the backend dir is in sys.path so federated module can be imported
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

app = FastAPI(
    title="MindSense — Federated Mental Health Prediction API",
    description="Privacy-preserving mental health risk prediction using Federated Learning + SHAP Explainable AI.",
    version="3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(predict_router)
app.include_router(data_router)
app.include_router(federated_router)
app.include_router(clients_router)


@app.on_event("startup")
def startup():
    init_db()
    load_model()


@app.get("/")
def root():
    return {
        "service": "MindSense — Federated Mental Health Prediction",
        "version": "3.0.0",
        "docs": "/docs",
        "endpoints": [
            "/predict",
            "/predict/batch",
            "/predict/history",
            "/federated/train",
            "/federated/status",
            "/clients",
            "/clients/{id}",
            "/model/info",
        ],
    }


@app.get("/health")
def health():
    return {"status": "ok"}
