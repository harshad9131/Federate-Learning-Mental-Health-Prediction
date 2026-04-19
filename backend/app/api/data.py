"""
Data API: GET dataset info and optional sample. No raw user data exposed.
"""

from pathlib import Path

from fastapi import APIRouter, HTTPException

from app.ml.dataset import get_dataset_path, load_full_dataset

router = APIRouter(prefix="/data", tags=["data"])


@router.get("/info")
def data_info() -> dict:
    """Return dataset path and summary (row count, feature names). No raw data."""
    try:
        path = get_dataset_path()
        df = load_full_dataset(path)
        return {
            "path": path,
            "rows": len(df),
            "features": list(df.columns),
            "label_column": "mental_health_risk",
            "risk_distribution": df["mental_health_risk"].value_counts().to_dict(),
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
