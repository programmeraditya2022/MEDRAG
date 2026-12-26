from datetime import datetime

from pydantic import BaseModel, ConfigDict


class OCREvidence(BaseModel):

    text: str

    region_indices: list[int]

    score: float | None = None

    bbox: list[float] | None = None

    layout_ambiguous: bool = False


class FieldObservation(BaseModel):

    value: str | dict[str, str | None]

    evidence: list[OCREvidence]


class CatalogueCandidate(BaseModel):

    medicine_id: int

    brand_name: str

    match_score: float

    match_type: str

    is_verified: bool

    source: str


class PrescriptionItemResponse(BaseModel):

    id: int

    extraction_run_id: int

    position: int

    fields: dict[str, list[FieldObservation]]

    catalogue_candidates: list[CatalogueCandidate]

    source_rows: list[OCREvidence]

    issues: list[str]

    status: str

    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )


class ExtractionRunSummary(BaseModel):

    id: int

    prescription_id: int

    extractor_version: str

    source_hash: str

    catalogue_hash: str

    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )


class ExtractionRunResponse(ExtractionRunSummary):

    items: list[PrescriptionItemResponse]

    unassigned_rows: list[dict]