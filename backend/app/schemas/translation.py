from typing import Literal

from pydantic import BaseModel, Field, field_validator


class TranslationRequest(BaseModel):
    text: str = Field(min_length=1, max_length=20_000)
    source_language: Literal['en', 'kn']
    target_language: Literal['en', 'kn']

    @field_validator('text')
    @classmethod
    def validate_text(cls, value: str) -> str:
        return value.strip()


class TranslationResponse(BaseModel):
    text: str
    source_language: Literal['en', 'kn']
    target_language: Literal['en', 'kn']
    cached: bool = False
