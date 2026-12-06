import time
from fastapi import FastAPI, Response, status

from src.logger import configure_logger

from src.controllers.notification_controller import create_notification_router
from src.repositories.notification_repo import InMemoryNotificationRepository, MongoNotificationRepository
from src.services.notification_service import NotificationService


def create_app(use_in_memory: bool = False) -> FastAPI:
    logger = configure_logger("notification-service")
    app = FastAPI(title="Notification Service", version="1.0.0")
    repo = InMemoryNotificationRepository() if use_in_memory else MongoNotificationRepository()
    service = NotificationService(repo)
    app.state.notification_service = service
    app.state.request_count = 0

    @app.middleware("http")
    async def count_requests(request, call_next):
        started = time.perf_counter()
        app.state.request_count += 1
        response = await call_next(request)
        duration_ms = round((time.perf_counter() - started) * 1000, 2)
        logger.info("%s %s status=%s duration_ms=%s", request.method, request.url.path, response.status_code, duration_ms)
        return response

    @app.get("/health")
    def health():
        return {"status": "ok", "service": "notification-service"}

    @app.get("/ready")
    def ready(response: Response):
        if not service.is_ready():
            response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
            return {"status": "not_ready", "service": "notification-service"}
        return {"status": "ready", "service": "notification-service"}

    @app.get("/metrics")
    def metrics():
        body = (
            "# HELP notification_http_requests_total Total HTTP requests\n"
            "# TYPE notification_http_requests_total counter\n"
            f"notification_http_requests_total {app.state.request_count}\n"
            "# HELP notification_sent_total Total notifications sent\n"
            "# TYPE notification_sent_total counter\n"
            f"notification_sent_total {service.sent_count}\n"
            "# HELP notification_failed_total Total failed notifications\n"
            "# TYPE notification_failed_total counter\n"
            f"notification_failed_total {service.failed_count}\n"
        )
        return Response(content=body, media_type="text/plain; version=0.0.4")

    app.include_router(create_notification_router(service))
    return app


app = create_app()
