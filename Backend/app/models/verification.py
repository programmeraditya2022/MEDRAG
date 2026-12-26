from datetime import datetime

from sqlalchemy import (
    String,
    DateTime,
    ForeignKey,
    CheckConstraint,
    func,
)

from sqlalchemy.dialects.postgresql import JSONB

from sqlalchemy.orm import (
    Mapped,
    mapped_column,
)

from app.core.database import Base


class MedicineVerification(Base):

    __tablename__ = "medicine_verifications"

    __table_args__ = (

        CheckConstraint(
            "result IN "
            "('match', 'mismatch', 'inconclusive')",
            name="ck_verification_result",
        ),

        CheckConstraint(
            "status = 'needs_review'",
            name="ck_verification_review",
        ),

    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        autoincrement=True,
    )

    patient_id: Mapped[int] = mapped_column(
        ForeignKey("patients.id"),
        nullable=False,
        index=True,
    )

    prescription_item_id: Mapped[int] = (
        mapped_column(
            ForeignKey("prescription_items.id"),
            nullable=False,
            index=True,
        )
    )

    packaging_scan_id: Mapped[int] = (
        mapped_column(
            ForeignKey("packaging_scans.id"),
            nullable=False,
            index=True,
        )
    )

    result: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    comparison: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
    )

    issues: Mapped[list] = mapped_column(
        JSONB,
        nullable=False,
        default=list,
    )

    verification_version: Mapped[str] = (
        mapped_column(
            String(100),
            nullable=False,
        )
    )

    evidence_hash: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="needs_review",
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )