import time
from fastapi import FastAPI, Response, status

from src.logger import configure_logger

from src.controllers.search_controller import create_search_router
from src.repositories.search_repo import ElasticsearchSearchRepository, InMemorySearchRepository
from src.services.search_service import SearchService


def create_app(use_in_memory: bool = False) -> FastAPI:
    logger = configure_logger("search-service")
    app = FastAPI(title="Search Service", version="1.0.0")
    repo = InMemorySearchRepository() if use_in_memory else ElasticsearchSearchRepository()
    service = SearchService(repo)
    app.state.search_service = service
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
        return {"status": "ok", "service": "search-service"}

    @app.get("/ready")
    def ready(response: Response):
        if not service.is_ready():
            response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
            return {"status": "not_ready", "service": "search-service"}
        return {"status": "ready", "service": "search-service"}

    @app.get("/metrics")
    def metrics():
        body = (
            "# HELP search_http_requests_total Total HTTP requests\n"
            "# TYPE search_http_requests_total counter\n"
            f"search_http_requests_total {app.state.request_count}\n"
            "# HELP search_queries_total Total search queries executed\n"
            "# TYPE search_queries_total counter\n"
            f"search_queries_total {service.query_count}\n"
            "# HELP search_indexed_products_total Total products indexed\n"
            "# TYPE search_indexed_products_total counter\n"
            f"search_indexed_products_total {service.indexed_count}\n"
        )
        return Response(content=body, media_type="text/plain; version=0.0.4")

    app.include_router(create_search_router(service))
    return app


app = create_app()
