import time
from fastapi import FastAPI, Response, status

from src.logger import configure_logger

from src.controllers.review_controller import create_review_router
from src.repositories.review_repo import InMemoryReviewRepository, MongoReviewRepository
from src.services.review_service import ReviewService


def create_app(use_in_memory: bool = False) -> FastAPI:
    logger = configure_logger("review-service")
    app = FastAPI(title="Review Service", version="1.0.0")
    repo = InMemoryReviewRepository() if use_in_memory else MongoReviewRepository()
    service = ReviewService(repo)
    app.state.review_service = service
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
        return {"status": "ok", "service": "review-service"}

    @app.get("/ready")
    def ready(response: Response):
        if not service.is_ready():
            response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
            return {"status": "not_ready", "service": "review-service"}
        return {"status": "ready", "service": "review-service"}

    @app.get("/metrics")
    def metrics():
        body = (
            "# HELP review_http_requests_total Total HTTP requests\n"
            "# TYPE review_http_requests_total counter\n"
            f"review_http_requests_total {app.state.request_count}\n"
            "# HELP review_created_total Total reviews created\n"
            "# TYPE review_created_total counter\n"
            f"review_created_total {service.created_count}\n"
        )
        return Response(content=body, media_type="text/plain; version=0.0.4")

    app.include_router(create_review_router(service))
    return app


app = create_app()
