from datetime import datetime, timezone
from typing import Dict, Optional
from pydantic import BaseModel, Field


class ReviewCreate(BaseModel):
    product_id: str = Field(..., min_length=1)
    user_id: str = Field(..., min_length=1)
    rating: int = Field(..., ge=1, le=5)
    title: str = Field(..., min_length=1, max_length=120)
    comment: str = Field(..., min_length=1, max_length=2000)
    verified_purchase: bool = False


class ReviewUpdate(BaseModel):
    rating: Optional[int] = Field(default=None, ge=1, le=5)
    title: Optional[str] = Field(default=None, min_length=1, max_length=120)
    comment: Optional[str] = Field(default=None, min_length=1, max_length=2000)


class Review(BaseModel):
    id: str
    product_id: str
    user_id: str
    rating: int
    title: str
    comment: str
    verified_purchase: bool = False
    helpful_votes: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class RatingSummary(BaseModel):
    product_id: str
    average_rating: float
    total_reviews: int
    rating_distribution: Dict[str, int]
