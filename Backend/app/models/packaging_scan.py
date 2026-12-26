from datetime import datetime

from sqlalchemy import (
    String,
    Text,
    Float,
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


class PackagingScan(Base):

    __tablename__ = "packaging_scans"

    __table_args__ = (

        CheckConstraint(
            "status = 'needs_review'",
            name="ck_packaging_review_status",
        ),

        CheckConstraint(
            "packaging_type IN "
            "('strip', 'box', 'bottle', 'unknown')",
            name="ck_packaging_type",
        ),

        CheckConstraint(
            "mean_recognition_score >= 0 "
            "AND mean_recognition_score <= 1",
            name="ck_packaging_ocr_score",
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

    packaging_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="unknown",
    )

    original_filename: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    image_sha256: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
    )

    ocr_text: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    ocr_results: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
    )

    mean_recognition_score: Mapped[float] = (
        mapped_column(
            Float,
            nullable=False,
        )
    )

    extracted_information: Mapped[dict] = (
        mapped_column(
            JSONB,
            nullable=False,
        )
    )

    catalogue_candidates: Mapped[list] = (
        mapped_column(
            JSONB,
            nullable=False,
            default=list,
        )
    )

    uncertainty_flags: Mapped[list] = (
        mapped_column(
            JSONB,
            nullable=False,
            default=list,
        )
    )

    recognizer_version: Mapped[str] = (
        mapped_column(
            String(100),
            nullable=False,
        )
    )

    catalogue_hash: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="needs_review",
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )