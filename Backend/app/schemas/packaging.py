from datetime import datetime

from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
)


PackagingType = Literal[
    "strip",
    "box",
    "bottle",
    "unknown",
]


class PackagingScanSummary(BaseModel):

    id: int

    patient_id: int

    packaging_type: PackagingType

    original_filename: str

    mean_recognition_score: float = Field(
        ge=0,
        le=1,
    )

    uncertainty_flags: list[str]

    status: Literal["needs_review"]

    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )


class PackagingScanResponse(
    PackagingScanSummary
):

    image_sha256: str

    ocr_text: str

    ocr_results: dict

    extracted_information: dict

    catalogue_candidates: list[dict]

    recognizer_version: str

    catalogue_hash: str