from fastapi.testclient import TestClient
from main import ML_SERVICE_SECRET, app

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_internal_auth_required():
    res = client.post("/internal/analyze", json={"assets": []})
    assert res.status_code == 401


def test_small_dataset_handled_safely():
    res = client.post(
        "/internal/analyze",
        headers={"X-ML-Secret": ML_SERVICE_SECRET},
        json={
            "assets": [
                {"symbol": "BTC", "price": 50000, "marketCap": 900e9, "volume24h": 30e9, "percentChange24h": 1.2},
                {"symbol": "ETH", "price": 1500, "marketCap": 180e9, "volume24h": 11e9, "percentChange24h": -0.5},
            ]
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["summary"]["totalAnalyzed"] == 2
    assert data["summary"]["anomalyCount"] == 0


def test_outlier_detected_and_missing_values_handled():
    normal_assets = [
        {
            "symbol": f"COIN{i}",
            "name": f"Coin {i}",
            "price": 10.0 + i,
            "marketCap": 1_000_000_000.0,
            "volume24h": 50_000_000.0,
            "percentChange24h": 0.5 * (i % 3),
            "percentChange7d": 2.0,
            "volumeChange24h": 5.0,
        }
        for i in range(12)
    ]
    # Inject extreme outlier + missing/zero fields
    normal_assets.append(
        {
            "symbol": "SPIKE",
            "name": "Spike Token",
            "price": 2.5,
            "marketCap": 100_000_000.0,
            "volume24h": 95_000_000.0,
            "percentChange24h": 85.0,
            "percentChange7d": None,
            "volumeChange24h": 420.0,
        }
    )
    normal_assets.append(
        {
            "symbol": "ZERO",
            "name": "Zero Mcap",
            "price": 0.1,
            "marketCap": 0.0,
            "volume24h": 1000.0,
            "percentChange24h": None,
        }
    )

    res = client.post(
        "/internal/analyze",
        headers={"X-ML-Secret": ML_SERVICE_SECRET},
        json={"contamination": 0.15, "assets": normal_assets},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["summary"]["totalAnalyzed"] == 14
    assert body["summary"]["anomalyCount"] >= 1
    spike = next(r for r in body["results"] if r["symbol"] == "SPIKE")
    assert spike["isAnomaly"] is True
    assert len(spike["explanation"]) > 10
