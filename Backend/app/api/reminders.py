from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    Response,
)

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user

from app.api.profiles import (
    owner,
    development_only,
)

from app.core.database import get_db

from app.models import User, CaregiverAccess

from app.models.profile import MedicationProfile

from app.models.reminder import (
    MedicationSchedule,
    MedicationEvent,
)

from app.schemas.reminder import (
    ScheduleCreate,
    EventRecord,
    RefillCreate,
)

from app.services.reminder_service import (
    create_schedule,
    get_schedule,
    stop_schedule,
    record_event,
    add_refill,
    schedule_summary,
    profile_valid,
)


router = APIRouter(
    prefix="/api/v1/reminders",
    tags=["Medication Reminders"],
    dependencies=[Depends(development_only)],
)


@router.post("/schedules", status_code=201)
def create(
    body: ScheduleCreate,
    patient=Depends(owner),
    db: Session = Depends(get_db),
):
    schedule = create_schedule(
        db,
        patient.id,
        body,
    )

    return schedule_summary(db, schedule)


@router.get("/schedules")
def schedules(
    patient=Depends(owner),
    db: Session = Depends(get_db),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    rows = db.scalars(
        select(MedicationSchedule)
        .where(
            MedicationSchedule.patient_id == patient.id
        )
        .order_by(MedicationSchedule.id.desc())
        .limit(limit)
        .offset(offset)
    ).all()

    return [
        {
            "schedule_id": row.id,
            "profile_id": row.profile_id,
            "active": row.active,
            "remaining_stock": row.remaining_stock,
            "requires_review": (
                row.active and not profile_valid(db, row)
            ),
            "start_date": row.start_date,
            "end_date": row.end_date,
        }
        for row in rows
    ]


@router.get("/schedules/{schedule_id}")
def detail(
    schedule_id: int,
    patient=Depends(owner),
    db: Session = Depends(get_db),
):
    schedule = get_schedule(
        db,
        patient.id,
        schedule_id,
    )

    return schedule_summary(db, schedule)


@router.post("/schedules/{schedule_id}/stop")
def stop(
    schedule_id: int,
    patient=Depends(owner),
    db: Session = Depends(get_db),
):
    schedule = get_schedule(
        db,
        patient.id,
        schedule_id,
        lock=True,
    )

    return stop_schedule(db, schedule)


@router.post("/events/{event_id}/record")
def record(
    event_id: int,
    body: EventRecord,
    patient=Depends(owner),
    db: Session = Depends(get_db),
):
    return record_event(
        db,
        patient.id,
        patient.user_id,
        event_id,
        body.status,
    )


@router.post("/schedules/{schedule_id}/refill")
def refill(
    schedule_id: int,
    body: RefillCreate,
    patient=Depends(owner),
    db: Session = Depends(get_db),
):
    schedule = get_schedule(
        db,
        patient.id,
        schedule_id,
        lock=True,
    )

    return add_refill(
        db,
        schedule,
        patient.user_id,
        body,
    )


def notifications(db, patient_id, caregiver=False):
    query = select(MedicationSchedule).where(
        MedicationSchedule.patient_id == patient_id,
        MedicationSchedule.active.is_(True),
    )

    if caregiver:
        query = query.where(
            MedicationSchedule.notify_caregiver.is_(True)
        )

    rows = db.scalars(query).all()

    alerts = []

    for schedule in rows:
        if not profile_valid(db, schedule):
            continue

        profile = db.get(
            MedicationProfile,
            schedule.profile_id,
        )

        if caregiver and not profile.shared:
            continue

        events = db.scalars(
            select(MedicationEvent)
            .where(
                MedicationEvent.schedule_id == schedule.id,
                MedicationEvent.status.in_(
                    ("due", "overdue")
                ),
            )
            .order_by(MedicationEvent.scheduled_at)
        ).all()

        for event in events:
            alerts.append({
                "type": event.status,
                "schedule_id": schedule.id,
                "event_id": event.id,
                "scheduled_at": event.scheduled_at,
                "medicine_name": profile.details.get(
                    "medicine_name"
                ),
            })

        if schedule.remaining_stock <= schedule.refill_threshold:
            alerts.append({
                "type": "low_stock",
                "schedule_id": schedule.id,
                "remaining_stock": schedule.remaining_stock,
                "medicine_name": profile.details.get(
                    "medicine_name"
                ),
            })

    return alerts


@router.get("/notifications")
def inbox(
    patient=Depends(owner),
    db: Session = Depends(get_db),
):
    return notifications(db, patient.id)


@router.get("/caregiver/{patient_id}/notifications")
def caregiver_inbox(
    patient_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    access = db.scalar(
        select(CaregiverAccess.id).where(
            CaregiverAccess.patient_id == patient_id,
            CaregiverAccess.caregiver_id == user.id,
            CaregiverAccess.status == "approved",
        )
    )

    if access is None:
        raise HTTPException(
            404,
            "Notifications unavailable",
        )

    return notifications(
        db,
        patient_id,
        caregiver=True,
    )