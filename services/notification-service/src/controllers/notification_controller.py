from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status

from src.models.notification import (
    DomainEventRequest,
    NotificationChannel,
    NotificationCreate,
    NotificationStatus,
)
from src.services.notification_service import NotificationService


def create_notification_router(service: NotificationService) -> APIRouter:
    router = APIRouter(prefix="/api/notifications", tags=["notifications"])

    @router.get("")
    def list_notifications(
        user_id: Optional[str] = Query(default=None),
        channel: Optional[NotificationChannel] = Query(default=None),
        notification_status: Optional[NotificationStatus] = Query(default=None, alias="status"),
    ):
        items = service.list_notifications(
            user_id=user_id,
            channel=channel,
            status=notification_status,
        )
        return {"notifications": [n.model_dump(mode="json") for n in items], "count": len(items)}

    @router.get("/{notification_id}")
    def get_notification(notification_id: str):
        item = service.get_notification(notification_id)
        if item is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")
        return item.model_dump(mode="json")

    @router.post("", status_code=status.HTTP_201_CREATED)
    def send_notification(payload: NotificationCreate):
        notification, deduplicated = service.send_notification(payload)
        return {
            "notification": notification.model_dump(mode="json"),
            "deduplicated": deduplicated,
        }

    @router.post("/events", status_code=status.HTTP_202_ACCEPTED)
    def process_domain_event(event: DomainEventRequest):
        notification, deduplicated = service.handle_domain_event(event)
        return {
            "notification": notification.model_dump(mode="json"),
            "deduplicated": deduplicated,
        }

    return router
