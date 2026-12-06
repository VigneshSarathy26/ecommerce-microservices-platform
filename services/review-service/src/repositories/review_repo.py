from abc import ABC, abstractmethod
from datetime import datetime, timezone
import os
from typing import Dict, List, Optional
import uuid

from src.models.review import Review


class DuplicateReviewError(Exception):
    """Raised when a user submits more than one review for the same product."""


class ReviewRepository(ABC):
    @abstractmethod
    def create(self, review: Review) -> Review:
        ...

    @abstractmethod
    def get_by_id(self, review_id: str) -> Optional[Review]:
        ...

    @abstractmethod
    def list_reviews(
        self,
        product_id: Optional[str] = None,
        user_id: Optional[str] = None,
        min_rating: Optional[int] = None,
    ) -> List[Review]:
        ...

    @abstractmethod
    def update(self, review: Review) -> Review:
        ...

    @abstractmethod
    def delete(self, review_id: str) -> bool:
        ...

    @abstractmethod
    def ping(self) -> bool:
        ...


class InMemoryReviewRepository(ReviewRepository):
    """In-memory review store with seed data and duplicate-per-user-product protection."""

    def __init__(self, seed: bool = True) -> None:
        self._store: Dict[str, Review] = {}
        if seed:
            now = datetime.now(timezone.utc)
            sample = Review(
                id="rev-seed-1",
                product_id="prod-101",
                user_id="user-seed-1",
                rating=5,
                title="Excellent build quality",
                comment="Fast performance and great display for daily development work.",
                verified_purchase=True,
                helpful_votes=4,
                created_at=now,
                updated_at=now,
            )
            self._store[sample.id] = sample

    def create(self, review: Review) -> Review:
        for existing in self._store.values():
            if existing.product_id == review.product_id and existing.user_id == review.user_id:
                raise DuplicateReviewError("User has already reviewed this product")
        if not review.id:
            review.id = f"rev-{uuid.uuid4().hex[:12]}"
        self._store[review.id] = review
        return review

    def get_by_id(self, review_id: str) -> Optional[Review]:
        return self._store.get(review_id)

    def list_reviews(
        self,
        product_id: Optional[str] = None,
        user_id: Optional[str] = None,
        min_rating: Optional[int] = None,
    ) -> List[Review]:
        items = list(self._store.values())
        if product_id:
            items = [r for r in items if r.product_id == product_id]
        if user_id:
            items = [r for r in items if r.user_id == user_id]
        if min_rating is not None:
            items = [r for r in items if r.rating >= min_rating]
        return sorted(items, key=lambda r: r.created_at, reverse=True)

    def update(self, review: Review) -> Review:
        self._store[review.id] = review
        return review

    def delete(self, review_id: str) -> bool:
        return self._store.pop(review_id, None) is not None

    def ping(self) -> bool:
        return True


class MongoReviewRepository(ReviewRepository):
    """MongoDB repository with automatic in-memory fallback."""

    def __init__(self, mongo_uri: Optional[str] = None) -> None:
        self._fallback = InMemoryReviewRepository()
        self._collection = None
        uri = mongo_uri or os.getenv("MONGO_URI")
        if uri:
            try:
                from pymongo import MongoClient

                client = MongoClient(uri, serverSelectionTimeoutMS=1000)
                client.admin.command("ping")
                db = client.get_default_database("review_db")
                self._collection = db["reviews"]
            except Exception:
                self._collection = None

    def create(self, review: Review) -> Review:
        if self._collection is not None:
            if self._collection.find_one({"product_id": review.product_id, "user_id": review.user_id}):
                raise DuplicateReviewError("User has already reviewed this product")
            self._collection.insert_one(review.model_dump(mode="json"))
            return review
        return self._fallback.create(review)

    def get_by_id(self, review_id: str) -> Optional[Review]:
        if self._collection is not None:
            doc = self._collection.find_one({"id": review_id}, {"_id": 0})
            return Review(**doc) if doc else None
        return self._fallback.get_by_id(review_id)

    def list_reviews(
        self,
        product_id: Optional[str] = None,
        user_id: Optional[str] = None,
        min_rating: Optional[int] = None,
    ) -> List[Review]:
        if self._collection is not None:
            query: Dict[str, object] = {}
            if product_id:
                query["product_id"] = product_id
            if user_id:
                query["user_id"] = user_id
            if min_rating is not None:
                query["rating"] = {"$gte": min_rating}
            docs = self._collection.find(query, {"_id": 0}).sort("created_at", -1)
            return [Review(**d) for d in docs]
        return self._fallback.list_reviews(product_id=product_id, user_id=user_id, min_rating=min_rating)

    def update(self, review: Review) -> Review:
        if self._collection is not None:
            self._collection.replace_one({"id": review.id}, review.model_dump(mode="json"))
            return review
        return self._fallback.update(review)

    def delete(self, review_id: str) -> bool:
        if self._collection is not None:
            res = self._collection.delete_one({"id": review_id})
            return res.deleted_count > 0
        return self._fallback.delete(review_id)

    def ping(self) -> bool:
        if self._collection is not None:
            try:
                self._collection.database.client.admin.command("ping")
                return True
            except Exception:
                return False
        return self._fallback.ping()
