from datetime import datetime

from pydantic import (
    BaseModel,
    Field,
    ConfigDict
)


class CaregiverRequest(BaseModel):

    patient_id: int = Field(gt=0)

    relationship: str = Field(
        min_length=2,
        max_length=50
    )


class CaregiverResponse(BaseModel):

    id: int
    caregiver_id: int
    patient_id: int
    relationship: str
    status: str
    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )