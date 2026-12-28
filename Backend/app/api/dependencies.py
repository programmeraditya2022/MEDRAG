import jwt

from fastapi import (
    Depends,
    HTTPException,
    status
)

from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.models import User


oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/api/v1/auth/login"
)


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
):

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired access token",
        headers={
            "WWW-Authenticate": "Bearer"
        }
    )

    try:

        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
            options={
                "require": ["sub", "exp", "iat"]
            }
        )

        if payload.get("type") != "access":

            raise credentials_exception

        sub = payload["sub"]
        if not isinstance(sub, str) or not (1 <= len(sub) <= 10):
            raise credentials_exception
        if not sub.isascii() or not sub.isdecimal() or sub.startswith("0"):
            raise credentials_exception
        user_id = int(sub)
        if user_id > 2147483647:
            raise credentials_exception

    except (
        jwt.InvalidTokenError,
        ValueError,
        TypeError,
        KeyError
    ):

        raise credentials_exception

    user = db.get(User, user_id)

    if user is None or not user.is_active:

        raise credentials_exception

    return user