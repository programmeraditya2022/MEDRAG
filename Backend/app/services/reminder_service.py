from datetime import (
    datetime,
    timedelta,
    timezone,
    time,
)

from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError

from app.models.profile import MedicationProfile

from app.models.reminder import (
    MedicationSchedule,
    MedicationEvent,
    MedicationRefill,
)

from app.services.profile_service import blocked


UTC = timezone.utc

OPEN_STATES = ("pending", "due", "overdue")


def utc_now():
    return datetime.now(UTC)


def generate_times(body, now):
    zone = ZoneInfo(body.timezone)

    if body.start_date < now.astimezone(zone).date():
        raise HTTPException(
            422,
            "Start date cannot be in the past",
        )

    current = body.start_date
    result = []

    while current <= body.end_date:
        for value in body.reminder_times:
            local = datetime.combine(
                current,
                time.fromisoformat(value),
                tzinfo=zone,
            )

            scheduled = local.astimezone(UTC)

            if scheduled > now:
                result.append(scheduled)

        current += timedelta(days=1)

    if not result:
        raise HTTPException(
            422,
            "No future reminder times available",
        )

    return result


def profile_valid(db, schedule):
    profile = db.scalar(
        select(MedicationProfile).where(
            MedicationProfile.id == schedule.profile_id,
            MedicationProfile.patient_id
            == schedule.patient_id,
        )
    )

    if not profile:
        return False

    return (
        profile.state == "confirmed"
        and profile.version == schedule.profile_version
        and bool(profile.details)
        and not blocked(db, profile)
    )


def get_schedule(db, patient_id, schedule_id, lock=False):
    query = select(MedicationSchedule).where(
        MedicationSchedule.id == schedule_id,
        MedicationSchedule.patient_id == patient_id,
    )

    if lock:
        query = query.with_for_update()

    schedule = db.scalar(query)

    if not schedule:
        raise HTTPException(404, "Schedule not found")

    return schedule


def create_schedule(db, patient_id, body):
    profile = db.scalar(
        select(MedicationProfile)
        .where(
            MedicationProfile.id == body.profile_id,
            MedicationProfile.patient_id == patient_id,
        )
        .with_for_update()
    )

    if not profile:
        raise HTTPException(404, "Profile not found")

    if (
        profile.state != "confirmed"
        or profile.version != body.profile_version
        or not profile.details
        or blocked(db, profile)
    ):
        raise HTTPException(
            409,
            "Current confirmed profile required",
        )

    existing = db.scalar(
        select(MedicationSchedule.id).where(
            MedicationSchedule.profile_id == profile.id,
            MedicationSchedule.active.is_(True),
        )
    )

    if existing is not None:
        raise HTTPException(
            409,
            "An active schedule already exists",
        )

    times = generate_times(body, utc_now())

    schedule = MedicationSchedule(
        patient_id=patient_id,
        profile_id=profile.id,
        profile_version=profile.version,
        timezone=body.timezone,
        reminder_times=body.reminder_times,
        start_date=body.start_date,
        end_date=body.end_date,
        units_per_dose=body.units_per_dose,
        initial_stock=body.initial_stock,
        remaining_stock=body.initial_stock,
        refill_threshold=body.refill_threshold,
        active=True,
        notify_caregiver=body.notify_caregiver,
    )

    try:
        db.add(schedule)
        db.flush()

        db.add_all([
            MedicationEvent(
                schedule_id=schedule.id,
                scheduled_at=value,
                status="pending",
                stock_deducted=0,
            )
            for value in times
        ])

        db.commit()
        db.refresh(schedule)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            409,
            "Conflicting medication schedule",
        ) from None

    return schedule


def stop_schedule(db, schedule):
    if not schedule.active:
        raise HTTPException(
            409,
            "Schedule already stopped",
        )

    schedule.active = False
    schedule.stopped_at = utc_now()

    db.execute(
        update(MedicationEvent)
        .where(
            MedicationEvent.schedule_id == schedule.id,
            MedicationEvent.status.in_(OPEN_STATES),
        )
        .values(status="cancelled")
    )

    db.commit()

    return {
        "schedule_id": schedule.id,
        "active": False,
    }


def process_due(db, now=None):
    now = now or utc_now()

    schedule_ids = db.scalars(
        select(MedicationEvent.schedule_id)
        .join(
            MedicationSchedule,
            MedicationSchedule.id
            == MedicationEvent.schedule_id,
        )
        .where(
            MedicationSchedule.active.is_(True),
            MedicationEvent.status.in_(
                ("pending", "due")
            ),
            MedicationEvent.scheduled_at <= now,
        )
        .distinct()
        .order_by(MedicationEvent.schedule_id)
    ).all()

    changed = 0

    for schedule_id in schedule_ids:
        schedule = db.scalar(
            select(MedicationSchedule)
            .where(
                MedicationSchedule.id == schedule_id,
                MedicationSchedule.active.is_(True),
            )
            .with_for_update(skip_locked=True)
        )

        if not schedule:
            continue

        if not profile_valid(db, schedule):
            schedule.active = False
            schedule.stopped_at = now

            db.execute(
                update(MedicationEvent)
                .where(
                    MedicationEvent.schedule_id == schedule.id,
                    MedicationEvent.status.in_(OPEN_STATES),
                )
                .values(status="cancelled")
            )

            continue

        events = db.scalars(
            select(MedicationEvent)
            .where(
                MedicationEvent.schedule_id == schedule.id,
                MedicationEvent.status.in_(
                    ("pending", "due")
                ),
                MedicationEvent.scheduled_at <= now,
            )
            .with_for_update()
        ).all()

        for event in events:
            delay = now - event.scheduled_at

            if delay >= timedelta(minutes=30):
                event.status = "overdue"
                changed += 1

            elif event.status == "pending":
                event.status = "due"
                event.notified_at = now
                changed += 1

    db.commit()

    return changed


def record_event(db, patient_id, actor_id, event_id, status):
    schedule_id = db.scalar(
        select(MedicationEvent.schedule_id)
        .join(
            MedicationSchedule,
            MedicationSchedule.id
            == MedicationEvent.schedule_id,
        )
        .where(
            MedicationEvent.id == event_id,
            MedicationSchedule.patient_id == patient_id,
        )
    )

    if schedule_id is None:
        raise HTTPException(404, "Event not found")

    schedule = get_schedule(
        db,
        patient_id,
        schedule_id,
        lock=True,
    )

    if not schedule.active or not profile_valid(db, schedule):
        raise HTTPException(
            409,
            "Schedule requires review or is inactive",
        )

    event = db.scalar(
        select(MedicationEvent)
        .where(
            MedicationEvent.id == event_id,
            MedicationEvent.schedule_id == schedule.id,
        )
        .with_for_update()
    )

    if event.status == status:
        return {
            "event_id": event.id,
            "status": event.status,
            "remaining_stock": schedule.remaining_stock,
            "duplicate": True,
        }

    if event.status not in ("due", "overdue"):
        raise HTTPException(
            409,
            "Event is unavailable or already recorded",
        )

    if event.scheduled_at > utc_now():
        raise HTTPException(
            409,
            "Future event cannot be recorded",
        )

    if status == "taken":
        if schedule.remaining_stock < schedule.units_per_dose:
            raise HTTPException(
                409,
                "Stock reconciliation required",
            )

        schedule.remaining_stock -= schedule.units_per_dose

        event.stock_deducted = schedule.units_per_dose

    event.status = status
    event.recorded_at = utc_now()
    event.recorded_by = actor_id

    db.commit()

    return {
        "event_id": event.id,
        "status": event.status,
        "remaining_stock": schedule.remaining_stock,
        "duplicate": False,
    }


def add_refill(db, schedule, actor_id, body):
    if not schedule.active or not profile_valid(db, schedule):
        raise HTTPException(
            409,
            "Inactive or outdated schedule",
        )

    request_id = str(body.request_id)

    existing = db.scalar(
        select(MedicationRefill).where(
            MedicationRefill.schedule_id == schedule.id,
            MedicationRefill.request_id == request_id,
        )
    )

    if existing:
        if existing.quantity != body.quantity:
            raise HTTPException(
                409,
                "Request ID already used with another quantity",
            )

        return {
            "remaining_stock": schedule.remaining_stock,
            "duplicate": True,
        }

    if schedule.remaining_stock + body.quantity > 1000000:
        raise HTTPException(422, "Stock limit exceeded")

    schedule.remaining_stock += body.quantity

    db.add(
        MedicationRefill(
            schedule_id=schedule.id,
            actor_id=actor_id,
            quantity=body.quantity,
            request_id=request_id,
        )
    )

    db.commit()

    return {
        "remaining_stock": schedule.remaining_stock,
        "duplicate": False,
    }


def schedule_summary(db, schedule):
    events = db.scalars(
        select(MedicationEvent)
        .where(
            MedicationEvent.schedule_id == schedule.id
        )
        .order_by(MedicationEvent.scheduled_at)
    ).all()

    now = utc_now()

    counts = {
        key: 0
        for key in (
            "pending",
            "due",
            "overdue",
            "taken",
            "skipped",
            "missed",
            "cancelled",
        )
    }

    for event in events:
        counts[event.status] += 1

    recorded = (
        counts["taken"]
        + counts["skipped"]
        + counts["missed"]
    )

    adherence = (
        round(100 * counts["taken"] / recorded, 2)
        if recorded
        else None
    )

    pending_confirmation = (
        counts["due"] + counts["overdue"]
    )

    future = [
        event.scheduled_at
        for event in events
        if event.status == "pending"
        and event.scheduled_at > now
    ]

    covered = (
        schedule.remaining_stock
        // schedule.units_per_dose
    )

    shortage_at = (
        future[covered]
        if covered < len(future)
        else None
    )

    valid = (
        schedule.active and profile_valid(db, schedule)
    )

    return {
        "schedule_id": schedule.id,
        "profile_id": schedule.profile_id,
        "active": schedule.active,
        "requires_review": (
            schedule.active and not valid
        ),
        "timezone": schedule.timezone,
        "reminder_times": schedule.reminder_times,
        "start_date": schedule.start_date,
        "end_date": schedule.end_date,
        "units_per_dose": schedule.units_per_dose,
        "remaining_stock": schedule.remaining_stock,
        "remaining_doses": covered,
        "low_stock": (
            valid
            and schedule.remaining_stock
            <= schedule.refill_threshold
        ),
        "estimated_first_uncovered_reminder": (
            shortage_at if valid else None
        ),
        "unconfirmed_events": pending_confirmation,
        "recorded_adherence_percent": adherence,
        "event_counts": counts,
        "events": [
            {
                "id": event.id,
                "scheduled_at": event.scheduled_at,
                "status": event.status,
                "recorded_at": event.recorded_at,
                "stock_deducted": event.stock_deducted,
            }
            for event in events
        ],
        "refills": [
            {
                "id": refill.id,
                "quantity": refill.quantity,
                "created_at": refill.created_at,
            }
            for refill in db.scalars(
                select(MedicationRefill)
                .where(
                    MedicationRefill.schedule_id
                    == schedule.id
                )
                .order_by(MedicationRefill.id.desc())
            ).all()
        ],
    }