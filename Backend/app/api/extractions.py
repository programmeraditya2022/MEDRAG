from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
)

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.api.dependencies import get_current_user

from app.models import (
    User,
    Patient,
    Prescription,
    PrescriptionExtractionRun,
    PrescriptionItem,
)

from app.schemas.extraction import (
    ExtractionRunResponse,
    ExtractionRunSummary,
)

from app.services.extraction_service import (
    EXTRACTOR_VERSION,
    stable_hash,
    load_catalogue,
    extract_medications,
)


router = APIRouter(
    prefix="/api/v1/prescriptions",
    tags=["Medication Extraction"],
)


def get_owned_prescription(
    db: Session,
    prescription_id: int,
    user_id: int,
):

    statement = (
        select(Prescription)
        .join(
            Patient,
            Patient.id == Prescription.patient_id,
        )
        .where(
            Prescription.id == prescription_id,
            Patient.user_id == user_id,
        )
    )

    prescription = db.execute(
        statement
    ).scalar_one_or_none()

    if prescription is None:

        raise HTTPException(
            status_code=404,
            detail="Prescription not found",
        )

    return prescription


@router.post(
    "/{prescription_id}/extract",
    response_model=ExtractionRunResponse,
    status_code=201,
)
def create_extraction(

    prescription_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user),

):

    prescription = get_owned_prescription(
        db,
        prescription_id,
        current_user.id,
    )

    if not prescription.ocr_text.strip():

        raise HTTPException(
            status_code=422,
            detail="Prescription contains no OCR text",
        )

    catalogue = load_catalogue(
        db,
        include_unverified=(
            settings.APP_ENV == "development"
        ),
    )

    result = extract_medications(
        ocr_text=prescription.ocr_text,
        ocr_results=prescription.ocr_results,
        catalogue=catalogue,
    )

    run = PrescriptionExtractionRun(

        prescription_id=prescription.id,

        extractor_version=EXTRACTOR_VERSION,

        source_hash=stable_hash({
            "text": prescription.ocr_text,
            "results": prescription.ocr_results,
        }),

        catalogue_hash=stable_hash(catalogue),

        unassigned_rows=result["unassigned_rows"],

    )

    for item in result["items"]:

        run.items.append(
            PrescriptionItem(
                position=item["position"],
                fields=item["fields"],
                catalogue_candidates=(
                    item["catalogue_candidates"]
                ),
                source_rows=item["source_rows"],
                issues=item["issues"],
                status="needs_review",
            )
        )

    db.add(run)

    try:

        db.commit()

    except Exception:

        db.rollback()

        raise

    db.refresh(run)

    return run


@router.get(
    "/{prescription_id}/extractions",
    response_model=list[ExtractionRunSummary],
)
def list_extractions(

    prescription_id: int,

    limit: int = Query(default=20, ge=1, le=100),

    offset: int = Query(default=0, ge=0),

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user),

):

    get_owned_prescription(
        db,
        prescription_id,
        current_user.id,
    )

    statement = (
        select(PrescriptionExtractionRun)
        .where(
            PrescriptionExtractionRun.prescription_id
            == prescription_id
        )
        .order_by(
            PrescriptionExtractionRun.created_at.desc(),
            PrescriptionExtractionRun.id.desc(),
        )
        .limit(limit)
        .offset(offset)
    )

    return db.execute(
        statement
    ).scalars().all()


@router.get(
    "/{prescription_id}/extractions/{run_id}",
    response_model=ExtractionRunResponse,
)
def get_extraction(

    prescription_id: int,

    run_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user),

):

    get_owned_prescription(
        db,
        prescription_id,
        current_user.id,
    )

    statement = select(
        PrescriptionExtractionRun
    ).where(
        PrescriptionExtractionRun.id == run_id,
        PrescriptionExtractionRun.prescription_id
        == prescription_id,
    )

    run = db.execute(
        statement
    ).scalar_one_or_none()

    if run is None:

        raise HTTPException(
            status_code=404,
            detail="Extraction result not found",
        )

    return run