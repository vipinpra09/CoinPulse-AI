# PulseDetect — ML Anomaly Detection Methodology

PulseDetect (`ml-service/app/services/detector.py`) is a Python FastAPI microservice using **Scikit-learn's Isolation Forest** to flag unusual cross-sectional market observations.

## Pipeline

1. **Input Validation & Preprocessing:**
   - Receives validated market snapshots from the Node.js backend.
   - Replaces `NaN`, `Infinity`, and missing values safely; imputes missing numeric features using the cross-sectional median.
   - Guards zero denominators when computing `volume_24h / market_cap`.
   - Skips model fitting cleanly if fewer than 5 assets are provided (`Insufficient peer sample`).
2. **Feature Engineering (6 features):**
   - `percent_change_24h`: 24-hour price change (%)
   - `abs_change_24h`: Magnitude of 24-hour price move (`|percent_change_24h|`)
   - `percent_change_7d`: 7-day price change (%)
   - `vol_mcap_ratio`: `volume_24h / market_cap`
   - `log_volume_24h`: `log(1 + volume_24h)`
   - `volume_change_24h`: 24-hour volume change (%)
3. **Scaling & Model Fitting:**
   - Applies `RobustScaler` (median/IQR scaling) to avoid extreme crypto outliers distorting feature scaling.
   - Fits `IsolationForest(n_estimators=150, contamination=0.12, random_state=42)`.
   - Converts `decision_function` output to an intuitive `anomalyScore` where higher values indicate stronger statistical deviation.
4. **Statistical Explanations:**
   - Because Isolation Forest does not natively output feature-level attributions, CoinPulse computes per-feature z-scores against the peer group mean and highlights features with `|z| >= 1.5`.

## Limitations & Honesty Statement

- Isolation Forest detects **unusual cross-sectional observations** in the current snapshot, **not** future price direction, market manipulation, or fraud.
- An anomaly flag is **not** a trading signal or investment recommendation.
- Because the dataset is unlabeled, no supervised predictive accuracy metric is claimed.
