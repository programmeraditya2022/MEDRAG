from datetime import datetime, timezone

from zoneinfo import ZoneInfo

from fastapi import HTTPException

from sqlalchemy import select

from app.models.profile import MedicationProfile

from app.models.reminder import (
    MedicationEvent,
    MedicationSchedule,
)

from app.services.reminder_service import profile_valid

from app.services.safety_service import safety_message


def utc_now():
    return datetime.now(timezone.utc)


def minutes_between(first, second):
    return max(
        0,
        int(
            (second - first).total_seconds() // 60
        ),
    )


def review_event(
    db,
    patient_id,
    event_id,
    language,
):
    row = db.execute(
        select(
            MedicationEvent,
            MedicationSchedule,
            MedicationProfile,
        )
        .select_from(MedicationEvent)
        .join(
            MedicationSchedule,
            MedicationSchedule.id
            == MedicationEvent.schedule_id,
        )
        .join(
            MedicationProfile,
            MedicationProfile.id
            == MedicationSchedule.profile_id,
        )
        .where(
            MedicationEvent.id == event_id,
            MedicationSchedule.patient_id == patient_id,
            MedicationProfile.patient_id == patient_id,
        )
    ).one_or_none()

    if row is None:
        raise HTTPException(
            404,
            "Medication event not found",
        )

    event, schedule, profile = row

    if not schedule.active:
        raise HTTPException(
            409,
            "Schedule is inactive",
        )

    if not profile_valid(db, schedule):
        raise HTTPException(
            409,
            "Medication profile requires review",
        )

    now = utc_now()

    if event.scheduled_at > now:
        raise HTTPException(
            409,
            "This event is scheduled in the future",
        )

    if event.status in {
        "taken",
        "skipped",
        "cancelled",
    }:
        raise HTTPException(
            409,
            "This event is already resolved",
        )

    if event.status not in {
        "pending",
        "due",
        "overdue",
        "missed",
    }:
        raise HTTPException(
            409,
            "Unsupported event state",
        )

    zone = ZoneInfo(schedule.timezone)

    future = db.execute(
        select(
            MedicationEvent,
            MedicationSchedule,
            MedicationProfile,
        )
        .select_from(MedicationEvent)
        .join(
            MedicationSchedule,
            MedicationSchedule.id
            == MedicationEvent.schedule_id,
        )
        .join(
            MedicationProfile,
            MedicationProfile.id
            == MedicationSchedule.profile_id,
        )
        .where(
            MedicationSchedule.patient_id == patient_id,
            MedicationProfile.patient_id == patient_id,
            MedicationSchedule.active.is_(True),
            MedicationEvent.scheduled_at > now,
            MedicationEvent.status == "pending",
        )
        .order_by(
            MedicationEvent.scheduled_at,
            MedicationEvent.id,
        )
    ).all()

    upcoming = []

    for next_event, next_schedule, next_profile in future:
        if next_profile.state != "confirmed":
            continue

        if not profile_valid(db, next_schedule):
            continue

        upcoming.append({
            "event_id": next_event.id,
            "medicine_name": next_profile.details.get(
                "medicine_name"
            ),
            "scheduled_at": (
                next_event.scheduled_at
                .astimezone(zone)
                .isoformat()
            ),
            "minutes_remaining": minutes_between(
                now,
                next_event.scheduled_at,
            ),
            "same_schedule": (
                next_schedule.id == schedule.id
            ),
        })

        if len(upcoming) == 5:
            break

    return {
        "event_id": event.id,
        "medicine_name": profile.details.get(
            "medicine_name"
        ),
        "scheduled_at": (
            event.scheduled_at
            .astimezone(zone)
            .isoformat()
        ),
        "current_time": now.astimezone(zone).isoformat(),
        "timezone": schedule.timezone,
        "elapsed_minutes": minutes_between(
            event.scheduled_at,
            now,
        ),
        "recorded_status": event.status,
        "missed_explicitly_recorded": (
            event.status == "missed"
        ),
        "upcoming_events": upcoming,
        "guidance": safety_message(
            "missed_dose",
            language,
        ),
        "interaction_checked": False,
        "personal_dose_recommendation": None,
        "clinical_use_allowed": False,
        "development_only": True,
    }