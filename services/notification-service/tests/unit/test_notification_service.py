from src.models.notification import DomainEventRequest, NotificationChannel, NotificationCreate, NotificationStatus
from src.repositories.notification_repo import InMemoryNotificationRepository
from src.services.notification_service import NotificationService


def test_send_notification_and_deduplication():
    repo = InMemoryNotificationRepository()
    svc = NotificationService(repo)

    payload = NotificationCreate(
        user_id="user-1",
        recipient="user1@example.com",
        channel=NotificationChannel.EMAIL,
        subject="Welcome",
        message="Welcome to our store!",
        event_id="evt-001",
    )
    first, dup1 = svc.send_notification(payload)
    second, dup2 = svc.send_notification(payload)

    assert dup1 is False
    assert dup2 is True
    assert first.id == second.id
    assert first.status == NotificationStatus.SENT


def test_invalid_email_marks_failed():
    repo = InMemoryNotificationRepository()
    svc = NotificationService(repo)

    notif, _ = svc.send_notification(
        NotificationCreate(
            user_id="user-2",
            recipient="invalid-email",
            channel=NotificationChannel.EMAIL,
            subject="Alert",
            message="Test",
        )
    )
    assert notif.status == NotificationStatus.FAILED


def test_handle_payment_failed_event():
    repo = InMemoryNotificationRepository()
    svc = NotificationService(repo)

    notif, dup = svc.handle_domain_event(
        DomainEventRequest(
            event_id="evt-pay-fail-1",
            event_type="PaymentFailed",
            user_id="user-3",
            recipient="user3@example.com",
            payload={"order_id": "ord-777"},
        )
    )
    assert dup is False
    assert notif.subject == "Payment Failed"
    assert "ord-777" in notif.message
