from typing import Optional
from fastapi import APIRouter, Query, status

from src.models.analytics import AnalyticsEventCreate
from src.services.analytics_service import AnalyticsService


def create_analytics_router(service: AnalyticsService) -> APIRouter:
    router = APIRouter(prefix="/api/analytics", tags=["analytics"])

    @router.post("/events", status_code=status.HTTP_202_ACCEPTED)
    def ingest_event(payload: AnalyticsEventCreate):
        event, deduplicated = service.ingest_event(payload)
        return {
            "event": event.model_dump(mode="json"),
            "deduplicated": deduplicated,
        }

    @router.get("/events")
    def list_events(
        event_type: Optional[str] = Query(default=None),
        limit: int = Query(default=100, ge=1, le=1000),
    ):
        items = service.list_events(event_type=event_type, limit=limit)
        return {"events": [e.model_dump(mode="json") for e in items], "count": len(items)}

    @router.get("/summary")
    def sales_summary():
        return service.get_sales_summary().model_dump(mode="json")

    @router.get("/top-products")
    def top_products(limit: int = Query(default=10, ge=1, le=100)):
        items = service.get_top_products(limit=limit)
        return {"products": [p.model_dump(mode="json") for p in items], "count": len(items)}

    return router
