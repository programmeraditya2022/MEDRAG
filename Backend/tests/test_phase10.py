from datetime import datetime, timedelta, timezone
from uuid import uuid4
from zoneinfo import ZoneInfo

import pytest

from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.schemas.reminder import ScheduleCreate
from app.models.reminder import MedicationEvent

from app.services.reminder_service import (
    generate_times,
    process_due,
)

from app.core.config import settings

if __package__:
    from .test_phase9 import (
        lab, account, item, action, DETAILS, P, C,
    )
else:
    from test_phase9 import (
        lab, account, item, action, DETAILS, P, C,
    )


R = "/api/v1/reminders"
S = R + "/schedules"

IST = ZoneInfo("Asia/Kolkata")


def payload(profile_id=1, version=3):
    tomorrow = (
        datetime.now(IST).date() + timedelta(days=1)
    )

    return {
        "profile_id": profile_id,
        "profile_version": version,
        "timezone": "Asia/Kolkata",
        "reminder_times": ["08:00", "20:00"],
        "start_date": tomorrow.isoformat(),
        "end_date": (
            tomorrow + timedelta(days=2)
        ).isoformat(),
        "units_per_dose": 1,
        "initial_stock": 5,
        "refill_threshold": 4,
        "reviewed": True,
        "notify_caregiver": False,
    }


@pytest.mark.parametrize(
    "field,value",
    [
        ("reviewed", False),
        ("reminder_times", []),
        ("reminder_times", ["08:00", "08:00"]),
        ("reminder_times", ["25:00"]),
        ("reminder_times", ["08:70"]),
        ("units_per_dose", 0),
        ("initial_stock", -1),
        ("refill_threshold", -1),
        ("timezone", "Invalid/Timezone"),
        ("profile_version", 0),
    ],
)
def test_validation(field, value):
    data = payload()
    data[field] = value

    with pytest.raises(ValidationError):
        ScheduleCreate.model_validate(data)


def test_time_generation():
    body = ScheduleCreate.model_validate(payload())

    result = generate_times(
        body,
        datetime.now(timezone.utc),
    )

    assert len(result) == 6
    assert len(set(result)) == 6
    assert result == sorted(result)

    assert result[0].astimezone(IST).hour == 8
    assert result[1].astimezone(IST).hour == 20


def test_date_range():
    data = payload()
    data["end_date"] = "2020-01-01"

    with pytest.raises(ValidationError):
        ScheduleCreate.model_validate(data)


@pytest.fixture
def setup_schedule(lab):
    if settings.DB_NAME not in {"medrag_phase10_test", "medrag_phase11_test"}:
        pytest.skip("Requires Phase 10 test database")

    client, conn = lab

    owner, patient_id = account(client)
    other, _ = account(client)

    item_id = item(client, owner)

    draft = client.post(
        P,
        headers=owner,
        json={"item_id": item_id},
    ).json()

    profile_url = P + str(draft["id"])

    assert client.post(
        S,
        headers=owner,
        json=payload(draft["id"], 1),
    ).status_code == 409

    assert action(
        client,
        owner,
        profile_url,
        1,
        "correct",
        details=DETAILS,
    ).status_code == 200

    assert action(
        client,
        owner,
        profile_url,
        2,
        "confirm",
        reviewed=True,
    ).status_code == 200

    data = payload(draft["id"], 3)

    response = client.post(
        S,
        headers=owner,
        json=data,
    )

    assert response.status_code == 201, response.text

    return (
        client,
        conn,
        owner,
        other,
        patient_id,
        profile_url,
        data,
        response.json(),
    )


def make_due(conn, event_id, minutes=2):
    conn.execute(
        MedicationEvent.__table__.update()
        .where(MedicationEvent.id == event_id)
        .values(
            scheduled_at=(
                datetime.now(timezone.utc)
                - timedelta(minutes=minutes)
            )
        )
    )

    with Session(
        bind=conn,
        join_transaction_mode="create_savepoint",
    ) as db:
        return process_due(db)


def test_schedule_security(setup_schedule):
    c, conn, a, b, pid, url, data, schedule = setup_schedule

    sid = schedule["schedule_id"]

    assert c.get(S).status_code == 401

    assert c.get(
        S + f"/{sid}",
        headers=b,
    ).status_code == 404

    assert c.post(
        S,
        headers=b,
        json=data,
    ).status_code == 404

    assert c.post(
        S,
        headers=a,
        json=data,
    ).status_code == 409

    assert c.get(
        S + "?limit=101",
        headers=a,
    ).status_code == 422

    assert len(schedule["events"]) == 6


def test_inventory_and_duplicate_protection(setup_schedule):
    c, conn, a, b, pid, url, data, schedule = setup_schedule

    event = schedule["events"][0]["id"]

    endpoint = R + f"/events/{event}/record"

    assert c.post(
        endpoint,
        headers=a,
        json={"status": "taken"},
    ).status_code == 409

    assert make_due(conn, event) == 1

    with Session(
        bind=conn,
        join_transaction_mode="create_savepoint",
    ) as db:
        assert process_due(db) == 0

    taken = c.post(
        endpoint,
        headers=a,
        json={"status": "taken"},
    )

    assert taken.status_code == 200
    assert taken.json()["remaining_stock"] == 4

    repeated = c.post(
        endpoint,
        headers=a,
        json={"status": "taken"},
    )

    assert repeated.json()["duplicate"] is True
    assert repeated.json()["remaining_stock"] == 4

    assert c.post(
        endpoint,
        headers=a,
        json={"status": "skipped"},
    ).status_code == 409

    alerts = c.get(
        R + "/notifications",
        headers=a,
    ).json()

    assert any(
        row["type"] == "low_stock"
        for row in alerts
    )


@pytest.mark.parametrize("status", ["skipped", "missed"])
def test_no_stock_deduction(setup_schedule, status):
    c, conn, a, b, pid, url, data, schedule = setup_schedule

    event = schedule["events"][0]["id"]

    make_due(conn, event)

    result = c.post(
        R + f"/events/{event}/record",
        headers=a,
        json={"status": status},
    )

    assert result.status_code == 200
    assert result.json()["remaining_stock"] == 5


def test_overdue_is_not_missed(setup_schedule):
    c, conn, a, b, pid, url, data, schedule = setup_schedule

    event = schedule["events"][0]["id"]

    make_due(conn, event, minutes=45)

    result = c.get(
        S + "/" + str(schedule["schedule_id"]),
        headers=a,
    ).json()

    assert result["event_counts"]["overdue"] == 1
    assert result["event_counts"]["missed"] == 0
    assert result["recorded_adherence_percent"] is None


def test_refill_idempotency(setup_schedule):
    c, conn, a, b, pid, url, data, schedule = setup_schedule

    endpoint = (
        S + "/" + str(schedule["schedule_id"])
        + "/refill"
    )

    body = {
        "quantity": 10,
        "request_id": str(uuid4()),
    }

    assert c.post(
        endpoint,
        headers=b,
        json=body,
    ).status_code == 404

    first = c.post(
        endpoint,
        headers=a,
        json=body,
    )

    assert first.json()["remaining_stock"] == 15

    second = c.post(
        endpoint,
        headers=a,
        json=body,
    )

    assert second.json()["duplicate"] is True
    assert second.json()["remaining_stock"] == 15

    body["quantity"] = 20

    assert c.post(
        endpoint,
        headers=a,
        json=body,
    ).status_code == 409


def test_discontinuation_blocks_reminders(setup_schedule):
    c, conn, a, b, pid, url, data, schedule = setup_schedule

    assert action(
        c, a, url, 3, "discontinue"
    ).status_code == 200

    event = schedule["events"][0]["id"]

    make_due(conn, event)

    result = c.get(
        S + "/" + str(schedule["schedule_id"]),
        headers=a,
    ).json()

    assert result["active"] is False

    assert result["event_counts"]["cancelled"] == 6

    assert c.get(
        R + "/notifications",
        headers=a,
    ).json() == []


def test_caregiver_consent_and_revocation(setup_schedule):
    c, conn, a, b, pid, url, data, schedule = setup_schedule

    endpoint = R + f"/caregiver/{pid}/notifications"

    assert c.get(
        endpoint, headers=b
    ).status_code == 404

    request = c.post(
        C + "request",
        headers=b,
        json={
            "patient_id": pid,
            "relationship": "Sibling",
        },
    )

    link = C + str(request.json()["id"])

    assert c.patch(
        link + "/approve",
        headers=a,
    ).status_code == 200

    assert c.get(
        endpoint, headers=b
    ).json() == []

    sid = schedule["schedule_id"]

    assert c.post(
        S + f"/{sid}/stop",
        headers=a,
    ).status_code == 200

    assert action(
        c, a, url, 3, "share"
    ).status_code == 200

    data["notify_caregiver"] = True
    data["profile_version"] = 4
    data["refill_threshold"] = 5

    created = c.post(
        S,
        headers=a,
        json=data,
    )

    assert created.status_code == 201

    alerts = c.get(
        endpoint, headers=b
    ).json()

    assert any(
        row["type"] == "low_stock"
        for row in alerts
    )

    assert c.patch(
        link + "/revoke",
        headers=a,
    ).status_code == 200

    assert c.get(
        endpoint, headers=b
    ).status_code == 404


def test_stop_schedule(setup_schedule):
    c, conn, a, b, pid, url, data, schedule = setup_schedule

    sid = schedule["schedule_id"]

    assert c.post(
        S + f"/{sid}/stop",
        headers=b,
    ).status_code == 404

    assert c.post(
        S + f"/{sid}/stop",
        headers=a,
    ).status_code == 200

    result = c.get(
        S + f"/{sid}",
        headers=a,
    ).json()

    assert result["active"] is False
    assert result["event_counts"]["cancelled"] == 6


def test_adherence_calculation(setup_schedule):
    c, conn, a, b, pid, url, data, schedule = setup_schedule

    for index, status in enumerate(
        ["taken", "skipped", "missed"]
    ):
        event = schedule["events"][index]["id"]

        make_due(conn, event, minutes=index + 1)

        result = c.post(
            R + f"/events/{event}/record",
            headers=a,
            json={"status": status},
        )

        assert result.status_code == 200

    result = c.get(
        S + "/" + str(schedule["schedule_id"]),
        headers=a,
    ).json()

    assert result["recorded_adherence_percent"] == 33.33
    assert result["remaining_stock"] == 4