from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    Path,
)

from sqlalchemy import select

from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user

from app.api.prescriptions import get_owned_patient

from app.core.database import get_db

from app.core.config import settings

from app.models import (
    User,
    Prescription,
    PrescriptionItem,
    PrescriptionExtractionRun,
    PackagingScan,
    MedicineVerification,
)

from app.schemas.verification import (
    VerificationCreate,
    VerificationResponse,
    VerificationSummary,
)

from app.services.extraction_service import (
    load_catalogue,
)

from app.services.verification_service import (
    verify_medicine,
)


router = APIRouter(

    prefix="/api/v1/verifications",

    tags=["Medicine Cross-Verification"],

)


@router.post(
    "/",
    response_model=VerificationResponse,
    status_code=201,
)
def create_verification(

    payload: VerificationCreate,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user),

):

    patient = get_owned_patient(
        db,
        current_user.id,
    )

    statement = (

        select(
            PrescriptionItem,
            PrescriptionExtractionRun,
        )

        .join(

            PrescriptionExtractionRun,

            PrescriptionItem.extraction_run_id
            == PrescriptionExtractionRun.id,

        )

        .join(

            Prescription,

            PrescriptionExtractionRun.prescription_id
            == Prescription.id,

        )

        .where(

            PrescriptionItem.id
            == payload.prescription_item_id,

            Prescription.patient_id
            == patient.id,

        )

    )

    record = db.execute(
        statement
    ).one_or_none()

    if record is None:

        raise HTTPException(
            status_code=404,
            detail="Prescription item not found",
        )

    item, run = record

    scan = db.scalar(

        select(PackagingScan).where(

            PackagingScan.id
            == payload.packaging_scan_id,

            PackagingScan.patient_id
            == patient.id,

        )

    )

    if scan is None:

        raise HTTPException(
            status_code=404,
            detail="Packaging scan not found",
        )

    development = (
        settings.APP_ENV == "development"
    )

    catalogue = load_catalogue(

        db,

        include_unverified=development,

    )

    demo_mode = bool(

        development

        and catalogue

        and all(

            product.get("source") == "DEMO"

            for product in catalogue

        )

    )

    if not demo_mode:

        raise HTTPException(
            status_code=503,
            detail=(
                "Real catalogue verification "
                "has not been validated"
            ),
        )

    output = verify_medicine(

        item=item,

        scan=scan,

        run=run,

        catalogue=catalogue,

        demo_mode=demo_mode,

    )

    verification = MedicineVerification(

        patient_id=patient.id,

        prescription_item_id=item.id,

        packaging_scan_id=scan.id,

        result=output["result"],

        comparison=output["comparison"],

        issues=output["issues"],

        verification_version=output[
            "verification_version"
        ],

        evidence_hash=output["evidence_hash"],

        status="needs_review",

    )

    db.add(verification)

    try:

        db.commit()

    except Exception:

        db.rollback()

        raise

    db.refresh(verification)

    return verification


@router.get(
    "/",
    response_model=list[VerificationSummary],
)
def list_verifications(

    limit: int = Query(
        default=20,
        ge=1,
        le=100,
    ),

    offset: int = Query(
        default=0,
        ge=0,
    ),

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user),

):

    patient = get_owned_patient(
        db,
        current_user.id,
    )

    return db.scalars(

        select(MedicineVerification)

        .where(
            MedicineVerification.patient_id
            == patient.id
        )

        .order_by(

            MedicineVerification.created_at.desc(),

            MedicineVerification.id.desc(),

        )

        .offset(offset)

        .limit(limit)

    ).all()


@router.get(
    "/{verification_id}",
    response_model=VerificationResponse,
)
def get_verification(

    verification_id: int = Path(
        ...,
        ge=1,
        le=2147483647,
    ),

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user),

):

    patient = get_owned_patient(
        db,
        current_user.id,
    )

    verification = db.scalar(

        select(MedicineVerification).where(

            MedicineVerification.id
            == verification_id,

            MedicineVerification.patient_id
            == patient.id,

        )

    )

    if verification is None:

        raise HTTPException(
            status_code=404,
            detail="Verification not found",
        )

    return verification