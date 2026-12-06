from datetime import datetime, timezone
from enum import Enum
from typing import Any, Dict, Optional
from pydantic import BaseModel, Field


class NotificationChannel(str, Enum):
    EMAIL = "EMAIL"
    SMS = "SMS"
    PUSH = "PUSH"


class NotificationStatus(str, Enum):
    PENDING = "PENDING"
    SENT = "SENT"
    FAILED = "FAILED"


class NotificationCreate(BaseModel):
    user_id: str = Field(..., min_length=1)
    recipient: str = Field(..., min_length=1)
    channel: NotificationChannel
    subject: str = Field(..., min_length=1, max_length=200)
    message: str = Field(..., min_length=1, max_length=2000)
    event_id: Optional[str] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)


class Notification(BaseModel):
    id: str
    user_id: str
    recipient: str
    channel: NotificationChannel
    subject: str
    message: str
    status: NotificationStatus
    event_id: Optional[str] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    sent_at: Optional[datetime] = None


class DomainEventRequest(BaseModel):
    event_id: str = Field(..., min_length=1)
    event_type: str = Field(..., min_length=1)
    user_id: str = Field(..., min_length=1)
    recipient: str = Field(default="customer@example.com")
    channel: NotificationChannel = NotificationChannel.EMAIL
    payload: Dict[str, Any] = Field(default_factory=dict)
