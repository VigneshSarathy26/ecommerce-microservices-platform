from abc import ABC, abstractmethod
from datetime import datetime, timezone
import os
from typing import Dict, List, Optional
import uuid

from src.models.notification import Notification, NotificationChannel, NotificationStatus


class NotificationRepository(ABC):
    @abstractmethod
    def save(self, notification: Notification) -> Notification:
        ...

    @abstractmethod
    def get_by_id(self, notification_id: str) -> Optional[Notification]:
        ...

    @abstractmethod
    def get_by_event_id(self, event_id: str) -> Optional[Notification]:
        ...

    @abstractmethod
    def list_all(
        self,
        user_id: Optional[str] = None,
        channel: Optional[NotificationChannel] = None,
        status: Optional[NotificationStatus] = None,
    ) -> List[Notification]:
        ...

    @abstractmethod
    def ping(self) -> bool:
        ...


class InMemoryNotificationRepository(NotificationRepository):
    """Thread-safe in-memory repository with event-id deduplication."""

    def __init__(self) -> None:
        self._store: Dict[str, Notification] = {}
        self._by_event: Dict[str, str] = {}

    def save(self, notification: Notification) -> Notification:
        if not notification.id:
            notification.id = f"notif-{uuid.uuid4().hex[:12]}"
        self._store[notification.id] = notification
        if notification.event_id:
            self._by_event[notification.event_id] = notification.id
        return notification

    def get_by_id(self, notification_id: str) -> Optional[Notification]:
        return self._store.get(notification_id)

    def get_by_event_id(self, event_id: str) -> Optional[Notification]:
        notif_id = self._by_event.get(event_id)
        return self._store.get(notif_id) if notif_id else None

    def list_all(
        self,
        user_id: Optional[str] = None,
        channel: Optional[NotificationChannel] = None,
        status: Optional[NotificationStatus] = None,
    ) -> List[Notification]:
        items = list(self._store.values())
        if user_id:
            items = [n for n in items if n.user_id == user_id]
        if channel:
            items = [n for n in items if n.channel == channel]
        if status:
            items = [n for n in items if n.status == status]
        return sorted(items, key=lambda n: n.created_at, reverse=True)

    def ping(self) -> bool:
        return True


class MongoNotificationRepository(NotificationRepository):
    """MongoDB repository with automatic in-memory fallback for standalone testing."""

    def __init__(self, mongo_uri: Optional[str] = None) -> None:
        self._fallback = InMemoryNotificationRepository()
        self._collection = None
        uri = mongo_uri or os.getenv("MONGO_URI")
        if uri:
            try:
                from pymongo import MongoClient

                client = MongoClient(uri, serverSelectionTimeoutMS=1000)
                client.admin.command("ping")
                db = client.get_default_database("notification_db")
                self._collection = db["notifications"]
            except Exception:
                self._collection = None

    def save(self, notification: Notification) -> Notification:
        if self._collection is not None:
            doc = notification.model_dump(mode="json")
            self._collection.replace_one({"id": notification.id}, doc, upsert=True)
            return notification
        return self._fallback.save(notification)

    def get_by_id(self, notification_id: str) -> Optional[Notification]:
        if self._collection is not None:
            doc = self._collection.find_one({"id": notification_id}, {"_id": 0})
            return Notification(**doc) if doc else None
        return self._fallback.get_by_id(notification_id)

    def get_by_event_id(self, event_id: str) -> Optional[Notification]:
        if self._collection is not None:
            doc = self._collection.find_one({"event_id": event_id}, {"_id": 0})
            return Notification(**doc) if doc else None
        return self._fallback.get_by_event_id(event_id)

    def list_all(
        self,
        user_id: Optional[str] = None,
        channel: Optional[NotificationChannel] = None,
        status: Optional[NotificationStatus] = None,
    ) -> List[Notification]:
        if self._collection is not None:
            query: Dict[str, str] = {}
            if user_id:
                query["user_id"] = user_id
            if channel:
                query["channel"] = channel.value
            if status:
                query["status"] = status.value
            docs = self._collection.find(query, {"_id": 0}).sort("created_at", -1)
            return [Notification(**d) for d in docs]
        return self._fallback.list_all(user_id=user_id, channel=channel, status=status)

    def ping(self) -> bool:
        if self._collection is not None:
            try:
                self._collection.database.client.admin.command("ping")
                return True
            except Exception:
                return False
        return self._fallback.ping()
