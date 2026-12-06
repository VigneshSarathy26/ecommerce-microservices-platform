from src.models.search import ProductDocument
from src.repositories.search_repo import InMemorySearchRepository
from src.services.search_service import SearchService


def test_search_relevance_and_filters():
    repo = InMemorySearchRepository()
    svc = SearchService(repo)

    res = svc.search_products(q="Laptop", in_stock=True)
    assert res.total == 1
    assert res.results[0].name == "ProBook 15 Laptop"


def test_index_and_suggest_product():
    repo = InMemorySearchRepository(seed=False)
    svc = SearchService(repo)

    svc.index_product(
        ProductDocument(
            id="p-99",
            sku="SKU-99",
            name="Ergonomic Mouse",
            description="Wireless ergonomic mouse",
            category="Accessories",
            brand="Logi",
            price=79.99,
            rating=4.9,
        )
    )
    assert svc.suggest("Ergo") == ["Ergonomic Mouse"]
    assert svc.search_products(q="Mouse", max_price=100).total == 1
