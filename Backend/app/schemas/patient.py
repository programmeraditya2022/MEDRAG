from datetime import date, datetime
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    PastDate
)


class PatientCreate(BaseModel):

    full_name: str = Field(
        min_length=2,
        max_length=150
    )

    date_of_birth: PastDate | None = None

    preferred_language: Literal[
        "en", "hi"
    ] = "en"


class PatientUpdate(BaseModel):

    full_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150
    )

    date_of_birth: PastDate | None = None

    preferred_language: Literal[
        "en", "hi"
    ] | None = None


class PatientResponse(BaseModel):

    id: int
    user_id: int
    full_name: str
    date_of_birth: date | None
    preferred_language: str
    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )