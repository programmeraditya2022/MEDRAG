from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.models import (
    Prescription,
    PrescriptionExtractionRun as Run,
    PrescriptionItem as Item,
    PackagingScan,
    MedicineVerification as Verification,
)

from app.models.profile import (
    MedicationProfile as Profile,
    ProfileRevision,
)

from app.services.extraction_service import stable_hash


def evidence_for(db, owner, request):
    found = db.execute(
        select(Item, Run, Prescription)
        .select_from(Item)
        .join(
            Run,
            Item.extraction_run_id == Run.id,
        )
        .join(
            Prescription,
            Run.prescription_id == Prescription.id,
        )
        .where(
            Item.id == request.item_id,
            Prescription.patient_id == owner,
        )
    ).one_or_none()

    if not found:
        raise HTTPException(404, "Source item not found")

    item, run, rx = found

    evidence = dict(
        prescription_id=rx.id,
        run_id=run.id,
        item_id=item.id,
        prescription_sha256=rx.image_sha256,
        source_hash=run.source_hash,
        extractor=run.extractor_version,
        catalogue_hash=run.catalogue_hash,
        fields=item.fields,
        source_rows=item.source_rows,
        issues=item.issues,
        verification=None,
    )

    if request.verification_id is not None:
        pair = db.execute(
            select(Verification, PackagingScan)
            .join(
                PackagingScan,
                PackagingScan.id
                == Verification.packaging_scan_id,
            )
            .where(
                Verification.id == request.verification_id,
                Verification.patient_id == owner,
                Verification.prescription_item_id == item.id,
                PackagingScan.patient_id == owner,
            )
        ).one_or_none()

        if not pair:
            raise HTTPException(
                404, "Verification not found for this item"
            )

        v, scan = pair

        evidence["verification"] = dict(
            id=v.id,
            result=v.result,
            issues=v.issues,
            comparison=v.comparison,
            version=v.verification_version,
            evidence_hash=v.evidence_hash,
            scan_id=scan.id,
            scan_sha256=scan.image_sha256,
            recognizer=scan.recognizer_version,
            scan_catalogue_hash=scan.catalogue_hash,
            packaging_flags=scan.uncertainty_flags,
        )

    evidence["snapshot_hash"] = stable_hash(evidence)

    return evidence


def blocked(db, profile):
    verification = profile.evidence.get("verification")

    if verification and (
        verification["result"] != "match"
        or verification["scan_catalogue_hash"]
        != profile.evidence["catalogue_hash"]
    ):
        return True

    results = db.execute(
        select(
            Verification.id,
            Verification.result,
        ).where(
            Verification.prescription_item_id
            == profile.item_id,
            Verification.patient_id
            == profile.patient_id,
        )
    ).all()

    if results and not verification:
        return True

    if any(row.result != "match" for row in results):
        return True

    if verification and not any(
        row.id == verification["id"] for row in results
    ):
        return True

    return False


def save(db, profile, actor, action, reason):
    try:
        db.add(profile)
        db.flush()

        snapshot = dict(
            state=profile.state,
            shared=profile.shared,
            details=profile.details,
            item_id=profile.item_id,
            verification_id=profile.verification_id,
            evidence_hash=profile.evidence["snapshot_hash"],
            scheduling_allowed=False,
        )

        revision = ProfileRevision(
            profile_id=profile.id,
            version=profile.version,
            actor_id=actor,
            action=action,
            reason=reason,
            snapshot=snapshot,
        )

        db.add(revision)
        db.commit()

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            409,
            "Duplicate profile or conflicting revision",
        ) from None

    return profile


def create(db, owner, actor, request):
    evidence = evidence_for(db, owner, request)

    profile = Profile(
        patient_id=owner,
        item_id=request.item_id,
        verification_id=request.verification_id,
        version=1,
        state="draft",
        shared=False,
        details={},
        evidence=evidence,
    )

    return save(
        db,
        profile,
        actor,
        "create",
        "Draft from extraction evidence",
    )


def transition(db, profile, actor, request):
    if profile.version != request.version:
        raise HTTPException(
            409,
            "Stale version. Retrieve the current profile first",
        )

    action = request.action

    allowed = {
        "draft": {
            "correct",
            "confirm",
            "reject",
        },
        "confirmed": {
            "correct",
            "discontinue",
            "share",
            "unshare",
        },
        "rejected": set(),
        "discontinued": set(),
    }

    if action not in allowed[profile.state]:
        raise HTTPException(
            409, "Action unavailable for this state"
        )

    if action == "correct":
        profile.details = request.details.model_dump()
        profile.state = "draft"
        profile.shared = False

    elif action in ("confirm", "share"):
        if not profile.details or blocked(db, profile):
            raise HTTPException(
                409,
                "Missing review details or unresolved verification",
            )

        if action == "confirm":
            profile.state = "confirmed"

        elif profile.shared:
            raise HTTPException(409, "Already shared")

        else:
            profile.shared = True

    elif action == "unshare":
        if not profile.shared:
            raise HTTPException(409, "Already private")

        profile.shared = False

    else:
        profile.shared = False

        profile.state = (
            "rejected"
            if action == "reject"
            else "discontinued"
        )

    profile.version += 1

    return save(
        db,
        profile,
        actor,
        action,
        request.reason,
    )