from datetime import datetime, timedelta, timezone
from io import BytesIO
from uuid import uuid4

import pytest

from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import select, text
from sqlalchemy.orm import Session
from sqlalchemy.exc import DBAPIError

from app.core.config import settings
from app.core.database import engine, get_db
from app.main import app
from app.api import prescriptions, packaging

from app.models import (
    MedicineVerification,
    PrescriptionExtractionRun,
    PrescriptionItem,
    PackagingScan,
)

from app.models.profile import OriginalImage
from app.services import originals
from app.services.extraction_service import extract_medications


BASE = "/api/v1"
P = BASE + "/profiles/"
O = BASE + "/originals/"
C = BASE + "/caregivers/"

DETAILS = dict(
    medicine_name="Synthetic Alpha",
    strength="5 mg",
    dosage="1 tablet",
    dosage_form="tablet",
    route="oral",
    timing="at bedtime",
    duration="3 days",
)


@pytest.mark.parametrize(
    "timing",
    ["at bedtime", "every morning"],
)
def test_timing(timing):
    result = extract_medications(
        f"Medicine: Synthetic Alpha 5 mg tablet\n"
        f"1 tablet {timing} for 3 days",
        {},
        [],
    )

    fields = result["items"][0]["fields"]

    assert fields["timing"][0]["value"] == timing
    assert fields["frequency"] == []


@pytest.fixture
def lab(monkeypatch):
    if settings.DB_NAME not in {"medrag_phase9_test", "medrag_phase10_test", "medrag_phase11_test"}:
        pytest.skip("Requires medrag_phase9_test")

    assert settings.APP_ENV == "development"
    assert not settings.DEBUG

    def fake_ocr(image):
        return dict(
            full_text=(
                "Medicine: Synthetic Alpha 5 mg tablet\n"
                "1 tablet at bedtime for 3 days"
            ),
            engine="fixture",
            region_count=0,
            regions=[],
            mean_recognition_score=0.0,
        )

    monkeypatch.setattr(
        prescriptions, "extract_text", fake_ocr
    )

    monkeypatch.setattr(
        packaging, "extract_text", fake_ocr
    )

    with engine.connect() as conn:
        transaction = conn.begin()

        def sessions():
            with Session(
                bind=conn,
                join_transaction_mode="create_savepoint",
                expire_on_commit=False,
            ) as db:
                yield db

        app.dependency_overrides[get_db] = sessions

        try:
            with TestClient(app) as client:
                yield client, conn
        finally:
            app.dependency_overrides.pop(get_db, None)
            transaction.rollback()


def account(client):
    email = uuid4().hex + "@example.com"
    password = uuid4().hex

    registered = client.post(
        BASE + "/auth/register",
        json=dict(
            full_name="Test User",
            email=email,
            password=password,
        ),
    )

    assert registered.status_code == 201, registered.text

    auth = client.post(
        BASE + "/auth/login",
        data=dict(
            username=email,
            password=password,
        ),
    )

    assert auth.status_code == 200, auth.text

    headers = {
        "Authorization": (
            "Bearer " + auth.json()["access_token"]
        )
    }

    patient = client.post(
        BASE + "/patients/",
        headers=headers,
        json={"full_name": "Synthetic User"},
    )

    assert patient.status_code == 201, patient.text

    return headers, patient.json()["id"]


def picture():
    buffer = BytesIO()

    Image.new(
        "RGB", (480, 240), "white"
    ).save(buffer, format="PNG")

    return buffer.getvalue()


def upload(client, headers, kind="rx"):
    path = (
        "/prescriptions/upload"
        if kind == "rx"
        else "/packaging/upload"
    )

    return client.post(
        BASE + path,
        headers=headers,
        files={
            "file": (
                "test.png",
                picture(),
                "image/png",
            )
        },
    )


def item(client, headers):
    rx = upload(client, headers)

    assert rx.status_code == 201, rx.text

    result = client.post(
        BASE
        + "/prescriptions/"
        + str(rx.json()["id"])
        + "/extract",
        headers=headers,
    )

    assert result.status_code in (200, 201), result.text

    return result.json()["items"][0]["id"]


def action(client, headers, url, version, verb, **kwargs):
    return client.post(
        url + "/actions",
        headers=headers,
        json=dict(
            action=verb,
            version=version,
            reason="Synthetic review",
            **kwargs,
        ),
    )


@pytest.mark.parametrize("kind", ["rx", "pack"])
def test_original_isolation_integrity_expiry_and_delete(
    lab, kind
):
    client, conn = lab

    owner, pid = account(client)
    other, _ = account(client)

    result = upload(client, owner, kind)

    assert result.status_code == 201, result.text

    source = result.json()["id"]
    url = O + kind + "/" + str(source)

    assert client.get(url).status_code == 401

    assert client.get(
        url, headers=other
    ).status_code == 404

    response = client.get(url, headers=owner)

    assert response.content == picture()
    assert response.headers["cache-control"] == "no-store"

    table = OriginalImage.__table__

    row = conn.execute(
        select(table).where(table.c.patient_id == pid)
    ).one()

    assert row.ciphertext != picture()

    update = table.update().where(table.c.id == row.id)

    conn.execute(
        update.values(ciphertext=row.ciphertext + b"x")
    )

    assert client.get(
        url, headers=owner
    ).status_code == 409

    conn.execute(
        update.values(
            ciphertext=row.ciphertext,
            created_at=(
                datetime.now(timezone.utc)
                - timedelta(days=31)
            ),
        )
    )

    assert client.get(
        url, headers=owner
    ).status_code == 410

    assert client.delete(
        url, headers=owner
    ).status_code == 422

    assert client.delete(
        url + "?confirm=delete-original",
        headers=other,
    ).status_code == 404

    assert client.delete(
        url + "?confirm=delete-original",
        headers=owner,
    ).status_code == 204

    assert client.get(
        url, headers=owner
    ).status_code == 404


def test_failed_protection_rolls_back(lab, monkeypatch):
    client, conn = lab

    owner, pid = account(client)

    def fail(_):
        raise RuntimeError("Protection unavailable")

    monkeypatch.setattr(originals, "protect", fail)

    assert upload(client, owner).status_code == 503

    count = conn.scalar(
        text(
            "SELECT count(*) FROM prescriptions "
            "WHERE patient_id=:p"
        ),
        {"p": pid},
    )

    assert count == 0


def test_review_share_revoke_and_history(lab):
    client, conn = lab

    owner, pid = account(client)
    other, _ = account(client)

    item_id = item(client, owner)

    assert client.get(P).status_code == 401

    assert client.post(
        P,
        headers=other,
        json={"item_id": item_id},
    ).status_code == 404

    created = client.post(
        P,
        headers=owner,
        json={"item_id": item_id},
    )

    assert created.status_code == 201, created.text

    draft = created.json()

    assert not draft["scheduling_allowed"]
    assert draft["details"] == {}

    assert (
        draft["evidence"]["fields"]["timing"][0]["value"]
        == "at bedtime"
    )

    assert client.post(
        P,
        headers=owner,
        json={"item_id": item_id},
    ).status_code == 409

    url = P + str(draft["id"])

    assert client.get(
        url, headers=other
    ).status_code == 404

    assert action(
        client, owner, url, 1, "confirm", reviewed=True
    ).status_code == 409

    assert action(
        client, owner, url, 1, "correct", details=DETAILS
    ).status_code == 200

    assert action(
        client, owner, url, 1, "reject"
    ).status_code == 409

    assert action(
        client, owner, url, 2, "confirm"
    ).status_code == 422

    confirmed = action(
        client, owner, url, 2, "confirm", reviewed=True
    )

    assert confirmed.json()["state"] == "confirmed"

    shared = BASE + "/shared-profiles/" + str(pid)

    access = client.post(
        C + "request",
        headers=other,
        json=dict(
            patient_id=pid,
            relationship="Sibling",
        ),
    )

    link = C + str(access.json()["id"])

    assert client.get(
        shared, headers=other
    ).status_code == 404

    assert client.patch(
        link + "/approve", headers=owner
    ).status_code == 200

    assert client.get(
        shared, headers=other
    ).json() == []

    assert action(
        client, owner, url, 3, "share"
    ).status_code == 200

    view = client.get(
        shared, headers=other
    ).json()[0]

    assert "evidence" not in view
    assert not view["scheduling_allowed"]

    assert action(
        client, other, url, 4, "discontinue"
    ).status_code == 404

    assert client.get(
        url + "/history", headers=other
    ).status_code == 404

    original_url = (
        O + "rx/" + str(draft["evidence"]["prescription_id"])
    )

    assert client.get(
        original_url, headers=other
    ).status_code == 404

    assert action(
        client, owner, url, 4, "unshare"
    ).status_code == 200

    assert client.get(
        shared, headers=other
    ).json() == []

    assert action(
        client, owner, url, 5, "share"
    ).status_code == 200

    assert client.patch(
        link + "/revoke", headers=owner
    ).status_code == 200

    assert client.get(
        shared, headers=other
    ).status_code == 404

    changed = action(
        client,
        owner,
        url,
        6,
        "correct",
        details=dict(DETAILS, timing="every morning"),
    ).json()

    assert changed["state"] == "draft"
    assert not changed["shared"]
    assert changed["evidence"] == draft["evidence"]

    assert action(
        client, owner, url, 7, "confirm", reviewed=True
    ).status_code == 200

    stopped = action(
        client, owner, url, 8, "discontinue"
    )

    assert stopped.json()["state"] == "discontinued"

    assert action(
        client, owner, url, 9, "confirm", reviewed=True
    ).status_code == 409

    history = client.get(
        url + "/history", headers=owner
    ).json()

    assert [
        revision["version"] for revision in history
    ] == list(range(9, 0, -1))

    with pytest.raises(DBAPIError, match="append-only"):
        with conn.begin_nested():
            conn.execute(
                text(
                    "DELETE FROM medication_profile_revisions "
                    "WHERE profile_id=:p"
                ),
                {"p": draft["id"]},
            )


@pytest.mark.parametrize(
    "outcome",
    ["match", "mismatch", "inconclusive"],
)
def test_verification_binding_and_conflicts(lab, outcome):
    client, conn = lab

    owner, pid = account(client)

    item_id = item(client, owner)
    other_item = item(client, owner)

    scan = upload(
        client, owner, "pack"
    ).json()["id"]

    run_id = conn.scalar(
        select(PrescriptionItem.extraction_run_id).where(
            PrescriptionItem.id == item_id
        )
    )

    digest = conn.scalar(
        select(PrescriptionExtractionRun.catalogue_hash)
        .where(PrescriptionExtractionRun.id == run_id)
    )

    conn.execute(
        PackagingScan.__table__.update()
        .where(PackagingScan.id == scan)
        .values(catalogue_hash=digest)
    )

    verification = conn.scalar(
        MedicineVerification.__table__.insert()
        .values(
            patient_id=pid,
            prescription_item_id=item_id,
            packaging_scan_id=scan,
            result=outcome,
            comparison={"development_mode": True},
            issues=[],
            verification_version="fixture",
            evidence_hash="a" * 64,
            status="needs_review",
        )
        .returning(MedicineVerification.id)
    )

    assert client.post(
        P,
        headers=owner,
        json=dict(
            item_id=other_item,
            verification_id=verification,
        ),
    ).status_code == 404

    draft = client.post(
        P,
        headers=owner,
        json=dict(
            item_id=item_id,
            verification_id=verification,
        ),
    ).json()

    url = P + str(draft["id"])

    assert (
        draft["evidence"]["verification"]["scan_id"]
        == scan
    )

    assert action(
        client, owner, url, 1, "correct", details=DETAILS
    ).status_code == 200

    decision = action(
        client, owner, url, 2, "confirm", reviewed=True
    )

    assert decision.status_code == (
        200 if outcome == "match" else 409
    )

    if outcome != "match":
        assert action(
            client, owner, url, 2, "reject"
        ).json()["state"] == "rejected"

        assert action(
            client,
            owner,
            url,
            3,
            "correct",
            details=DETAILS,
        ).status_code == 409