from typing import List, Optional

from src.models.search import ProductDocument, SearchResponse
from src.repositories.search_repo import SearchRepository


class SearchService:
    def __init__(self, repo: SearchRepository) -> None:
        self._repo = repo
        self.query_count = 0
        self.indexed_count = 0

    def search_products(
        self,
        q: str = "",
        category: Optional[str] = None,
        brand: Optional[str] = None,
        min_price: Optional[float] = None,
        max_price: Optional[float] = None,
        in_stock: Optional[bool] = None,
        sort: str = "relevance",
        page: int = 1,
        size: int = 20,
    ) -> SearchResponse:
        self.query_count += 1
        normalized_q = " ".join(q.strip().split())
        results, total, facets = self._repo.search(
            q=normalized_q,
            category=category,
            brand=brand,
            min_price=min_price,
            max_price=max_price,
            in_stock=in_stock,
            sort=sort,
            page=page,
            size=size,
        )
        return SearchResponse(
            query=normalized_q,
            total=total,
            page=page,
            size=size,
            results=results,
            facets=facets,
        )

    def suggest(self, q: str, limit: int = 5) -> List[str]:
        return self._repo.suggest(q, limit=limit)

    def index_product(self, doc: ProductDocument) -> ProductDocument:
        saved = self._repo.index_product(doc)
        self.indexed_count += 1
        return saved

    def remove_product(self, product_id: str) -> bool:
        return self._repo.delete_product(product_id)

    def is_ready(self) -> bool:
        return self._repo.ping()
