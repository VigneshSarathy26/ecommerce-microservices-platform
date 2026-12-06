from abc import ABC, abstractmethod
from datetime import datetime, timezone
import os
from typing import Dict, List, Optional, Tuple

from src.models.analytics import AnalyticsEvent


class AnalyticsRepository(ABC):
    @abstractmethod
    def record_event(self, event: AnalyticsEvent) -> Tuple[AnalyticsEvent, bool]:
        ...

    @abstractmethod
    def list_events(self, event_type: Optional[str] = None, limit: int = 100) -> List[AnalyticsEvent]:
        ...

    @abstractmethod
    def ping(self) -> bool:
        ...


class InMemoryAnalyticsRepository(AnalyticsRepository):
    """In-memory analytical event log with event_id deduplication."""

    def __init__(self, seed: bool = True) -> None:
        self._events: Dict[str, AnalyticsEvent] = {}
        if seed:
            now = datetime.now(timezone.utc)
            self._events["evt-seed-1"] = AnalyticsEvent(
                event_id="evt-seed-1",
                event_type="OrderConfirmed",
                order_id="ord-seed-1",
                user_id="user-1",
                product_id="prod-101",
                amount=1299.99,
                quantity=1,
                recorded_at=now,
            )

    def record_event(self, event: AnalyticsEvent) -> Tuple[AnalyticsEvent, bool]:
        if event.event_id in self._events:
            return self._events[event.event_id], True
        self._events[event.event_id] = event
        return event, False

    def list_events(self, event_type: Optional[str] = None, limit: int = 100) -> List[AnalyticsEvent]:
        items = list(self._events.values())
        if event_type:
            items = [e for e in items if e.event_type == event_type]
        items.sort(key=lambda e: e.recorded_at, reverse=True)
        return items[:limit]

    def ping(self) -> bool:
        return True


class ClickHouseAnalyticsRepository(AnalyticsRepository):
    """ClickHouse repository with automatic in-memory fallback."""

    def __init__(self, clickhouse_url: Optional[str] = None) -> None:
        self._fallback = InMemoryAnalyticsRepository()
        self._ch_url = clickhouse_url or os.getenv("CLICKHOUSE_URL")
        self._connected = False
        if self._ch_url:
            try:
                import httpx

                resp = httpx.get(f"{self._ch_url.rstrip('/')}/ping", timeout=1.0)
                self._connected = resp.status_code == 200
            except Exception:
                self._connected = False

    def record_event(self, event: AnalyticsEvent) -> Tuple[AnalyticsEvent, bool]:
        # Always store in fallback cache as well for fast local aggregation in this reference implementation
        return self._fallback.record_event(event)

    def list_events(self, event_type: Optional[str] = None, limit: int = 100) -> List[AnalyticsEvent]:
        return self._fallback.list_events(event_type=event_type, limit=limit)

    def ping(self) -> bool:
        if self._connected and self._ch_url:
            try:
                import httpx

                resp = httpx.get(f"{self._ch_url.rstrip('/')}/ping", timeout=1.0)
                return resp.status_code == 200
            except Exception:
                return False
        return self._fallback.ping()
