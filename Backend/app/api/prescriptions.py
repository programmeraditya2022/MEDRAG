import hashlib
import logging

from pathlib import Path

from fastapi import (
    APIRouter,
    Depends,
    File,
    UploadFile,
    HTTPException,
    Query
)

from PIL import Image, UnidentifiedImageError

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db

from app.api.dependencies import (
    get_current_user
)

from app.models import (
    User,
    Patient,
    Prescription
)

from app.schemas.prescription import (
    PrescriptionResponse,
    PrescriptionSummary
)

from app.services.image_service import (
    preprocess_image,
    MAX_FILE_SIZE
)

from app.services.ocr_service import (
    extract_text
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/prescriptions",
    tags=["Prescriptions"]
)

def get_owned_patient(
    db: Session,
    user_id: int
):

    patient = db.execute(
        select(Patient).where(
            Patient.user_id == user_id
        )
    ).scalar_one_or_none()

    if patient is None:

        raise HTTPException(
            status_code=404,
            detail="Patient profile not found"
        )

    return patient

from app.core.protection import ocr_slot

@router.post(
    "/upload", dependencies=[Depends(ocr_slot)],
    response_model=PrescriptionResponse,
    status_code=201
)
def upload_prescription(

    file: UploadFile = File(...),

    db: Session = Depends(get_db),

    current_user: User = Depends(
        get_current_user
    )
):

    patient = get_owned_patient(
        db,
        current_user.id
    )

    try:

        image_bytes = file.file.read(
            MAX_FILE_SIZE + 1
        )

    finally:

        file.file.close()

    if len(image_bytes) > MAX_FILE_SIZE:

        raise HTTPException(
            status_code=413,
            detail="Image exceeds 10 MB limit"
        )

    try:

        processed_image, metadata = (
            preprocess_image(image_bytes)
        )

    except (
        ValueError,
        OSError,
        UnidentifiedImageError,
        Image.DecompressionBombError
    ):

        raise HTTPException(
            status_code=400,
            detail="Invalid or unsupported image"
        )

    try:

        result = extract_text(
            processed_image
        )

    except Exception:

        logger.error(
            "Prescription OCR inference failed"
        )

        raise HTTPException(
            status_code=503,
            detail="OCR service unavailable"
        )

    image_hash = hashlib.sha256(
        image_bytes
    ).hexdigest()

    filename = Path(
        (file.filename or "prescription")
        .replace("\\", "/")
    ).name[:255]

    prescription = Prescription(

        patient_id=patient.id,

        original_filename=filename,

        image_sha256=image_hash,

        ocr_text=result["full_text"],

        ocr_results={
            "engine": result["engine"],
            "region_count": result["region_count"],
            "regions": result["regions"],
            "image_metadata": metadata
        },

        mean_recognition_score=(
            result["mean_recognition_score"]
        ),

        status="needs_review"
    )

    from app.services.originals import store_original
    db.add(prescription)
    store_original(db, prescription, "rx", image_bytes)

    try:

        db.commit()

    except Exception:

        db.rollback()

        raise

    db.refresh(prescription)

    return prescription

@router.get(
    "/",
    response_model=list[PrescriptionSummary]
)
def list_prescriptions(

    limit: int = Query(
        default=20,
        ge=1,
        le=100
    ),

    offset: int = Query(
        default=0,
        ge=0
    ),

    db: Session = Depends(get_db),

    current_user: User = Depends(
        get_current_user
    )
):

    patient = get_owned_patient(
        db,
        current_user.id
    )

    statement = (
        select(Prescription)
        .where(
            Prescription.patient_id
            == patient.id
        )
        .order_by(
            Prescription.created_at.desc(),
            Prescription.id.desc()
        )
        .offset(offset)
        .limit(limit)
    )

    return db.execute(
        statement
    ).scalars().all()

@router.get(
    "/{prescription_id}",
    response_model=PrescriptionResponse
)
def get_prescription(

    prescription_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(
        get_current_user
    )
):

    patient = get_owned_patient(
        db,
        current_user.id
    )

    statement = select(
        Prescription
    ).where(

        Prescription.id
        == prescription_id,

        Prescription.patient_id
        == patient.id
    )

    prescription = db.execute(
        statement
    ).scalar_one_or_none()

    if prescription is None:

        raise HTTPException(
            status_code=404,
            detail="Prescription not found"
        )

    return prescription