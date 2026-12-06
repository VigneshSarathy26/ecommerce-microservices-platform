from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple

from src.models.analytics import (
    AnalyticsEvent,
    AnalyticsEventCreate,
    SalesSummary,
    TopProductMetric,
)
from src.repositories.analytics_repo import AnalyticsRepository


class AnalyticsService:
    def __init__(self, repo: AnalyticsRepository) -> None:
        self._repo = repo
        self.ingested_count = 0

    def ingest_event(self, payload: AnalyticsEventCreate) -> Tuple[AnalyticsEvent, bool]:
        evt = AnalyticsEvent(**payload.model_dump(), recorded_at=datetime.now(timezone.utc))
        saved, deduplicated = self._repo.record_event(evt)
        if not deduplicated:
            self.ingested_count += 1
        return saved, deduplicated

    def list_events(self, event_type: Optional[str] = None, limit: int = 100) -> List[AnalyticsEvent]:
        return self._repo.list_events(event_type=event_type, limit=limit)

    def get_sales_summary(self) -> SalesSummary:
        events = self._repo.list_events(limit=10000)
        event_counts: Dict[str, int] = {}
        created_orders = set()
        completed_orders = set()
        cancelled_orders = set()
        total_revenue = 0.0
        refunds_total = 0.0

        for evt in events:
            event_counts[evt.event_type] = event_counts.get(evt.event_type, 0) + 1
            if evt.event_type == "OrderCreated" and evt.order_id:
                created_orders.add(evt.order_id)
            elif evt.event_type in ("OrderConfirmed", "PaymentCompleted"):
                if evt.order_id:
                    completed_orders.add(evt.order_id)
                total_revenue += evt.amount
            elif evt.event_type in ("OrderCancelled", "PaymentFailed") and evt.order_id:
                cancelled_orders.add(evt.order_id)
            elif evt.event_type == "RefundCompleted":
                refunds_total += evt.amount

        total_orders = len(created_orders | completed_orders | cancelled_orders)
        completed_count = len(completed_orders)
        aov = round(total_revenue / completed_count, 2) if completed_count > 0 else 0.0

        return SalesSummary(
            total_orders=total_orders,
            completed_orders=completed_count,
            cancelled_orders=len(cancelled_orders),
            total_revenue=round(total_revenue, 2),
            average_order_value=aov,
            refunds_total=round(refunds_total, 2),
            event_counts=event_counts,
        )

    def get_top_products(self, limit: int = 10) -> List[TopProductMetric]:
        events = self._repo.list_events(limit=10000)
        by_product: Dict[str, Dict[str, float]] = {}
        for evt in events:
            if evt.event_type in ("OrderConfirmed", "PaymentCompleted") and evt.product_id:
                entry = by_product.setdefault(evt.product_id, {"units": 0, "revenue": 0.0})
                entry["units"] += max(evt.quantity, 1)
                entry["revenue"] += evt.amount

        metrics = [
            TopProductMetric(
                product_id=pid,
                units_sold=int(data["units"]),
                revenue=round(float(data["revenue"]), 2),
            )
            for pid, data in by_product.items()
        ]
        metrics.sort(key=lambda m: (m.revenue, m.units_sold), reverse=True)
        return metrics[:limit]

    def is_ready(self) -> bool:
        return self._repo.ping()
