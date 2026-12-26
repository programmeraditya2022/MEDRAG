from datetime import datetime

from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
)


class VerificationCreate(BaseModel):

    prescription_item_id: int = Field(
        ge=1,
        le=2147483647,
        strict=True,
    )

    packaging_scan_id: int = Field(
        ge=1,
        le=2147483647,
        strict=True,
    )

    model_config = ConfigDict(
        extra="forbid"
    )


class VerificationSummary(BaseModel):

    id: int

    patient_id: int

    prescription_item_id: int

    packaging_scan_id: int

    result: Literal[
        "match",
        "mismatch",
        "inconclusive",
    ]

    status: Literal["needs_review"]

    verification_version: str

    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )


class VerificationResponse(
    VerificationSummary
):

    comparison: dict

    issues: list[str]

    evidence_hash: str