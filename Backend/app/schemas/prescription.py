from datetime import datetime

from pydantic import (
    BaseModel,
    ConfigDict
)


class OCRRegion(BaseModel):

    text: str

    recognition_score: float

    bounding_box: list[list[float]]


class OCRResult(BaseModel):

    engine: str

    region_count: int

    regions: list[OCRRegion]

    image_metadata: dict


class PrescriptionResponse(BaseModel):

    id: int

    patient_id: int

    original_filename: str

    ocr_text: str

    ocr_results: OCRResult

    mean_recognition_score: float

    status: str

    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )


class PrescriptionSummary(BaseModel):

    id: int

    original_filename: str

    mean_recognition_score: float

    status: str

    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )