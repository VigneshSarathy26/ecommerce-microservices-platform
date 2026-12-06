from fastapi.testclient import TestClient

from src.main import create_app


def test_health_ready_metrics():
    client = TestClient(create_app(use_in_memory=True))

    assert client.get("/health").status_code == 200
    assert client.get("/ready").status_code == 200
    metrics = client.get("/metrics")
    assert metrics.status_code == 200
    assert "notification_http_requests_total" in metrics.text


def test_notification_endpoints():
    client = TestClient(create_app(use_in_memory=True))

    res = client.post(
        "/api/notifications",
        json={
            "user_id": "u-10",
            "recipient": "u10@example.com",
            "channel": "EMAIL",
            "subject": "Order Confirmed",
            "message": "Your order is confirmed.",
            "event_id": "evt-10",
        },
    )
    assert res.status_code == 201
    notif_id = res.json()["notification"]["id"]

    res_dup = client.post(
        "/api/notifications/events",
        json={
            "event_id": "evt-10",
            "event_type": "OrderCreated",
            "user_id": "u-10",
            "recipient": "u10@example.com",
            "payload": {"order_id": "ord-10"},
        },
    )
    assert res_dup.status_code == 202
    assert res_dup.json()["deduplicated"] is True

    get_res = client.get(f"/api/notifications/{notif_id}")
    assert get_res.status_code == 200
    assert get_res.json()["user_id"] == "u-10"

    list_res = client.get("/api/notifications", params={"user_id": "u-10"})
    assert list_res.status_code == 200
    assert list_res.json()["count"] == 1
