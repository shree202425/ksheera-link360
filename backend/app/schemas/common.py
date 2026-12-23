from typing import Generic, TypeVar
from pydantic import BaseModel, Field

T = TypeVar("T")
class ErrorResponse(BaseModel):
    detail: str
    request_id: str | None = None
class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
class PageMeta(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1, le=100)
    total: int = Field(ge=0)
