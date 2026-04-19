"""
Prediction API — POST /predict, POST /predict/batch, GET /predict/history

Loads the global federated model (global_model.pkl) or falls back to
the centrally trained model (mental_health_model.pkl).
Uses SHAP for explainable AI predictions.
"""

import io
import json
import csv
from pathlib import Path
from typing import List, Optional

import numpy as np
import joblib
import shap
from fastapi import APIRouter, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.database.db import SessionLocal, PredictionHistory

# Path to saved models
BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
MODEL_PATH = BACKEND_DIR / "models" / "mental_health_model.pkl"
GLOBAL_MODEL_PATH = BACKEND_DIR / "models" / "global_model.pkl"

router = APIRouter(tags=["predict"])

# Global model cache — loaded once at startup
_model_bundle = None
_shap_explainer = None

RISK_LABELS = {0: "Low", 1: "Medium", 2: "High"}

FEATURE_COLUMNS = [
    "screen_time_hours",
    "daily_unlocks",
    "app_usage_social",
    "sleep_hours",
    "night_phone_usage",
    "call_frequency",
    "message_frequency",
]

FEATURE_DISPLAY_NAMES = {
    "screen_time_hours": "Screen Time",
    "daily_unlocks": "Daily Unlocks",
    "app_usage_social": "Social Media Usage",
    "sleep_hours": "Sleep Hours",
    "night_phone_usage": "Night Phone Usage",
    "call_frequency": "Call Frequency",
    "message_frequency": "Message Frequency",
}


class PredictRequest(BaseModel):
    screen_time_hours: float = Field(..., ge=0, le=24, description="Daily screen time in hours")
    daily_unlocks: float = Field(..., ge=0, le=500, description="Number of phone unlocks per day")
    app_usage_social: float = Field(..., ge=0, le=24, description="Social media usage in hours")
    sleep_hours: float = Field(..., ge=0, le=24, description="Average sleep hours")
    night_phone_usage: float = Field(..., ge=0, le=24, description="Night-time phone usage in hours")
    call_frequency: float = Field(..., ge=0, le=100, description="Calls per day")
    message_frequency: float = Field(..., ge=0, le=500, description="Messages per day")


class PredictResponse(BaseModel):
    risk_level: str
    confidence: float
    mental_health_score: int
    explanation: list
    shap_values: list


def load_model():
    """Load the best available model at startup. Prefers global_model.pkl (federated)."""
    global _model_bundle, _shap_explainer

    path = None
    if GLOBAL_MODEL_PATH.exists():
        path = GLOBAL_MODEL_PATH
    elif MODEL_PATH.exists():
        path = MODEL_PATH

    if path is None:
        print("WARNING: No model file found. Run training first.")
        return

    _model_bundle = joblib.load(path)
    print(f"Model loaded from {path}")

    # Initialize SHAP explainer
    _init_shap_explainer()


def _init_shap_explainer():
    """Initialize the SHAP explainer based on model type."""
    global _shap_explainer
    if _model_bundle is None:
        return

    model = _model_bundle["model"]
    scaler = _model_bundle["scaler"]
    model_class = type(model).__name__

    try:
        if model_class == "LogisticRegression":
            # LinearExplainer for linear models — fast and exact
            # Create a small background dataset from the scaler's mean
            background = np.zeros((1, len(FEATURE_COLUMNS)))
            _shap_explainer = shap.LinearExplainer(model, background)
            print(f"SHAP LinearExplainer initialized for {model_class}")
        elif model_class in ("RandomForestClassifier", "GradientBoostingClassifier"):
            # TreeExplainer for tree-based models — fast and exact
            _shap_explainer = shap.TreeExplainer(model)
            print(f"SHAP TreeExplainer initialized for {model_class}")
        else:
            # KernelExplainer as fallback — works with any model
            background = np.zeros((1, len(FEATURE_COLUMNS)))
            _shap_explainer = shap.KernelExplainer(model.predict_proba, background)
            print(f"SHAP KernelExplainer initialized for {model_class}")
    except Exception as e:
        print(f"Warning: Could not initialize SHAP explainer: {e}")
        _shap_explainer = None


def _get_model():
    """Return loaded model bundle or raise 503."""
    if _model_bundle is None:
        raise HTTPException(
            status_code=503,
            detail="Model not loaded. Run training first.",
        )
    return _model_bundle


def _compute_shap_values(X_scaled: np.ndarray, predicted_class: int) -> list:
    """Compute SHAP values for a single prediction and return top 5 features."""
    if _shap_explainer is None:
        return []

    try:
        shap_vals = _shap_explainer.shap_values(X_scaled)

        # Handle different SHAP output shapes
        if isinstance(shap_vals, list):
            # Multi-class: shap_vals is list of arrays, one per class
            class_shap = shap_vals[predicted_class][0]
        elif isinstance(shap_vals, np.ndarray) and shap_vals.ndim == 3:
            # Shape: (n_samples, n_features, n_classes)
            class_shap = shap_vals[0, :, predicted_class]
        elif isinstance(shap_vals, np.ndarray) and shap_vals.ndim == 2:
            class_shap = shap_vals[0]
        else:
            class_shap = np.zeros(len(FEATURE_COLUMNS))

        # Build SHAP results sorted by absolute impact
        results = []
        for i, col in enumerate(FEATURE_COLUMNS):
            results.append({
                "feature": FEATURE_DISPLAY_NAMES.get(col, col),
                "impact": round(float(class_shap[i]), 4),
            })

        # Sort by absolute impact (most impactful first)
        results.sort(key=lambda x: abs(x["impact"]), reverse=True)

        # Return top 5
        return results[:5]

    except Exception as e:
        print(f"SHAP computation error: {e}")
        return []


def _generate_explanation(shap_values: list, features: dict, x_scaled: np.ndarray) -> list:
    """Generate natural language explanations from SHAP values."""
    explanations = []

    for sv in shap_values:
        feature_name = sv["feature"]
        impact = sv["impact"]

        # Find the feature key and its scaled value
        col_key = None
        for k, v in FEATURE_DISPLAY_NAMES.items():
            if v == feature_name:
                col_key = k
                break

        idx = FEATURE_COLUMNS.index(col_key) if col_key and col_key in FEATURE_COLUMNS else -1
        scaled_val = float(x_scaled[idx]) if idx >= 0 else 0.0

        # Generate message based on SHAP direction and feature value
        direction = "increased" if impact > 0 else "decreased"
        abs_impact = abs(impact)

        if feature_name == "Screen Time":
            if impact > 0:
                msg = "High screen time contributed to increased risk"
            else:
                msg = "Low screen time reduced risk level"
        elif feature_name == "Sleep Hours":
            if impact > 0:
                msg = "Sleep pattern increased risk probability"
            else:
                msg = "Good sleep hours reduced risk"
        elif feature_name == "Night Phone Usage":
            if impact > 0:
                msg = "High night phone usage influenced higher risk"
            else:
                msg = "Low night usage is a positive indicator"
        elif feature_name == "Social Media Usage":
            if impact > 0:
                msg = "High social media usage contributed to risk"
            else:
                msg = "Low social media usage is a positive factor"
        elif feature_name == "Daily Unlocks":
            if impact > 0:
                msg = "Frequent phone unlocks indicate higher engagement stress"
            else:
                msg = "Low unlock frequency is a positive indicator"
        elif feature_name == "Call Frequency":
            if impact > 0:
                msg = "Call frequency pattern contributed to risk"
            else:
                msg = "Active call frequency shows social engagement"
        elif feature_name == "Message Frequency":
            if impact > 0:
                msg = "High messaging frequency influenced the prediction"
            else:
                msg = "Messaging pattern had a positive influence"
        else:
            msg = f"{feature_name} {direction} risk prediction"

        explanations.append({
            "feature": feature_name,
            "message": msg,
            "importance": round(abs_impact * 100, 1),
            "impact": round(impact, 4),
            "direction": "positive" if impact > 0 else "negative",
        })

    return explanations


def _predict_single(features: dict) -> dict:
    """Run prediction for a single set of features with SHAP explanation."""
    bundle = _get_model()
    model = bundle["model"]
    scaler = bundle["scaler"]

    values = [features[k] for k in FEATURE_COLUMNS]
    X = np.array([values], dtype=np.float64)
    X_scaled = scaler.transform(X)

    # Predict
    prediction = model.predict(X_scaled)[0]
    probabilities = model.predict_proba(X_scaled)[0]

    risk_level = RISK_LABELS[int(prediction)]
    confidence = float(probabilities[int(prediction)])

    # Mental health score (0-100): higher = more risk
    mental_health_score = int(round(probabilities[0] * 0 + probabilities[1] * 50 + probabilities[2] * 100))

    # SHAP values
    shap_values = _compute_shap_values(X_scaled, int(prediction))

    # Generate explanations from SHAP
    if shap_values:
        explanation = _generate_explanation(shap_values, features, X_scaled[0])
    else:
        # Fallback: use feature importances if available (RandomForest)
        explanation = _fallback_explanation(model, features, X_scaled[0])

    return {
        "risk_level": risk_level,
        "confidence": round(confidence * 100, 1),
        "mental_health_score": mental_health_score,
        "explanation": explanation,
        "shap_values": shap_values,
    }


def _fallback_explanation(model, features: dict, x_scaled: np.ndarray) -> list:
    """Fallback explanation using feature importances (for tree models)."""
    explanations = []
    try:
        importances = model.feature_importances_
    except AttributeError:
        try:
            importances = np.abs(model.coef_[0])
        except Exception:
            return []

    for i, col in enumerate(FEATURE_COLUMNS):
        explanations.append({
            "feature": FEATURE_DISPLAY_NAMES.get(col, col),
            "message": f"{FEATURE_DISPLAY_NAMES.get(col, col)} influenced the prediction",
            "importance": round(float(importances[i]) * 100, 1),
            "impact": 0.0,
            "direction": "neutral",
        })
    explanations.sort(key=lambda x: x["importance"], reverse=True)
    return explanations[:5]


def _save_prediction(features: dict, result: dict):
    """Save prediction to SQLite history."""
    db = SessionLocal()
    try:
        record = PredictionHistory(
            screen_time_hours=features["screen_time_hours"],
            daily_unlocks=features["daily_unlocks"],
            app_usage_social=features["app_usage_social"],
            sleep_hours=features["sleep_hours"],
            night_phone_usage=features["night_phone_usage"],
            call_frequency=features["call_frequency"],
            message_frequency=features["message_frequency"],
            risk_level=result["risk_level"],
            confidence=result["confidence"],
            mental_health_score=result["mental_health_score"],
            explanation=json.dumps(result["explanation"]),
        )
        db.add(record)
        db.commit()
    finally:
        db.close()


# ──────────────── ENDPOINTS ────────────────


@router.post("/predict", response_model=PredictResponse)
def predict(request: PredictRequest) -> dict:
    """Predict mental health risk with SHAP explanation."""
    features = {
        "screen_time_hours": request.screen_time_hours,
        "daily_unlocks": request.daily_unlocks,
        "app_usage_social": request.app_usage_social,
        "sleep_hours": request.sleep_hours,
        "night_phone_usage": request.night_phone_usage,
        "call_frequency": request.call_frequency,
        "message_frequency": request.message_frequency,
    }
    result = _predict_single(features)
    _save_prediction(features, result)
    return result


@router.post("/predict/batch")
async def predict_batch(file: UploadFile = File(...)):
    """Batch predict from uploaded CSV file."""
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a CSV file")

    content = await file.read()
    text = content.decode("utf-8")
    reader = csv.DictReader(io.StringIO(text))

    results = []
    for i, row in enumerate(reader):
        try:
            features = {col: float(row.get(col, 0)) for col in FEATURE_COLUMNS}
            result = _predict_single(features)
            result["user"] = i + 1
            results.append(result)
        except Exception as e:
            results.append({"user": i + 1, "error": str(e)})

    return {"predictions": results, "total": len(results)}


@router.get("/predict/batch/template")
def batch_template():
    """Return a CSV template for batch prediction."""
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(FEATURE_COLUMNS)
    writer.writerow([5.0, 80, 2.0, 7.0, 0.5, 6, 35])
    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=batch_template.csv"},
    )


@router.get("/predict/history")
def get_history(limit: int = 50):
    """Return recent prediction history."""
    db = SessionLocal()
    try:
        records = (
            db.query(PredictionHistory)
            .order_by(PredictionHistory.created_at.desc())
            .limit(limit)
            .all()
        )
        return [
            {
                "id": r.id,
                "screen_time_hours": r.screen_time_hours,
                "daily_unlocks": r.daily_unlocks,
                "app_usage_social": r.app_usage_social,
                "sleep_hours": r.sleep_hours,
                "night_phone_usage": r.night_phone_usage,
                "call_frequency": r.call_frequency,
                "message_frequency": r.message_frequency,
                "risk_level": r.risk_level,
                "confidence": r.confidence,
                "mental_health_score": r.mental_health_score,
                "explanation": json.loads(r.explanation) if r.explanation else [],
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in records
        ]
    finally:
        db.close()


@router.delete("/predict/history")
def clear_history():
    """Clear all prediction history."""
    db = SessionLocal()
    try:
        db.query(PredictionHistory).delete()
        db.commit()
        return {"message": "History cleared"}
    finally:
        db.close()
