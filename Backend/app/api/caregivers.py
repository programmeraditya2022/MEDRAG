from fastapi import (
    APIRouter,
    Depends,
    HTTPException
)

from sqlalchemy import select, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.dependencies import get_current_user

from app.models import (
    User,
    Patient,
    CaregiverAccess
)

from app.schemas.caregiver import (
    CaregiverRequest,
    CaregiverResponse
)


router = APIRouter(
    prefix="/api/v1/caregivers",
    tags=["Caregivers"]
)


@router.post(
    "/request",
    response_model=CaregiverResponse,
    status_code=201
)
def request_access(
    request: CaregiverRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    patient = db.get(
        Patient,
        request.patient_id
    )

    if patient is None:

        raise HTTPException(
            status_code=404,
            detail="Patient profile not found"
        )

    if patient.user_id == current_user.id:

        raise HTTPException(
            status_code=400,
            detail="Cannot request access to yourself"
        )

    statement = select(CaregiverAccess).where(
        CaregiverAccess.caregiver_id == current_user.id,
        CaregiverAccess.patient_id == patient.id
    )

    existing = db.execute(
        statement
    ).scalar_one_or_none()

    if existing:

        raise HTTPException(
            status_code=409,
            detail="Access relationship already exists"
        )

    access = CaregiverAccess(
        caregiver_id=current_user.id,
        patient_id=patient.id,
        relationship=request.relationship,
        status="pending"
    )

    db.add(access)

    try:

        db.commit()

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Access relationship already exists"
        )

    db.refresh(access)

    return access


@router.get(
    "/",
    response_model=list[CaregiverResponse]
)
def list_access(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    statement = (
        select(CaregiverAccess)
        .join(
            Patient,
            Patient.id == CaregiverAccess.patient_id
        )
        .where(
            or_(
                CaregiverAccess.caregiver_id
                == current_user.id,

                Patient.user_id
                == current_user.id
            )
        )
    )

    return db.execute(
        statement
    ).scalars().all()


def get_owned_access(
    db: Session,
    access_id: int,
    user_id: int
):

    statement = (
        select(CaregiverAccess)
        .join(
            Patient,
            Patient.id == CaregiverAccess.patient_id
        )
        .where(
            CaregiverAccess.id == access_id,
            Patient.user_id == user_id
        )
        .with_for_update()
    )

    access = db.execute(
        statement
    ).scalar_one_or_none()

    if access is None:

        raise HTTPException(
            status_code=404,
            detail="Access request not found"
        )

    return access


@router.patch(
    "/{access_id}/approve",
    response_model=CaregiverResponse
)
def approve_access(
    access_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    access = get_owned_access(
        db,
        access_id,
        current_user.id
    )

    if access.status != "pending":

        raise HTTPException(
            status_code=409,
            detail="Only pending requests can be approved"
        )

    access.status = "approved"

    db.commit()
    db.refresh(access)

    return access


@router.patch(
    "/{access_id}/revoke",
    response_model=CaregiverResponse
)
def revoke_access(
    access_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    access = get_owned_access(
        db,
        access_id,
        current_user.id
    )

    access.status = "revoked"

    db.commit()
    db.refresh(access)

    return access