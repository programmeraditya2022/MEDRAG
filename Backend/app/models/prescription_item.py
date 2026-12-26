from datetime import datetime

from sqlalchemy import (
    String,
    Integer,
    DateTime,
    ForeignKey,
    CheckConstraint,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class PrescriptionExtractionRun(Base):

    __tablename__ = "prescription_extraction_runs"

    id: Mapped[int] = mapped_column(primary_key=True)

    prescription_id: Mapped[int] = mapped_column(
        ForeignKey("prescriptions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    extractor_version: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    source_hash: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
    )

    catalogue_hash: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
    )

    unassigned_rows: Mapped[list] = mapped_column(
        JSONB,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    items: Mapped[list["PrescriptionItem"]] = relationship(
        back_populates="extraction_run",
        cascade="all, delete-orphan",
        lazy="selectin",
        order_by="PrescriptionItem.position",
    )


class PrescriptionItem(Base):

    __tablename__ = "prescription_items"

    __table_args__ = (
        UniqueConstraint(
            "extraction_run_id",
            "position",
            name="uq_extraction_item_position",
        ),
        CheckConstraint(
            "status = 'needs_review'",
            name="ck_extraction_item_status",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    extraction_run_id: Mapped[int] = mapped_column(
        ForeignKey(
            "prescription_extraction_runs.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    position: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    fields: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
    )

    catalogue_candidates: Mapped[list] = mapped_column(
        JSONB,
        nullable=False,
    )

    source_rows: Mapped[list] = mapped_column(
        JSONB,
        nullable=False,
    )

    issues: Mapped[list] = mapped_column(
        JSONB,
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="needs_review",
        server_default="needs_review",
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    extraction_run: Mapped[
        "PrescriptionExtractionRun"
    ] = relationship(
        back_populates="items",
    )