from datetime import date
from typing import Annotated, Literal
from uuid import UUID
import re

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


PositiveId = Annotated[
    int,
    Field(strict=True, ge=1, le=2147483647),
]


class StrictInput(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ScheduleCreate(StrictInput):
    profile_id: PositiveId

    profile_version: PositiveId

    timezone: Literal["Asia/Kolkata"] = "Asia/Kolkata"

    reminder_times: list[str] = Field(
        min_length=1,
        max_length=6,
    )

    start_date: date

    end_date: date

    units_per_dose: int = Field(
        strict=True,
        ge=1,
        le=100,
    )

    initial_stock: int = Field(
        strict=True,
        ge=0,
        le=100000,
    )

    refill_threshold: int = Field(
        strict=True,
        ge=0,
        le=100000,
    )

    reviewed: bool = Field(strict=True)

    notify_caregiver: bool = Field(
        default=False,
        strict=True,
    )

    @field_validator("reminder_times")
    @classmethod
    def validate_times(cls, values):
        for value in values:
            if not re.fullmatch(
                r"(?:[01]\d|2[0-3]):[0-5]\d",
                value,
            ):
                raise ValueError(
                    "Time must use HH:MM format"
                )

        if len(values) != len(set(values)):
            raise ValueError(
                "Duplicate reminder times are not allowed"
            )

        return sorted(values)

    @model_validator(mode="after")
    def validate_schedule(self):
        if not self.reviewed:
            raise ValueError(
                "Manual schedule review is required"
            )

        if self.end_date < self.start_date:
            raise ValueError("Invalid date range")

        days = (
            self.end_date - self.start_date
        ).days + 1

        if days > 366:
            raise ValueError(
                "Schedule cannot exceed 366 days"
            )

        return self


class EventRecord(StrictInput):
    status: Literal[
        "taken",
        "skipped",
        "missed",
    ]


class RefillCreate(StrictInput):
    quantity: int = Field(
        strict=True,
        ge=1,
        le=100000,
    )

    request_id: UUID