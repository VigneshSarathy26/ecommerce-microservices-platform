from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class ProductDocument(BaseModel):
    id: str = Field(..., min_length=1)
    sku: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    description: str = ""
    category: str = Field(..., min_length=1)
    brand: str = Field(..., min_length=1)
    price: float = Field(..., gt=0)
    rating: float = Field(default=0.0, ge=0.0, le=5.0)
    in_stock: bool = True
    tags: List[str] = Field(default_factory=list)


class SearchResponse(BaseModel):
    query: str
    total: int
    page: int
    size: int
    results: List[ProductDocument]
    facets: Dict[str, Dict[str, int]] = Field(default_factory=dict)
