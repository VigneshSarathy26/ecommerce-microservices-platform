from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple
import uuid

from src.models.notification import (
    DomainEventRequest,
    Notification,
    NotificationChannel,
    NotificationCreate,
    NotificationStatus,
)
from src.repositories.notification_repo import NotificationRepository


EVENT_TEMPLATES: Dict[str, Tuple[str, str]] = {
    "OrderCreated": (
        "Order Confirmation",
        "Your order {order_id} has been received and is being processed.",
    ),
    "PaymentCompleted": (
        "Payment Confirmed",
        "Payment for order {order_id} was successful.",
    ),
    "PaymentFailed": (
        "Payment Failed",
        "Payment for order {order_id} failed. Please retry your payment method.",
    ),
    "ShipmentCreated": (
        "Order Shipped",
        "Your order {order_id} has shipped. Tracking number: {tracking_number}.",
    ),
    "DeliveryCompleted": (
        "Order Delivered",
        "Your order {order_id} has been delivered.",
    ),
    "RefundCompleted": (
        "Refund Processed",
        "Your refund for order {order_id} has been completed.",
    ),
}


class NotificationService:
    def __init__(self, repo: NotificationRepository) -> None:
        self._repo = repo
        self.sent_count = 0
        self.failed_count = 0

    def send_notification(self, payload: NotificationCreate) -> Tuple[Notification, bool]:
        if payload.event_id:
            existing = self._repo.get_by_event_id(payload.event_id)
            if existing is not None:
                return existing, True

        now = datetime.now(timezone.utc)
        status = NotificationStatus.SENT
        if payload.channel == NotificationChannel.EMAIL and "@" not in payload.recipient:
            status = NotificationStatus.FAILED

        notification = Notification(
            id=f"notif-{uuid.uuid4().hex[:12]}",
            user_id=payload.user_id,
            recipient=payload.recipient,
            channel=payload.channel,
            subject=payload.subject,
            message=payload.message,
            status=status,
            event_id=payload.event_id,
            metadata=payload.metadata,
            created_at=now,
            sent_at=now if status == NotificationStatus.SENT else None,
        )
        saved = self._repo.save(notification)
        if status == NotificationStatus.SENT:
            self.sent_count += 1
        else:
            self.failed_count += 1
        return saved, False

    def handle_domain_event(self, event: DomainEventRequest) -> Tuple[Notification, bool]:
        subject, template = EVENT_TEMPLATES.get(
            event.event_type,
            (f"Platform Update: {event.event_type}", "Update regarding order {order_id}."),
        )
        fmt_ctx = {
            "order_id": event.payload.get("order_id", "N/A"),
            "tracking_number": event.payload.get("tracking_number", "N/A"),
        }
        message = template.format(**fmt_ctx)
        return self.send_notification(
            NotificationCreate(
                user_id=event.user_id,
                recipient=event.recipient,
                channel=event.channel,
                subject=subject,
                message=message,
                event_id=event.event_id,
                metadata={"event_type": event.event_type, **event.payload},
            )
        )

    def get_notification(self, notification_id: str) -> Optional[Notification]:
        return self._repo.get_by_id(notification_id)

    def list_notifications(
        self,
        user_id: Optional[str] = None,
        channel: Optional[NotificationChannel] = None,
        status: Optional[NotificationStatus] = None,
    ) -> List[Notification]:
        return self._repo.list_all(user_id=user_id, channel=channel, status=status)

    def is_ready(self) -> bool:
        return self._repo.ping()
