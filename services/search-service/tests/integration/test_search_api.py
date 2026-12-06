from fastapi.testclient import TestClient

from src.main import create_app


def test_health_ready_metrics():
    client = TestClient(create_app(use_in_memory=True))
    assert client.get("/health").status_code == 200
    assert client.get("/ready").status_code == 200
    assert "search_http_requests_total" in client.get("/metrics").text


def test_search_and_index_endpoints():
    client = TestClient(create_app(use_in_memory=True))

    res = client.get("/api/search", params={"q": "Laptop"})
    assert res.status_code == 200
    body = res.json()
    assert body["total"] >= 1
    assert body["results"][0]["sku"] == "SKU-LAPTOP-001"

    idx_res = client.post(
        "/api/search/index",
        json={
            "id": "prod-500",
            "sku": "SKU-WEBCAM-500",
            "name": "4K Streaming Webcam",
            "description": "Ultra HD webcam for remote meetings",
            "category": "Accessories",
            "brand": "StreamPro",
            "price": 129.0,
            "rating": 4.4,
            "in_stock": True,
            "tags": ["webcam", "camera", "4k"],
        },
    )
    assert idx_res.status_code == 201

    sug_res = client.get("/api/search/suggest", params={"q": "Webcam"})
    assert sug_res.status_code == 200
    assert "4K Streaming Webcam" in sug_res.json()["suggestions"]

    del_res = client.delete("/api/search/index/prod-500")
    assert del_res.status_code == 204
