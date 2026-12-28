import hashlib
import logging

from pathlib import Path

from importlib.metadata import (
    version,
    PackageNotFoundError,
)

import cv2

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
    Path as APIPath,
)

from PIL import (
    Image,
    UnidentifiedImageError,
)

from sqlalchemy import select

from sqlalchemy.orm import Session

from app.api.dependencies import (
    get_current_user,
)

from app.api.prescriptions import (
    get_owned_patient,
)

from app.core.config import settings

from app.core.database import get_db

from app.models import (
    User,
    PackagingScan,
)

from app.schemas.packaging import (
    PackagingType,
    PackagingScanSummary,
    PackagingScanResponse,
)

from app.services.image_service import (
    preprocess_image,
    MAX_FILE_SIZE,
)

from app.services.ocr_service import (
    extract_text,
)

from app.services.extraction_service import (
    load_catalogue,
)

from app.services.packaging_service import (
    extract_packaging_information,
)


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/api/v1/packaging",
    tags=["Medicine Packaging"],
)


def get_package_version(package_name):

    try:

        return version(package_name)

    except PackageNotFoundError:

        return "unknown"


from app.core.protection import ocr_slot

@router.post(
    "/upload", dependencies=[Depends(ocr_slot)],
    response_model=PackagingScanResponse,
    status_code=201,
)
def upload_packaging(

    file: UploadFile = File(...),

    packaging_type: PackagingType = Form(
        "unknown"
    ),

    db: Session = Depends(get_db),

    current_user: User = Depends(
        get_current_user
    ),

):

    user_id = current_user.id

    patient = get_owned_patient(
        db,
        user_id,
    )

    patient_id = patient.id

    # Release the read transaction before
    # running CPU-intensive OCR.

    db.rollback()

    try:

        image_bytes = file.file.read(
            MAX_FILE_SIZE + 1
        )

    finally:

        file.file.close()

    if len(image_bytes) > MAX_FILE_SIZE:

        raise HTTPException(
            status_code=413,
            detail="Image exceeds 10 MB limit",
        )

    try:

        processed_image, metadata = (
            preprocess_image(image_bytes)
        )

    except (

        ValueError,
        OSError,
        SyntaxError,
        UnidentifiedImageError,
        Image.DecompressionBombError,
        cv2.error,

    ):

        raise HTTPException(
            status_code=400,
            detail="Invalid or unsupported image",
        ) from None

    try:

        ocr_result = extract_text(
            processed_image
        )

    except Exception:

        logger.error(
            "Packaging OCR inference failed"
        )

        raise HTTPException(
            status_code=503,
            detail="OCR service unavailable",
        ) from None

    current_patient = get_owned_patient(
        db,
        user_id,
    )

    if current_patient.id != patient_id:

        raise HTTPException(
            status_code=404,
            detail="Patient profile not found",
        )

    include_unverified = (
        settings.APP_ENV == "development"
    )

    catalogue = load_catalogue(
        db,
        include_unverified=include_unverified,
    )

    recognition = (
        extract_packaging_information(

            ocr_text=ocr_result["full_text"],

            ocr_results=ocr_result,

            catalogue=catalogue,

        )
    )

    image_hash = hashlib.sha256(
        image_bytes
    ).hexdigest()

    filename = Path(
        (
            file.filename or "packaging"
        ).replace("\\", "/")
    ).name[:255]

    scan = PackagingScan(

        patient_id=patient_id,

        packaging_type=packaging_type,

        original_filename=filename,

        image_sha256=image_hash,

        ocr_text=ocr_result["full_text"],

        ocr_results={

            "engine": ocr_result["engine"],

            "region_count": (
                ocr_result["region_count"]
            ),

            "regions": ocr_result["regions"],

            "image_metadata": metadata,

            "include_unverified_catalogue": (
                include_unverified
            ),

            "package_versions": {

                "paddleocr": (
                    get_package_version(
                        "paddleocr"
                    )
                ),

                "paddlepaddle": (
                    get_package_version(
                        "paddlepaddle"
                    )
                ),

                "paddlex": (
                    get_package_version(
                        "paddlex"
                    )
                ),

            },

        },

        mean_recognition_score=(
            ocr_result[
                "mean_recognition_score"
            ]
        ),

        extracted_information=(
            recognition[
                "extracted_information"
            ]
        ),

        catalogue_candidates=(
            recognition[
                "catalogue_candidates"
            ]
        ),

        uncertainty_flags=(
            recognition[
                "uncertainty_flags"
            ]
        ),

        recognizer_version=(
            recognition[
                "recognizer_version"
            ]
        ),

        catalogue_hash=(
            recognition[
                "catalogue_hash"
            ]
        ),

        status="needs_review",

    )

    from app.services.originals import store_original
    db.add(scan)
    store_original(db, scan, "pack", image_bytes)

    try:

        db.commit()

    except Exception:

        db.rollback()

        raise

    db.refresh(scan)

    return scan


@router.get(
    "/",
    response_model=list[
        PackagingScanSummary
    ],
)
def list_packaging_scans(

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

    current_user: User = Depends(
        get_current_user
    ),

):

    patient = get_owned_patient(
        db,
        current_user.id,
    )

    statement = (

        select(PackagingScan)

        .where(
            PackagingScan.patient_id
            == patient.id
        )

        .order_by(
            PackagingScan.created_at.desc(),
            PackagingScan.id.desc(),
        )

        .offset(offset)

        .limit(limit)

    )

    return db.execute(
        statement
    ).scalars().all()


@router.get(
    "/{scan_id}",
    response_model=PackagingScanResponse,
)
def get_packaging_scan(

    scan_id: int = APIPath(
        ...,
        ge=1,
        le=2147483647,
    ),

    db: Session = Depends(get_db),

    current_user: User = Depends(
        get_current_user
    ),

):

    patient = get_owned_patient(
        db,
        current_user.id,
    )

    statement = select(
        PackagingScan
    ).where(

        PackagingScan.id == scan_id,

        PackagingScan.patient_id
        == patient.id,

    )

    scan = db.execute(
        statement
    ).scalar_one_or_none()

    if scan is None:

        raise HTTPException(
            status_code=404,
            detail="Packaging scan not found",
        )

    return scan