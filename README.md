# 🧠 MindSense — Federated Mental Health Risk Prediction

**MindSense** is a smart, privacy-first application that predicts mental health risk levels based on your daily smartphone usage patterns.

## 🤔 What does it do in simple words?
MindSense looks at your daily phone habits—like your total screen time, how often you unlock your phone, your social media usage, and your sleep hours. Based on these metrics, our AI predicts your risk for mental health strain (Low, Medium, or High). 

It doesn’t just give you a prediction; it **explains why**. It tells you exactly which habits (like late-night phone usage or lack of sleep) are increasing your risk and which ones are keeping you healthy, acting as your personal digital wellness guide.

## 🛡️ How does it work (and protect your privacy)? 
Traditional AI sends your personal data to a central server to learn. We use a cutting-edge approach called **Federated Learning** to ensure your data is always 100% private. Here's how it works simply:
1. **Your data never leaves your device:** The AI model comes to your device and learns from your phone habits locally.
2. **Only "smart patterns" are shared:** After the AI learns from your data, it only sends its newly acquired "knowledge" (abstract patterns) back to our main server. It **never** sends your actual personal data.
3. **Collective intelligence:** The central server combines this anonymous knowledge from all users to create a smarter AI that helps everyone—without ever exposing anyone's private information!

*(For developers and data scientists, you can read the technical architecture and setup instructions below.)*

---

## 🏗️ Architecture

```
┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│  Client 1   │   │  Client 2   │   │  Client N   │
│ Local Data  │   │ Local Data  │   │ Local Data  │
│ Local Train │   │ Local Train │   │ Local Train │
└──────┬──────┘   └──────┬──────┘   └──────┬──────┘
       │                 │                 │
       │     Model Weights (not data)      │
       └────────────┬────┼────────────────┘
                    ▼    ▼
            ┌───────────────────┐
            │   Flower Server   │
            │  FedAvg + DP Noise│
            │  Weight Aggregation│
            └────────┬──────────┘
                     ▼
            ┌───────────────────┐
            │  Global Model     │
            │  global_model.pkl │
            └────────┬──────────┘
                     ▼
            ┌───────────────────┐
            │   FastAPI Backend │
            │  /predict (SHAP)  │
            │  /federated/train │
            └────────┬──────────┘
                     ▼
            ┌───────────────────┐
            │  React Frontend   │
            │  Glassmorphism UI │
            └───────────────────┘
```

---

## 🌟 Features

### 🔒 Federated Learning (Privacy-Preserving)
- **Flower framework** for distributed training
- Simulated multi-client training (2–10 clients)
- **FedAvg** weight aggregation
- **Differential Privacy** — configurable Gaussian noise on aggregated weights
- **Model versioning** — each training session saves a new global model version
- Training dashboard with controls, progress, and round history

### 🧠 SHAP Explainable AI
- Real **SHAP values** for every prediction (not just feature importances)
- **Signed impact** showing direction: positive = increases risk, negative = decreases risk
- Top 5 most influential features per prediction
- **Bidirectional impact bars** in the UI (red → increases risk, green → decreases risk)
- Adapts to model type: `TreeExplainer` for RandomForest, `LinearExplainer` for LogisticRegression

### 📊 Prediction System
- Single prediction with 7 smartphone metrics
- Batch CSV prediction with download
- Prediction history with timestamps
- Data insights with Chart.js visualizations

### ✨ Premium UI
- Dark glassmorphism design
- Framer Motion animations
- Animated SVG score gauge
- Responsive layout

---

## 🛠️ Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Backend** | Python 3.10+, FastAPI, scikit-learn, Flower (flwr) |
| **Explainability** | SHAP (TreeExplainer / LinearExplainer) |
| **Frontend** | React 18, Vite, TailwindCSS, Chart.js, Framer Motion |
| **Database** | SQLite (predictions + training history) |
| **ML Models** | RandomForest (centralized), LogisticRegression (federated) |
| **Privacy** | Differential Privacy via noise addition |

---

## 🚀 How to Run

### Prerequisites
- **Python 3.10+** with pip
- **Node.js 18+** with npm

### Step 1: Install Backend Dependencies

```bash
cd backend
pip install -r requirements.txt
```

### Step 2: Start the Backend

```bash
cd backend
python -m uvicorn app.main:app --reload
```

**API**: http://localhost:8000  
**Docs**: http://localhost:8000/docs

### Step 3: Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

**App**: http://localhost:5173

### Step 4: (Optional) Run Federated Training

**Via the UI:**
1. Open http://localhost:5173
2. Click **Training** tab
3. Configure rounds, clients, and DP noise
4. Click **Start Federated Training**

**Via API:**
```bash
curl -X POST http://localhost:8000/federated/train \
  -H "Content-Type: application/json" \
  -d '{"num_rounds": 3, "num_clients": 5, "dp_noise_std": 0.01}'
```

After training, the global model is saved to `backend/models/global_model.pkl` and automatically loaded for predictions.

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/predict` | Single prediction with SHAP explanation |
| `POST` | `/predict/batch` | Batch prediction from CSV upload |
| `GET` | `/predict/history` | Prediction history |
| `DELETE` | `/predict/history` | Clear history |
| `POST` | `/federated/train` | Start federated training |
| `GET` | `/federated/status` | Training status + history |
| `GET` | `/model/info` | Current model info + version |
| `GET` | `/health` | Health check |

### Example: Prediction with SHAP

```bash
curl -X POST http://localhost:8000/predict \
  -H "Content-Type: application/json" \
  -d '{
    "screen_time_hours": 7,
    "daily_unlocks": 150,
    "app_usage_social": 4,
    "sleep_hours": 5,
    "night_phone_usage": 1.2,
    "call_frequency": 3,
    "message_frequency": 90
  }'
```

**Response:**
```json
{
  "risk_level": "High",
  "confidence": 56.1,
  "mental_health_score": 78,
  "explanation": [
    {"feature": "Social Media Usage", "message": "High social media usage contributed to risk", "importance": 15.1, "impact": 0.1512, "direction": "positive"},
    {"feature": "Call Frequency", "message": "Call frequency pattern contributed to risk", "importance": 9.4, "impact": 0.0936, "direction": "positive"},
    {"feature": "Night Phone Usage", "message": "Low night usage is a positive indicator", "importance": 6.2, "impact": -0.0618, "direction": "negative"}
  ],
  "shap_values": [
    {"feature": "Social Media Usage", "impact": 0.1512},
    {"feature": "Call Frequency", "impact": 0.0936},
    {"feature": "Daily Unlocks", "impact": 0.0903},
    {"feature": "Sleep Hours", "impact": 0.0763},
    {"feature": "Night Phone Usage", "impact": -0.0618}
  ]
}
```

---

## 📁 Project Structure

```
federated-mental-health/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI app (v3.0.0)
│   │   ├── api/
│   │   │   ├── predict.py           # /predict with SHAP
│   │   │   ├── federated.py         # /federated/train, /status, /model/info
│   │   │   └── data.py              # /data/info
│   │   └── database/
│   │       └── db.py                # PredictionHistory + TrainingRound + ModelVersion
│   ├── federated/
│   │   ├── model.py                 # LogisticRegression with get/set_parameters
│   │   ├── client.py                # Flower NumPyClient
│   │   ├── server.py                # FL simulation server
│   │   └── strategy.py              # FedAvg + Differential Privacy
│   ├── models/
│   │   ├── mental_health_model.pkl  # Centrally-trained model (fallback)
│   │   └── global_model.pkl         # Federated global model (after FL training)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── pages/
│   │   │   ├── Prediction.jsx       # SHAP bidirectional impact bars
│   │   │   ├── BatchUpload.jsx
│   │   │   ├── History.jsx
│   │   │   ├── Insights.jsx
│   │   │   └── FederatedDashboard.jsx  # FL training controls + charts
│   │   ├── components/
│   │   │   ├── Navbar.jsx           # 5 tabs including Training
│   │   │   ├── AnimatedBackground.jsx
│   │   │   └── Charts.jsx
│   │   └── api/api.js
│   └── package.json
├── notebooks/
│   └── model_training.ipynb
├── dataset/
│   ├── smartphone_usage.csv
│   └── generate_dataset.py
└── README.md
```

---

## 🔬 How Federated Learning Works

1. Dataset is **partitioned** across N simulated clients (no client sees all data)
2. Each client **trains a LogisticRegression model locally** on its partition
3. Only **model weights** (coefficients + intercepts) are sent to the server
4. Server runs **FedAvg** — weighted average of all client weights
5. **Differential Privacy noise** (configurable σ) is added to aggregated weights
6. Updated global model is **distributed back** to all clients
7. Process repeats for configured number of rounds
8. Final global model is saved as `global_model.pkl`

### Privacy Guarantees
- **Raw data never leaves the client** — only model weight vectors are shared
- **Differential Privacy** adds Gaussian noise (σ = 0.01 default) to aggregated weights
- Weight vectors contain no individual data points

---

## 📊 Input Fields

| # | Field | Range | Description |
|---|-------|-------|-------------|
| 1 | Screen Time | 0–24h | Daily screen time |
| 2 | Daily Unlocks | 0–500 | Phone unlocks per day |
| 3 | Social Media Usage | 0–24h | Social app time |
| 4 | Sleep Hours | 0–24h | Average daily sleep |
| 5 | Night Phone Usage | 0–24h | Night-time phone use |
| 6 | Call Frequency | 0–100 | Calls per day |
| 7 | Message Frequency | 0–500 | Messages per day |

---

## 📄 License

MIT.
