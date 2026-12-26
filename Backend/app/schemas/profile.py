from datetime import datetime
from typing import Annotated, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)


Id = Annotated[
    int,
    Field(strict=True, ge=1, le=2147483647),
]

Label = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=180,
    ),
]

Reason = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=3,
        max_length=500,
    ),
]


class Strict(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        strict=True,
    )


class Draft(Strict):
    item_id: Id
    verification_id: Id | None = None


class Details(Strict):
    medicine_name: Label
    strength: Label
    dosage: Label
    dosage_form: Label
    route: Label
    duration: Label
    frequency: Label | None = None
    timing: Label | None = None
    release_formulation: Label | None = None

    @model_validator(mode="after")
    def require_directions(self):
        if not (self.frequency or self.timing):
            raise ValueError(
                "Provide explicit frequency or timing"
            )
        return self


class Change(Strict):
    version: Id

    action: Literal[
        "correct",
        "confirm",
        "reject",
        "discontinue",
        "share",
        "unshare",
    ]

    reason: Reason

    details: Details | None = None

    reviewed: bool = False

    @model_validator(mode="after")
    def check_action(self):
        if (self.action == "correct") != (
            self.details is not None
        ):
            raise ValueError(
                "Only correct accepts a complete details object"
            )

        if self.action == "confirm" and not self.reviewed:
            raise ValueError("Explicit review is required")

        return self


class ProfileSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    item_id: int
    verification_id: int | None
    state: str
    version: int
    shared: bool
    created_at: datetime


class OwnerView(ProfileSummary):
    details: dict
    evidence: dict
    scheduling_allowed: bool = False


class RevisionView(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    version: int
    actor_id: int
    action: str
    reason: str
    snapshot: dict
    created_at: datetime