from typing import Literal

from fastapi import (
    APIRouter,
    Depends,
    Path,
)

from sqlalchemy.orm import Session

from app.api.profiles import (
    owner,
    development_only,
)

from app.core.database import get_db

from app.services.missed_dose_service import review_event


router = APIRouter(
    prefix="/api/v1/safety",
    tags=["Medication Safety"],
    dependencies=[
        Depends(development_only),
    ],
)


@router.get("/missed-dose/{event_id}")
def missed_dose(
    event_id: int = Path(
        ...,
        ge=1,
        le=2147483647,
    ),
    language: Literal["en", "hi"] = "en",
    patient=Depends(owner),
    db: Session = Depends(get_db),
):
    return review_event(
        db=db,
        patient_id=patient.id,
        event_id=event_id,
        language=language,
    )
    