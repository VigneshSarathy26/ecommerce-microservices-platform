from datetime import datetime, timezone
from typing import Dict, List, Optional
import uuid

from src.models.review import RatingSummary, Review, ReviewCreate, ReviewUpdate
from src.repositories.review_repo import ReviewRepository


class ReviewService:
    def __init__(self, repo: ReviewRepository) -> None:
        self._repo = repo
        self.created_count = 0

    def create_review(self, payload: ReviewCreate) -> Review:
        now = datetime.now(timezone.utc)
        review = Review(
            id=f"rev-{uuid.uuid4().hex[:12]}",
            product_id=payload.product_id.strip(),
            user_id=payload.user_id.strip(),
            rating=payload.rating,
            title=payload.title.strip(),
            comment=payload.comment.strip(),
            verified_purchase=payload.verified_purchase,
            created_at=now,
            updated_at=now,
        )
        saved = self._repo.create(review)
        self.created_count += 1
        return saved

    def get_review(self, review_id: str) -> Optional[Review]:
        return self._repo.get_by_id(review_id)

    def list_reviews(
        self,
        product_id: Optional[str] = None,
        user_id: Optional[str] = None,
        min_rating: Optional[int] = None,
    ) -> List[Review]:
        return self._repo.list_reviews(product_id=product_id, user_id=user_id, min_rating=min_rating)

    def update_review(self, review_id: str, patch: ReviewUpdate) -> Optional[Review]:
        existing = self._repo.get_by_id(review_id)
        if existing is None:
            return None
        updated = existing.model_copy(
            update={
                "rating": patch.rating if patch.rating is not None else existing.rating,
                "title": patch.title.strip() if patch.title is not None else existing.title,
                "comment": patch.comment.strip() if patch.comment is not None else existing.comment,
                "updated_at": datetime.now(timezone.utc),
            }
        )
        return self._repo.update(updated)

    def delete_review(self, review_id: str) -> bool:
        return self._repo.delete(review_id)

    def get_rating_summary(self, product_id: str) -> RatingSummary:
        reviews = self._repo.list_reviews(product_id=product_id)
        dist: Dict[str, int] = {str(star): 0 for star in range(1, 6)}
        for r in reviews:
            dist[str(r.rating)] = dist.get(str(r.rating), 0) + 1
        total = len(reviews)
        avg = round(sum(r.rating for r in reviews) / total, 2) if total > 0 else 0.0
        return RatingSummary(
            product_id=product_id,
            average_rating=avg,
            total_reviews=total,
            rating_distribution=dist,
        )

    def is_ready(self) -> bool:
        return self._repo.ping()
