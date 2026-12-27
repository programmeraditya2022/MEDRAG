from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Path,
    Query,
    Response,
)

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.api.prescriptions import get_owned_patient
from app.core.config import settings
from app.core.database import get_db

from app.models import (
    User,
    CaregiverAccess,
    Prescription,
    PackagingScan,
)

from app.models.profile import (
    MedicationProfile as Profile,
    ProfileRevision,
    OriginalImage,
)

from app.schemas.profile import (
    Draft,
    Change,
    ProfileSummary,
    OwnerView,
    RevisionView,
)

from app.services.originals import read_original

from app.services.profile_service import (
    create,
    transition,
    blocked,
)


def development_only(response: Response):
    response.headers["Cache-Control"] = "no-store"

    if settings.APP_ENV != "development" or settings.DEBUG:
        raise HTTPException(
            503,
            "Profiles require development mode and DEBUG=false",
        )


router = APIRouter(
    prefix="/api/v1",
    tags=["Medication profiles"],
    dependencies=[Depends(development_only)],
)


def owner(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return get_owned_patient(db, user.id)


def owned(db, patient, pid, lock=False):
    query = select(Profile).where(
        Profile.id == pid,
        Profile.patient_id == patient.id,
    )

    if lock:
        query = query.with_for_update()

    profile = db.scalar(query)

    if not profile:
        raise HTTPException(404, "Profile not found")

    return profile


@router.post(
    "/profiles/",
    status_code=201,
    response_model=OwnerView,
)
def new_profile(
    body: Draft,
    patient=Depends(owner),
    db: Session = Depends(get_db),
):
    return create(
        db,
        patient.id,
        patient.user_id,
        body,
    )


@router.get(
    "/profiles/",
    response_model=list[ProfileSummary],
)
def list_profiles(
    patient=Depends(owner),
    db: Session = Depends(get_db),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    return db.scalars(
        select(Profile)
        .where(Profile.patient_id == patient.id)
        .order_by(Profile.id.desc())
        .limit(limit)
        .offset(offset)
    ).all()


@router.get(
    "/profiles/{pid}",
    response_model=OwnerView,
)
def profile(
    pid: int = Path(..., ge=1, le=2147483647),
    patient=Depends(owner),
    db: Session = Depends(get_db),
):
    record = owned(db, patient, pid)

    allowed = (
        record.state == "confirmed"
        and bool(record.details)
        and not blocked(db, record)
    )

    return OwnerView.model_validate(
        record, from_attributes=True
    ).model_copy(
        update={"scheduling_allowed": allowed}
    )


@router.post(
    "/profiles/{pid}/actions",
    response_model=OwnerView,
)
def change(
    body: Change,
    pid: int = Path(..., ge=1, le=2147483647),
    patient=Depends(owner),
    db: Session = Depends(get_db),
):
    return transition(
        db,
        owned(db, patient, pid, True),
        patient.user_id,
        body,
    )


@router.get(
    "/profiles/{pid}/history",
    response_model=list[RevisionView],
)
def history(
    pid: int = Path(..., ge=1, le=2147483647),
    patient=Depends(owner),
    db: Session = Depends(get_db),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    owned(db, patient, pid)

    return db.scalars(
        select(ProfileRevision)
        .where(ProfileRevision.profile_id == pid)
        .order_by(ProfileRevision.version.desc())
        .limit(limit)
        .offset(offset)
    ).all()


@router.get("/shared-profiles/{patient_id}")
def shared(
    patient_id: int = Path(..., ge=1, le=2147483647),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    access = db.scalar(
        select(CaregiverAccess.id).where(
            CaregiverAccess.patient_id == patient_id,
            CaregiverAccess.caregiver_id == user.id,
            CaregiverAccess.status == "approved",
        )
    )

    if access is None:
        raise HTTPException(
            404, "Shared records unavailable"
        )

    rows = db.scalars(
        select(Profile)
        .where(
            Profile.patient_id == patient_id,
            Profile.shared.is_(True),
            Profile.state == "confirmed",
        )
        .order_by(Profile.id.desc())
        .limit(limit)
        .offset(offset)
    ).all()

    return [
        dict(
            id=p.id,
            version=p.version,
            details=p.details,
            state=p.state,
            scheduling_allowed=False,
        )
        for p in rows
        if not blocked(db, p)
    ]


def image_record(db, patient, kind, source_id):
    if kind == "rx":
        model = Prescription
        column = OriginalImage.prescription_id
    else:
        model = PackagingScan
        column = OriginalImage.scan_id

    pair = db.execute(
        select(OriginalImage, model.image_sha256)
        .join(model, column == model.id)
        .where(
            column == source_id,
            model.patient_id == patient.id,
            OriginalImage.patient_id == patient.id,
        )
    ).one_or_none()

    if pair is None:
        raise HTTPException(
            404, "No retained original for this source"
        )

    return pair


@router.get(
    "/originals/{kind}/{source_id}",
    response_class=Response,
)
def original(
    kind: Literal["rx", "pack"],
    source_id: int = Path(..., ge=1, le=2147483647),
    patient=Depends(owner),
    db: Session = Depends(get_db),
):
    row, digest = image_record(
        db, patient, kind, source_id
    )

    if row.created_at <= (
        datetime.now(timezone.utc) - timedelta(days=30)
    ):
        raise HTTPException(410, "Demo image expired")

    raw = read_original(row, kind, source_id, digest)

    return Response(
        raw,
        media_type="application/octet-stream",
        headers={
            "Content-Disposition": (
                f'attachment; filename="{kind}-{source_id}.bin"'
            ),
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.delete(
    "/originals/{kind}/{source_id}",
    status_code=204,
)
def delete_original(
    kind: Literal["rx", "pack"],
    source_id: int = Path(..., ge=1, le=2147483647),
    confirm: Literal["delete-original"] = Query(...),
    patient=Depends(owner),
    db: Session = Depends(get_db),
):
    row, _ = image_record(
        db, patient, kind, source_id
    )

    db.delete(row)
    db.commit()

    return Response(
        status_code=204,
        headers={"Cache-Control": "no-store"},
    )