from typing import Optional
from fastapi import APIRouter, HTTPException, Query, Response, status

from src.models.search import ProductDocument
from src.services.search_service import SearchService


def create_search_router(service: SearchService) -> APIRouter:
    router = APIRouter(prefix="/api/search", tags=["search"])

    @router.get("")
    def search_products(
        q: str = Query(default=""),
        category: Optional[str] = Query(default=None),
        brand: Optional[str] = Query(default=None),
        min_price: Optional[float] = Query(default=None, ge=0),
        max_price: Optional[float] = Query(default=None, ge=0),
        in_stock: Optional[bool] = Query(default=None),
        sort: str = Query(default="relevance"),
        page: int = Query(default=1, ge=1),
        size: int = Query(default=20, ge=1, le=100),
    ):
        resp = service.search_products(
            q=q,
            category=category,
            brand=brand,
            min_price=min_price,
            max_price=max_price,
            in_stock=in_stock,
            sort=sort,
            page=page,
            size=size,
        )
        return resp.model_dump(mode="json")

    @router.get("/suggest")
    def suggest_products(q: str = Query(default=""), limit: int = Query(default=5, ge=1, le=20)):
        return {"query": q, "suggestions": service.suggest(q, limit=limit)}

    @router.post("/index", status_code=status.HTTP_201_CREATED)
    def index_product(doc: ProductDocument):
        saved = service.index_product(doc)
        return {"indexed": True, "product": saved.model_dump(mode="json")}

    @router.delete("/index/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
    def remove_product(product_id: str):
        if not service.remove_product(product_id):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not indexed")
        return Response(status_code=status.HTTP_204_NO_CONTENT)

    return router
