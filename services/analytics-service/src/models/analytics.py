from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class AnalyticsEventCreate(BaseModel):
    event_id: str = Field(..., min_length=1)
    event_type: str = Field(..., min_length=1)
    order_id: Optional[str] = None
    user_id: Optional[str] = None
    product_id: Optional[str] = None
    amount: float = Field(default=0.0, ge=0.0)
    quantity: int = Field(default=0, ge=0)
    currency: str = "USD"
    metadata: Dict[str, Any] = Field(default_factory=dict)


class AnalyticsEvent(AnalyticsEventCreate):
    recorded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class SalesSummary(BaseModel):
    total_orders: int
    completed_orders: int
    cancelled_orders: int
    total_revenue: float
    average_order_value: float
    refunds_total: float
    event_counts: Dict[str, int]


class TopProductMetric(BaseModel):
    product_id: str
    units_sold: int
    revenue: float
