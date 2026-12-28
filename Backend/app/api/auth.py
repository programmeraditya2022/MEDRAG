from fastapi import Request, Response
from app.core.auth_limit import protect
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status
)

from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import create_access_token

from app.schemas.auth import (
    UserRegister,
    UserResponse,
    TokenResponse
)

from app.services.auth_service import (
    register_user,
    authenticate_user
)

from app.api.dependencies import get_current_user
from app.models import User


router = APIRouter(
    prefix="/api/v1/auth",
    tags=["Authentication"]
)


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register(
    request: Request, response: Response,
    user_data: UserRegister,
    db: Session = Depends(get_db)
):

    protect(request, response)
    return register_user(db, user_data)


@router.post(
    "/login",
    response_model=TokenResponse
)
def login(
    request: Request, response: Response,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):

    protect(request, response, form_data.username)
    user = authenticate_user(
        db,
        form_data.username,
        form_data.password
    )

    if user is None:

        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
            headers={
                "WWW-Authenticate": "Bearer"
            }
        )

    token = create_access_token(user.id)

    return {
        "access_token": token,
        "token_type": "bearer"
    }


@router.get(
    "/me",
    response_model=UserResponse
)
def get_me(
    current_user: User = Depends(get_current_user)
):

    return current_user