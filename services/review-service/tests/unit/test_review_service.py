import pytest

from src.models.review import ReviewCreate
from src.repositories.review_repo import DuplicateReviewError, InMemoryReviewRepository
from src.services.review_service import ReviewService


def test_rating_summary_calculation():
    repo = InMemoryReviewRepository(seed=False)
    svc = ReviewService(repo)

    svc.create_review(
        ReviewCreate(product_id="p-1", user_id="u-1", rating=5, title="Great", comment="Loved it")
    )
    svc.create_review(
        ReviewCreate(product_id="p-1", user_id="u-2", rating=3, title="Okay", comment="Good enough")
    )

    summary = svc.get_rating_summary("p-1")
    assert summary.total_reviews == 2
    assert summary.average_rating == 4.0
    assert summary.rating_distribution["5"] == 1
    assert summary.rating_distribution["3"] == 1


def test_duplicate_review_rejected():
    repo = InMemoryReviewRepository(seed=False)
    svc = ReviewService(repo)

    payload = ReviewCreate(product_id="p-2", user_id="u-1", rating=4, title="Nice", comment="Works well")
    svc.create_review(payload)
    with pytest.raises(DuplicateReviewError):
        svc.create_review(payload)
