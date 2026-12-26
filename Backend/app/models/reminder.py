from datetime import datetime, date

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    String,
    UniqueConstraint,
    func,
    text,
)

from sqlalchemy.dialects.postgresql import JSONB

from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class MedicationSchedule(Base):
    __tablename__ = "medication_schedules"

    __table_args__ = (
        CheckConstraint(
            "units_per_dose > 0",
            name="ck_schedule_units",
        ),
        CheckConstraint(
            "initial_stock >= 0 AND remaining_stock >= 0",
            name="ck_schedule_stock",
        ),
        CheckConstraint(
            "refill_threshold >= 0",
            name="ck_schedule_threshold",
        ),
        CheckConstraint(
            "end_date >= start_date",
            name="ck_schedule_dates",
        ),
        Index(
            "uq_active_schedule_profile",
            "profile_id",
            unique=True,
            postgresql_where=text("active = true"),
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    patient_id: Mapped[int] = mapped_column(
        ForeignKey("patients.id"),
        index=True,
    )

    profile_id: Mapped[int] = mapped_column(
        ForeignKey("medication_profiles.id"),
        index=True,
    )

    profile_version: Mapped[int]

    timezone: Mapped[str] = mapped_column(String(64))

    reminder_times: Mapped[list] = mapped_column(JSONB)

    start_date: Mapped[date] = mapped_column(Date)

    end_date: Mapped[date] = mapped_column(Date)

    units_per_dose: Mapped[int]

    initial_stock: Mapped[int]

    remaining_stock: Mapped[int]

    refill_threshold: Mapped[int]

    active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
    )

    notify_caregiver: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
    )

    stopped_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True)
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )


class MedicationEvent(Base):
    __tablename__ = "medication_events"

    __table_args__ = (
        UniqueConstraint(
            "schedule_id",
            "scheduled_at",
            name="uq_schedule_event_time",
        ),
        CheckConstraint(
            "status IN "
            "('pending','due','overdue','taken',"
            "'skipped','missed','cancelled')",
            name="ck_event_status",
        ),
        Index(
            "ix_event_status_time",
            "status",
            "scheduled_at",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    schedule_id: Mapped[int] = mapped_column(
        ForeignKey("medication_schedules.id"),
        index=True,
    )

    scheduled_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True)
    )

    status: Mapped[str] = mapped_column(String(20))

    notified_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True)
    )

    recorded_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True)
    )

    recorded_by: Mapped[int | None] = mapped_column(
        ForeignKey("users.id")
    )

    stock_deducted: Mapped[int] = mapped_column(
        default=0
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )


class MedicationRefill(Base):
    __tablename__ = "medication_refills"

    __table_args__ = (
        CheckConstraint(
            "quantity > 0",
            name="ck_refill_quantity",
        ),
        UniqueConstraint(
            "schedule_id",
            "request_id",
            name="uq_refill_request",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    schedule_id: Mapped[int] = mapped_column(
        ForeignKey("medication_schedules.id"),
        index=True,
    )

    actor_id: Mapped[int] = mapped_column(
        ForeignKey("users.id")
    )

    quantity: Mapped[int]

    request_id: Mapped[str] = mapped_column(String(36))

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )