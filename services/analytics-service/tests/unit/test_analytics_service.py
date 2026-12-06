from src.models.analytics import AnalyticsEventCreate
from src.repositories.analytics_repo import InMemoryAnalyticsRepository
from src.services.analytics_service import AnalyticsService


def test_sales_summary_and_deduplication():
    repo = InMemoryAnalyticsRepository(seed=False)
    svc = AnalyticsService(repo)

    _, dup1 = svc.ingest_event(
        AnalyticsEventCreate(
            event_id="e-1",
            event_type="PaymentCompleted",
            order_id="o-1",
            product_id="p-1",
            amount=250.0,
            quantity=2,
        )
    )
    _, dup2 = svc.ingest_event(
        AnalyticsEventCreate(
            event_id="e-1",
            event_type="PaymentCompleted",
            order_id="o-1",
            product_id="p-1",
            amount=250.0,
            quantity=2,
        )
    )
    svc.ingest_event(
        AnalyticsEventCreate(
            event_id="e-2",
            event_type="OrderCancelled",
            order_id="o-2",
        )
    )

    assert dup1 is False
    assert dup2 is True
    summary = svc.get_sales_summary()
    assert summary.completed_orders == 1
    assert summary.cancelled_orders == 1
    assert summary.total_revenue == 250.0
    assert summary.average_order_value == 250.0
