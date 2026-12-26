from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    String,
    Boolean,
    DateTime,
    Numeric,
    ForeignKey,
    UniqueConstraint,
    CheckConstraint,
    func
)

from sqlalchemy.orm import (
    Mapped,
    mapped_column,
    relationship
)

from app.core.database import Base


class ActiveIngredient(Base):

    __tablename__ = "active_ingredients"

    id: Mapped[int] = mapped_column(
        primary_key=True
    )

    generic_name: Mapped[str] = mapped_column(
        String(200),
        nullable=False
    )

    normalized_name: Mapped[str] = mapped_column(
        String(200),
        unique=True,
        index=True,
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )


class Medicine(Base):

    __tablename__ = "medicine_catalogue"

    __table_args__ = (
        UniqueConstraint(
            "source_name",
            "source_reference",
            name="uq_medicine_source"
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True
    )

    brand_name: Mapped[str] = mapped_column(
        String(200),
        nullable=False
    )

    normalized_name: Mapped[str] = mapped_column(
        String(200),
        index=True,
        nullable=False
    )

    dosage_form: Mapped[str] = mapped_column(
        String(50),
        nullable=False
    )

    manufacturer: Mapped[str | None] = mapped_column(
        String(200),
        nullable=True
    )

    source_name: Mapped[str] = mapped_column(
        String(200),
        nullable=False
    )

    source_reference: Mapped[str] = mapped_column(
        String(500),
        nullable=False
    )

    is_verified: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default="false",
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    compositions: Mapped[
        list["MedicineComposition"]
    ] = relationship(
        back_populates="medicine",
        cascade="all, delete-orphan",
        lazy="selectin"
    )


class MedicineComposition(Base):

    __tablename__ = "medicine_compositions"

    __table_args__ = (
        UniqueConstraint(
            "medicine_id",
            "ingredient_id",
            name="uq_medicine_ingredient"
        ),
        CheckConstraint(
            "strength_value > 0",
            name="ck_positive_strength"
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True
    )

    medicine_id: Mapped[int] = mapped_column(
        ForeignKey(
            "medicine_catalogue.id",
            ondelete="CASCADE"
        ),
        index=True,
        nullable=False
    )

    ingredient_id: Mapped[int] = mapped_column(
        ForeignKey("active_ingredients.id"),
        index=True,
        nullable=False
    )

    strength_value: Mapped[Decimal] = mapped_column(
        Numeric(12, 4),
        nullable=False
    )

    strength_unit: Mapped[str] = mapped_column(
        String(30),
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    medicine: Mapped["Medicine"] = relationship(
        back_populates="compositions"
    )

    ingredient: Mapped["ActiveIngredient"] = relationship(
        lazy="joined"
    )