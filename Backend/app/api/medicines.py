from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query
)

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db

from app.api.dependencies import get_current_user

from app.models import User, Medicine

from app.schemas.medicine import (
    MedicineResponse,
    MedicineSearchResult
)

from app.services.medicine_service import (
    search_medicines
)


router = APIRouter(
    prefix="/api/v1/medicines",
    tags=["Medicines"]
)


@router.get(
    "/search",
    response_model=list[MedicineSearchResult]
)
def search(
    q: str = Query(
        min_length=2,
        max_length=200
    ),

    limit: int = Query(
        default=10,
        ge=1,
        le=50
    ),

    include_unverified: bool = False,

    db: Session = Depends(get_db),

    current_user: User = Depends(
        get_current_user
    )
):

    if (
        include_unverified
        and settings.APP_ENV != "development"
    ):

        raise HTTPException(
            status_code=403,
            detail="Unverified records are disabled"
        )

    return search_medicines(
        db=db,
        query=q,
        limit=limit,
        verified_only=not include_unverified
    )


@router.get(
    "/{medicine_id}",
    response_model=MedicineResponse
)
def get_medicine(
    medicine_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(
        get_current_user
    )
):

    medicine = db.get(
        Medicine,
        medicine_id
    )

    if medicine is None:

        raise HTTPException(
            status_code=404,
            detail="Medicine not found"
        )

    if (
        not medicine.is_verified
        and settings.APP_ENV != "development"
    ):

        raise HTTPException(
            status_code=404,
            detail="Medicine not found"
        )

    return medicine