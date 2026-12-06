import time
from fastapi import FastAPI, Response, status

from src.logger import configure_logger

from src.controllers.analytics_controller import create_analytics_router
from src.repositories.analytics_repo import ClickHouseAnalyticsRepository, InMemoryAnalyticsRepository
from src.services.analytics_service import AnalyticsService


def create_app(use_in_memory: bool = False) -> FastAPI:
    logger = configure_logger("analytics-service")
    app = FastAPI(title="Analytics Service", version="1.0.0")
    repo = InMemoryAnalyticsRepository() if use_in_memory else ClickHouseAnalyticsRepository()
    service = AnalyticsService(repo)
    app.state.analytics_service = service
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
        return {"status": "ok", "service": "analytics-service"}

    @app.get("/ready")
    def ready(response: Response):
        if not service.is_ready():
            response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
            return {"status": "not_ready", "service": "analytics-service"}
        return {"status": "ready", "service": "analytics-service"}

    @app.get("/metrics")
    def metrics():
        body = (
            "# HELP analytics_http_requests_total Total HTTP requests\n"
            "# TYPE analytics_http_requests_total counter\n"
            f"analytics_http_requests_total {app.state.request_count}\n"
            "# HELP analytics_events_ingested_total Total analytical events ingested\n"
            "# TYPE analytics_events_ingested_total counter\n"
            f"analytics_events_ingested_total {service.ingested_count}\n"
        )
        return Response(content=body, media_type="text/plain; version=0.0.4")

    app.include_router(create_analytics_router(service))
    return app


app = create_app()
