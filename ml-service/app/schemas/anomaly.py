from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class AssetInput(BaseModel):
    symbol: str
    name: Optional[str] = None
    price: Optional[float] = 0.0
    marketCap: Optional[float] = 0.0
    volume24h: Optional[float] = 0.0
    volumeToMarketCapRatio: Optional[float] = None
    percentChange1h: Optional[float] = None
    percentChange24h: Optional[float] = None
    percentChange7d: Optional[float] = None
    percentChange30d: Optional[float] = None
    volumeChange24h: Optional[float] = None
    lastUpdated: Optional[str] = None


class AnalyzeRequest(BaseModel):
    assets: List[AssetInput] = Field(..., max_length=250)
    contamination: float = Field(default=0.12, ge=0.02, le=0.35)


class UnusualFeature(BaseModel):
    feature: str
    label: str
    value: Optional[float]
    zScore: Optional[float]
    direction: Literal["high", "low", "normal"]


class AnomalyResult(BaseModel):
    symbol: str
    name: Optional[str] = None
    isAnomaly: bool
    anomalyScore: float
    severity: Literal["normal", "moderate", "high"]
    label: str
    explanation: str
    unusualFeatures: List[UnusualFeature]
    timestamp: str


class AnalyzeSummary(BaseModel):
    totalAnalyzed: int
    anomalyCount: int
    contamination: float
    model: str
    methodologyNote: str
    generatedAt: str


class AnalyzeResponse(BaseModel):
    results: List[AnomalyResult]
    summary: AnalyzeSummary
