from typing import Optional
from fastapi import APIRouter, HTTPException, Query, Response, status

from src.models.review import ReviewCreate, ReviewUpdate
from src.repositories.review_repo import DuplicateReviewError
from src.services.review_service import ReviewService


def create_review_router(service: ReviewService) -> APIRouter:
    router = APIRouter(prefix="/api/reviews", tags=["reviews"])

    @router.get("")
    def list_reviews(
        product_id: Optional[str] = Query(default=None),
        user_id: Optional[str] = Query(default=None),
        min_rating: Optional[int] = Query(default=None, ge=1, le=5),
    ):
        items = service.list_reviews(product_id=product_id, user_id=user_id, min_rating=min_rating)
        return {"reviews": [r.model_dump(mode="json") for r in items], "count": len(items)}

    @router.get("/product/{product_id}/summary")
    def rating_summary(product_id: str):
        return service.get_rating_summary(product_id).model_dump(mode="json")

    @router.get("/{review_id}")
    def get_review(review_id: str):
        item = service.get_review(review_id)
        if item is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")
        return item.model_dump(mode="json")

    @router.post("", status_code=status.HTTP_201_CREATED)
    def create_review(payload: ReviewCreate):
        try:
            review = service.create_review(payload)
        except DuplicateReviewError as exc:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
        return review.model_dump(mode="json")

    @router.patch("/{review_id}")
    def update_review(review_id: str, patch: ReviewUpdate):
        updated = service.update_review(review_id, patch)
        if updated is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")
        return updated.model_dump(mode="json")

    @router.delete("/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
    def delete_review(review_id: str):
        if not service.delete_review(review_id):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")
        return Response(status_code=status.HTTP_204_NO_CONTENT)

    return router
