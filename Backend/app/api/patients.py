from fastapi import (
    APIRouter,
    Depends,
    HTTPException
)

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.dependencies import get_current_user

from app.models import User, Patient

from app.schemas.patient import (
    PatientCreate,
    PatientUpdate,
    PatientResponse
)


router = APIRouter(
    prefix="/api/v1/patients",
    tags=["Patients"]
)


def find_patient(db: Session, user_id: int):

    statement = select(Patient).where(
        Patient.user_id == user_id
    )

    return db.execute(
        statement
    ).scalar_one_or_none()


@router.post(
    "/",
    response_model=PatientResponse,
    status_code=201
)
def create_patient(
    patient_data: PatientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    if find_patient(db, current_user.id):

        raise HTTPException(
            status_code=409,
            detail="Patient profile already exists"
        )

    patient = Patient(
        user_id=current_user.id,
        **patient_data.model_dump()
    )

    db.add(patient)

    try:

        db.commit()

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Patient profile already exists"
        )

    db.refresh(patient)

    return patient


@router.get(
    "/me",
    response_model=PatientResponse
)
def get_patient(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    patient = find_patient(
        db,
        current_user.id
    )

    if patient is None:

        raise HTTPException(
            status_code=404,
            detail="Patient profile not found"
        )

    return patient


@router.patch(
    "/me",
    response_model=PatientResponse
)
def update_patient(
    patient_data: PatientUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    patient = find_patient(
        db,
        current_user.id
    )

    if patient is None:

        raise HTTPException(
            status_code=404,
            detail="Patient profile not found"
        )

    update_data = patient_data.model_dump(
        exclude_unset=True
    )

    for field, value in update_data.items():

        if value is None and field != "date_of_birth":

            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null"
            )

        setattr(patient, field, value)

    db.commit()
    db.refresh(patient)

    return patient