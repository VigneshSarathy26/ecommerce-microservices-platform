from fastapi.testclient import TestClient

from src.main import create_app


def test_health_ready_metrics():
    client = TestClient(create_app(use_in_memory=True))
    assert client.get("/health").status_code == 200
    assert client.get("/ready").status_code == 200
    assert "analytics_http_requests_total" in client.get("/metrics").text


def test_ingest_and_query_analytics():
    client = TestClient(create_app(use_in_memory=True))

    res = client.post(
        "/api/analytics/events",
        json={
            "event_id": "evt-analytics-1",
            "event_type": "PaymentCompleted",
            "order_id": "ord-555",
            "user_id": "user-5",
            "product_id": "prod-102",
            "amount": 499.98,
            "quantity": 2,
        },
    )
    assert res.status_code == 202
    assert res.json()["deduplicated"] is False

    summary = client.get("/api/analytics/summary")
    assert summary.status_code == 200
    assert summary.json()["total_revenue"] >= 499.98

    top = client.get("/api/analytics/top-products")
    assert top.status_code == 200
    assert top.json()["count"] >= 1
