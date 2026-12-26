from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    LargeBinary,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class OriginalImage(Base):
    __tablename__ = "original_images"

    __table_args__ = (
        CheckConstraint(
            "num_nonnulls(prescription_id, scan_id) = 1",
            name="ck_original_one_source",
        ),
        CheckConstraint(
            "octet_length(nonce) = 12",
            name="ck_original_nonce",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    patient_id: Mapped[int] = mapped_column(
        ForeignKey("patients.id"),
        index=True,
    )

    prescription_id: Mapped[int | None] = mapped_column(
        ForeignKey("prescriptions.id"),
        unique=True,
    )

    scan_id: Mapped[int | None] = mapped_column(
        ForeignKey("packaging_scans.id"),
        unique=True,
    )

    digest: Mapped[str] = mapped_column(String(64))

    wrapped_key: Mapped[bytes] = mapped_column(
        LargeBinary,
        deferred=True,
    )

    nonce: Mapped[bytes] = mapped_column(LargeBinary)

    ciphertext: Mapped[bytes] = mapped_column(
        LargeBinary,
        deferred=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )


class MedicationProfile(Base):
    __tablename__ = "medication_profiles"

    __table_args__ = (
        CheckConstraint(
            "state IN ('draft','confirmed','rejected','discontinued')",
            name="ck_profile_state",
        ),
        CheckConstraint(
            "version > 0",
            name="ck_profile_version",
        ),
        CheckConstraint(
            "NOT shared OR state = 'confirmed'",
            name="ck_profile_share",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    patient_id: Mapped[int] = mapped_column(
        ForeignKey("patients.id"),
        index=True,
    )

    item_id: Mapped[int] = mapped_column(
        ForeignKey("prescription_items.id"),
        unique=True,
    )

    verification_id: Mapped[int | None] = mapped_column(
        ForeignKey("medicine_verifications.id"),
    )

    state: Mapped[str] = mapped_column(String(16))

    version: Mapped[int]

    shared: Mapped[bool] = mapped_column(Boolean)

    details: Mapped[dict] = mapped_column(JSONB)

    evidence: Mapped[dict] = mapped_column(JSONB)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )


class ProfileRevision(Base):
    __tablename__ = "medication_profile_revisions"

    __table_args__ = (
        UniqueConstraint(
            "profile_id",
            "version",
            name="uq_profile_revision",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    profile_id: Mapped[int] = mapped_column(
        ForeignKey("medication_profiles.id"),
    )

    actor_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
    )

    version: Mapped[int]

    action: Mapped[str] = mapped_column(String(24))

    reason: Mapped[str] = mapped_column(String(500))

    snapshot: Mapped[dict] = mapped_column(JSONB)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )