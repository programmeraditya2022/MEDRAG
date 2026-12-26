from datetime import datetime

from sqlalchemy import (
    String,
    Text,
    Float,
    DateTime,
    ForeignKey,
    CheckConstraint,
    func
)

from sqlalchemy.dialects.postgresql import JSONB

from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Prescription(Base):

    __tablename__ = "prescriptions"

    __table_args__ = (
        CheckConstraint(
            "status IN ('extracted', 'needs_review')",
            name="ck_prescription_status"
        ),
        CheckConstraint(
            "mean_recognition_score >= 0 "
            "AND mean_recognition_score <= 1",
            name="ck_prescription_ocr_score"
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True
    )

    patient_id: Mapped[int] = mapped_column(
        ForeignKey("patients.id"),
        nullable=False,
        index=True
    )

    original_filename: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    image_sha256: Mapped[str] = mapped_column(
        String(64),
        nullable=False
    )

    ocr_text: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    ocr_results: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False
    )

    mean_recognition_score: Mapped[float] = mapped_column(
        Float,
        nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="needs_review",
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )