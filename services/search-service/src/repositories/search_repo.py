from abc import ABC, abstractmethod
import os
from typing import Dict, List, Optional, Tuple

from src.models.search import ProductDocument


class SearchRepository(ABC):
    @abstractmethod
    def index_product(self, doc: ProductDocument) -> ProductDocument:
        ...

    @abstractmethod
    def delete_product(self, product_id: str) -> bool:
        ...

    @abstractmethod
    def search(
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
    ) -> Tuple[List[ProductDocument], int, Dict[str, Dict[str, int]]]:
        ...

    @abstractmethod
    def suggest(self, prefix: str, limit: int = 5) -> List[str]:
        ...

    @abstractmethod
    def ping(self) -> bool:
        ...


class InMemorySearchRepository(SearchRepository):
    """In-memory full-text search index with relevance scoring and facets."""

    def __init__(self, seed: bool = True) -> None:
        self._docs: Dict[str, ProductDocument] = {}
        if seed:
            for doc in [
                ProductDocument(
                    id="prod-101",
                    sku="SKU-LAPTOP-001",
                    name="ProBook 15 Laptop",
                    description="15-inch developer laptop with 32GB RAM and 1TB NVMe SSD",
                    category="Electronics",
                    brand="TechCorp",
                    price=1299.99,
                    rating=4.8,
                    in_stock=True,
                    tags=["laptop", "workstation", "ultrabook"],
                ),
                ProductDocument(
                    id="prod-102",
                    sku="SKU-HEADPHONES-002",
                    name="Studio Wireless Headphones",
                    description="Active noise cancelling Bluetooth over-ear headphones",
                    category="Audio",
                    brand="SoundWave",
                    price=249.99,
                    rating=4.6,
                    in_stock=True,
                    tags=["headphones", "wireless", "audio"],
                ),
                ProductDocument(
                    id="prod-103",
                    sku="SKU-KEYBOARD-003",
                    name="Mechanical Keyboard RGB",
                    description="Hot-swappable mechanical keyboard with tactile switches",
                    category="Accessories",
                    brand="KeyCraft",
                    price=149.50,
                    rating=4.7,
                    in_stock=True,
                    tags=["keyboard", "mechanical", "gaming"],
                ),
                ProductDocument(
                    id="prod-104",
                    sku="SKU-MONITOR-004",
                    name="UltraWide 34 Monitor",
                    description="Curved QHD ultrawide productivity monitor with USB-C",
                    category="Electronics",
                    brand="TechCorp",
                    price=699.00,
                    rating=4.5,
                    in_stock=False,
                    tags=["monitor", "display", "ultrawide"],
                ),
            ]:
                self._docs[doc.id] = doc

    def index_product(self, doc: ProductDocument) -> ProductDocument:
        self._docs[doc.id] = doc
        return doc

    def delete_product(self, product_id: str) -> bool:
        return self._docs.pop(product_id, None) is not None

    @staticmethod
    def _score(doc: ProductDocument, terms: List[str]) -> float:
        if not terms:
            return 1.0
        name_l = doc.name.lower()
        desc_l = doc.description.lower()
        brand_l = doc.brand.lower()
        cat_l = doc.category.lower()
        tags_l = " ".join(doc.tags).lower()

        score = 0.0
        for term in terms:
            if term in name_l:
                score += 5.0
            if term in tags_l:
                score += 3.0
            if term in brand_l or term in cat_l:
                score += 2.0
            if term in desc_l:
                score += 1.0
        return score

    def search(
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
    ) -> Tuple[List[ProductDocument], int, Dict[str, Dict[str, int]]]:
        terms = [t.strip().lower() for t in q.split() if t.strip()]
        scored: List[Tuple[float, ProductDocument]] = []

        for doc in self._docs.values():
            if category and doc.category.lower() != category.lower():
                continue
            if brand and doc.brand.lower() != brand.lower():
                continue
            if min_price is not None and doc.price < min_price:
                continue
            if max_price is not None and doc.price > max_price:
                continue
            if in_stock is not None and doc.in_stock != in_stock:
                continue

            sc = self._score(doc, terms)
            if terms and sc == 0.0:
                continue
            scored.append((sc, doc))

        if sort == "price_asc":
            scored.sort(key=lambda item: item[1].price)
        elif sort == "price_desc":
            scored.sort(key=lambda item: item[1].price, reverse=True)
        elif sort == "rating_desc":
            scored.sort(key=lambda item: item[1].rating, reverse=True)
        else:
            scored.sort(key=lambda item: (item[0], item[1].rating), reverse=True)

        facets: Dict[str, Dict[str, int]] = {"category": {}, "brand": {}}
        for _, doc in scored:
            facets["category"][doc.category] = facets["category"].get(doc.category, 0) + 1
            facets["brand"][doc.brand] = facets["brand"].get(doc.brand, 0) + 1

        total = len(scored)
        start = max(page - 1, 0) * size
        end = start + size
        paged = [doc for _, doc in scored[start:end]]
        return paged, total, facets

    def suggest(self, prefix: str, limit: int = 5) -> List[str]:
        p = prefix.strip().lower()
        if not p:
            return []
        matches = [doc.name for doc in self._docs.values() if p in doc.name.lower()]
        return sorted(matches)[:limit]

    def ping(self) -> bool:
        return True


class ElasticsearchSearchRepository(SearchRepository):
    """Elasticsearch repository with automatic in-memory fallback."""

    def __init__(self, es_url: Optional[str] = None, index_name: str = "products") -> None:
        self._fallback = InMemorySearchRepository()
        self._client = None
        self._index = index_name
        url = es_url or os.getenv("ELASTICSEARCH_URL")
        if url:
            try:
                from elasticsearch import Elasticsearch

                client = Elasticsearch(url, request_timeout=1)
                if client.ping():
                    self._client = client
            except Exception:
                self._client = None

    def index_product(self, doc: ProductDocument) -> ProductDocument:
        if self._client is not None:
            self._client.index(index=self._index, id=doc.id, document=doc.model_dump())
            return doc
        return self._fallback.index_product(doc)

    def delete_product(self, product_id: str) -> bool:
        if self._client is not None:
            res = self._client.delete(index=self._index, id=product_id, ignore=[404])
            return res.get("result") == "deleted"
        return self._fallback.delete_product(product_id)

    def search(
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
    ) -> Tuple[List[ProductDocument], int, Dict[str, Dict[str, int]]]:
        return self._fallback.search(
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

    def suggest(self, prefix: str, limit: int = 5) -> List[str]:
        return self._fallback.suggest(prefix, limit=limit)

    def ping(self) -> bool:
        if self._client is not None:
            try:
                return bool(self._client.ping())
            except Exception:
                return False
        return self._fallback.ping()
