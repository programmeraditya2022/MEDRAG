from fastapi import HTTPException, status

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import User
from app.schemas.auth import UserRegister
from app.core.security import (
    hash_password,
    verify_password
)


DUMMY_HASH = hash_password(
    "dummy-password-not-used-for-login"
)


def get_user_by_email(
    db: Session,
    email: str
):

    statement = select(User).where(
        User.email == email.strip().lower()
    )

    return db.execute(
        statement
    ).scalar_one_or_none()


def register_user(
    db: Session,
    user_data: UserRegister
):

    email = str(user_data.email).lower()

    if get_user_by_email(db, email):

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )

    user = User(
        full_name=user_data.full_name.strip(),
        email=email,
        password_hash=hash_password(
            user_data.password
        ),
        is_active=True
    )

    db.add(user)

    try:

        db.commit()

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Unable to register account"
        )

    db.refresh(user)

    return user


def authenticate_user(
    db: Session,
    email: str,
    password: str
):

    user = get_user_by_email(db, email)

    if user is None:

        verify_password(password, DUMMY_HASH)

        return None

    if not verify_password(
        password,
        user.password_hash
    ):

        return None

    if not user.is_active:

        return None

    return user