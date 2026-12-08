from datetime import datetime, timezone
import math
from typing import Dict, List, Tuple
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import RobustScaler

from app.schemas.anomaly import AnalyzeResponse, AnalyzeSummary, AnomalyResult, AssetInput, UnusualFeature

FEATURE_LABELS: Dict[str, str] = {
    "abs_change_24h": "24h Price Movement Magnitude (%)",
    "percent_change_24h": "24h Price Change (%)",
    "percent_change_7d": "7d Price Change (%)",
    "vol_mcap_ratio": "Volume-to-Market-Cap Ratio",
    "log_volume_24h": "24h Trading Volume (log1p)",
    "volume_change_24h": "24h Volume Change (%)",
}


def _safe_float(val: object, default: float = np.nan) -> float:
    if val is None:
        return default
    try:
        num = float(val)
        if math.isnan(num) or math.isinf(num):
            return default
        return num
    except (TypeError, ValueError):
        return default


def _build_feature_frame(assets: List[AssetInput]) -> pd.DataFrame:
    rows = []
    for asset in assets:
        market_cap = max(_safe_float(asset.marketCap, 0.0), 0.0)
        volume_24h = max(_safe_float(asset.volume24h, 0.0), 0.0)
        pct_24h = _safe_float(asset.percentChange24h, np.nan)
        pct_7d = _safe_float(asset.percentChange7d, np.nan)
        vol_chg_24h = _safe_float(asset.volumeChange24h, np.nan)

        if asset.volumeToMarketCapRatio is not None and not math.isnan(_safe_float(asset.volumeToMarketCapRatio)):
            vol_mcap = max(_safe_float(asset.volumeToMarketCapRatio, 0.0), 0.0)
        else:
            vol_mcap = (volume_24h / market_cap) if market_cap > 0 else 0.0

        rows.append(
            {
                "symbol": asset.symbol,
                "name": asset.name or asset.symbol,
                "lastUpdated": asset.lastUpdated,
                "percent_change_24h": pct_24h,
                "abs_change_24h": abs(pct_24h) if not math.isnan(pct_24h) else np.nan,
                "percent_change_7d": pct_7d,
                "vol_mcap_ratio": vol_mcap,
                "log_volume_24h": float(np.log1p(volume_24h)),
                "volume_change_24h": vol_chg_24h,
            }
        )

    df = pd.DataFrame(rows)
    feature_cols = list(FEATURE_LABELS.keys())
    for col in feature_cols:
        median_val = df[col].median(skipna=True)
        fill_val = 0.0 if pd.isna(median_val) else float(median_val)
        df[col] = df[col].fillna(fill_val)
    return df


def _compute_z_scores(df: pd.DataFrame, feature_cols: List[str]) -> pd.DataFrame:
    z_df = pd.DataFrame(index=df.index)
    for col in feature_cols:
        series = df[col].astype(float)
        mean = series.mean()
        std = series.std(ddof=0)
        if std == 0 or pd.isna(std):
            z_df[col] = 0.0
        else:
            z_df[col] = (series - mean) / std
    return z_df


def _classify_label(unusual: List[UnusualFeature], is_anomaly: bool) -> str:
    if not is_anomaly:
        return "Normal market behavior"

    names = {u.feature for u in unusual}
    has_vol = "log_volume_24h" in names or "volume_change_24h" in names
    has_price = "abs_change_24h" in names or "percent_change_24h" in names or "percent_change_7d" in names
    has_ratio = "vol_mcap_ratio" in names

    active_groups = sum([has_vol, has_price, has_ratio])
    if active_groups >= 2:
        return "Multiple unusual indicators"
    if has_ratio:
        return "Unusual volume-to-market-cap ratio"
    if has_vol:
        return "Unusual volume activity"
    if has_price:
        return "Unusual price movement"
    return "Statistical outlier"


def _build_explanation(symbol: str, is_anomaly: bool, unusual: List[UnusualFeature], score: float) -> str:
    if not is_anomaly:
        return (
            f"{symbol} falls within typical cross-market statistical ranges for this snapshot "
            f"(Isolation Forest score: {score:.3f})."
        )

    if not unusual:
        return (
            f"{symbol} was flagged as a multivariate statistical outlier by Isolation Forest "
            f"(score: {score:.3f}), indicating an unusual combination of market metrics rather than a single extreme value."
        )

    parts = []
    for u in unusual[:3]:
        dir_word = "above" if u.direction == "high" else "below"
        z_str = f"{abs(u.zScore):.1f}σ {dir_word} peer mean" if u.zScore is not None else dir_word
        parts.append(f"{u.label} ({z_str})")

    return (
        f"{symbol} was flagged as a statistical outlier (score: {score:.3f}) driven by "
        + ", ".join(parts)
        + ". This reflects unusual observed activity, not a prediction of future price direction."
    )


def detect_anomalies(assets: List[AssetInput], contamination: float = 0.12) -> AnalyzeResponse:
    now_iso = datetime.now(timezone.utc).isoformat()

    if len(assets) == 0:
        return AnalyzeResponse(
            results=[],
            summary=AnalyzeSummary(
                totalAnalyzed=0,
                anomalyCount=0,
                contamination=contamination,
                model="IsolationForest(n_estimators=150, scaler=RobustScaler)",
                methodologyNote="No assets provided for analysis.",
                generatedAt=now_iso,
            ),
        )

    if len(assets) < 5:
        results = [
            AnomalyResult(
                symbol=a.symbol,
                name=a.name or a.symbol,
                isAnomaly=False,
                anomalyScore=0.0,
                severity="normal",
                label="Insufficient peer sample",
                explanation=(
                    f"At least 5 assets are required for cross-sectional Isolation Forest analysis "
                    f"(received {len(assets)})."
                ),
                unusualFeatures=[],
                timestamp=a.lastUpdated or now_iso,
            )
            for a in assets
        ]
        return AnalyzeResponse(
            results=results,
            summary=AnalyzeSummary(
                totalAnalyzed=len(assets),
                anomalyCount=0,
                contamination=contamination,
                model="IsolationForest (skipped: insufficient sample size)",
                methodologyNote="Cross-sectional outlier detection requires at least 5 assets.",
                generatedAt=now_iso,
            ),
        )

    df = _build_feature_frame(assets)
    feature_cols = list(FEATURE_LABELS.keys())

    scaler = RobustScaler()
    scaled_matrix = scaler.fit_transform(df[feature_cols].values)

    model = IsolationForest(
        n_estimators=150,
        contamination=contamination,
        random_state=42,
    )
    preds = model.fit_predict(scaled_matrix)
    # decision_function: higher = more normal, negative = outlier.
    # Invert & shift so higher anomalyScore (0..1+) means more unusual.
    raw_decision = model.decision_function(scaled_matrix)
    z_scores = _compute_z_scores(df, feature_cols)

    results: List[AnomalyResult] = []
    anomaly_count = 0

    for idx, row in df.iterrows():
        is_anomaly = bool(preds[idx] == -1)
        if is_anomaly:
            anomaly_count += 1

        # Normalize decision score to intuitive 0..1 range (approx)
        anomaly_score = float(max(0.0, min(1.0, 0.5 - raw_decision[idx])))

        if not is_anomaly:
            severity = "normal"
        elif anomaly_score >= 0.62:
            severity = "high"
        else:
            severity = "moderate"

        unusual: List[UnusualFeature] = []
        ranked_features: List[Tuple[str, float, float]] = []
        for col in feature_cols:
            z_val = float(z_scores.loc[idx, col])
            raw_val = float(row[col])
            ranked_features.append((col, z_val, raw_val))

        ranked_features.sort(key=lambda item: abs(item[1]), reverse=True)
        for col, z_val, raw_val in ranked_features:
            if abs(z_val) >= 1.5:
                direction = "high" if z_val > 0 else "low"
                unusual.append(
                    UnusualFeature(
                        feature=col,
                        label=FEATURE_LABELS[col],
                        value=round(raw_val, 6),
                        zScore=round(z_val, 2),
                        direction=direction,
                    )
                )

        label = _classify_label(unusual, is_anomaly)
        explanation = _build_explanation(row["symbol"], is_anomaly, unusual, anomaly_score)

        results.append(
            AnomalyResult(
                symbol=row["symbol"],
                name=row["name"],
                isAnomaly=is_anomaly,
                anomalyScore=round(anomaly_score, 4),
                severity=severity,
                label=label,
                explanation=explanation,
                unusualFeatures=unusual,
                timestamp=row["lastUpdated"] or now_iso,
            )
        )

    results.sort(key=lambda r: (not r.isAnomaly, -r.anomalyScore))

    return AnalyzeResponse(
        results=results,
        summary=AnalyzeSummary(
            totalAnalyzed=len(results),
            anomalyCount=anomaly_count,
            contamination=contamination,
            model="IsolationForest(n_estimators=150, scaler=RobustScaler)",
            methodologyNote=(
                "Isolation Forest identifies cross-sectional statistical outliers across price movement, "
                "trading volume, and volume-to-market-cap ratio. Feature-level explanations are derived "
                "separately using z-score deviations from the peer group mean. Outliers do not predict future price direction."
            ),
            generatedAt=now_iso,
        ),
    )
