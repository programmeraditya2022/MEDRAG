from datetime import date
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


APPROVED_URLS = {
    "WHO": {
        "https://qualityhealthservices.who.int/"
        "quality-toolkit/qt-catalog-item/"
        "5-moments-for-medication-safety"
    },
    "FDA": {
        "https://www.fda.gov/consumers/consumer-updates/"
        "create-and-keep-medication-list-your-health"
    },
    "NHS": {
        "https://www.nhs.uk/medicines/paracetamol-for-adults/",
        "https://www.nhs.uk/medicines/cetirizine/",
    },
}


class StrictInput(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )


class PassageInput(StrictInput):
    key: str = Field(
        min_length=2,
        max_length=120,
        pattern=r"^[a-z0-9_-]+$",
    )

    language: Literal["en", "hi"]

    topic: str = Field(
        min_length=2,
        max_length=120,
        pattern=r"^[a-z0-9_-]+$",
    )

    text: str = Field(
        min_length=20,
        max_length=2000,
    )

    @field_validator("text")
    @classmethod
    def validate_text(cls, value):
        if any(
            ord(character) < 32
            for character in value
        ):
            raise ValueError(
                "Control characters are prohibited"
            )

        return value


class SourceInput(StrictInput):
    key: str = Field(
        min_length=2,
        max_length=120,
        pattern=r"^[a-z0-9_-]+$",
    )

    publisher: Literal["WHO", "FDA", "NHS"]

    title: str = Field(
        min_length=3,
        max_length=500,
    )

    url: str = Field(max_length=2048)

    accessed_on: date

    passages: list[PassageInput] = Field(
        min_length=1,
        max_length=500,
    )

    @model_validator(mode="after")
    def validate_source(self):
        if self.url not in APPROVED_URLS[self.publisher]:
            raise ValueError(
                "Source URL is not approved"
            )

        keys = [p.key for p in self.passages]

        if len(keys) != len(set(keys)):
            raise ValueError(
                "Duplicate passage keys"
            )

        return self


class KnowledgeCollection(StrictInput):
    version: int = Field(
        strict=True,
        ge=1,
        le=100000,
    )

    sources: list[SourceInput] = Field(
        min_length=1,
        max_length=1000,
    )

    @model_validator(mode="after")
    def unique_sources(self):
        keys = [s.key for s in self.sources]

        if len(keys) != len(set(keys)):
            raise ValueError(
                "Duplicate source keys"
            )

        return self


class KnowledgeSearch(StrictInput):
    query: str = Field(
        min_length=2,
        max_length=250,
    )

    language: Literal["en", "hi"] = "en"

    limit: int = Field(
        default=5,
        strict=True,
        ge=1,
        le=20,
    )