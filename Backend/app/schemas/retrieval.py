from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)


class RetrievalQuery(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    query: str = Field(
        min_length=2,
        max_length=250,
    )

    language: Literal["en", "hi", "all"] = "en"

    top_k: int = Field(
        default=5,
        strict=True,
        ge=1,
        le=10,
    )

    @field_validator("query")
    @classmethod
    def validate_query(cls, value):
        if any(ord(char) < 32 for char in value):
            raise ValueError(
                "Control characters are prohibited"
            )

        return value