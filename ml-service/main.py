import os
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, status

from app.schemas.anomaly import AnalyzeRequest, AnalyzeResponse
from app.services.detector import detect_anomalies

load_dotenv()

ML_SERVICE_SECRET = os.getenv("ML_SERVICE_SECRET", "dev-internal-ml-secret")

app = FastAPI(
    title="CoinPulse PulseDetect ML Service",
    version="1.0.0",
    docs_url=None,
    redoc_url=None,
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "coinpulse-ml-service",
        "model": "IsolationForest",
    }


@app.post("/internal/analyze", response_model=AnalyzeResponse)
def analyze(
    payload: AnalyzeRequest,
    x_ml_secret: str | None = Header(default=None, alias="X-ML-Secret"),
):
    if not x_ml_secret or x_ml_secret != ML_SERVICE_SECRET:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized internal service request",
        )

    return detect_anomalies(payload.assets, contamination=payload.contamination)
