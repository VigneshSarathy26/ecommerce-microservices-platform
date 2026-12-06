from fastapi.testclient import TestClient

from src.main import create_app


def test_health_ready_metrics():
    client = TestClient(create_app(use_in_memory=True))
    assert client.get("/health").status_code == 200
    assert client.get("/ready").status_code == 200
    assert "review_http_requests_total" in client.get("/metrics").text


def test_review_crud_and_summary():
    client = TestClient(create_app(use_in_memory=True))

    create_res = client.post(
        "/api/reviews",
        json={
            "product_id": "prod-200",
            "user_id": "user-200",
            "rating": 5,
            "title": "Amazing product",
            "comment": "Exceeded expectations.",
            "verified_purchase": True,
        },
    )
    assert create_res.status_code == 201
    review_id = create_res.json()["id"]

    # Duplicate review from same user on same product returns 409
    dup_res = client.post(
        "/api/reviews",
        json={
            "product_id": "prod-200",
            "user_id": "user-200",
            "rating": 4,
            "title": "Second review",
            "comment": "Duplicate attempt",
        },
    )
    assert dup_res.status_code == 409

    patch_res = client.patch(f"/api/reviews/{review_id}", json={"rating": 4})
    assert patch_res.status_code == 200
    assert patch_res.json()["rating"] == 4

    summary_res = client.get("/api/reviews/product/prod-200/summary")
    assert summary_res.status_code == 200
    assert summary_res.json()["average_rating"] == 4.0

    del_res = client.delete(f"/api/reviews/{review_id}")
    assert del_res.status_code == 204
