from pathlib import Path
from datetime import datetime
import json

from app.core.database import SessionLocal

from app.services.extraction_service import (
    extract_medications,
    load_catalogue,
    stable_hash,
    EXTRACTOR_VERSION,
)


def main():
    sources = list(
        Path("data").rglob(
            "prescription_ocr_20261226_214547.json"
        )
    )

    if len(sources) != 1:
        raise SystemExit(
            "Expected exactly one saved Phase 8 OCR report."
        )

    original = sources[0]

    baseline = json.loads(
        original.read_text(encoding="utf-8-sig")
    )

    with SessionLocal() as db:
        catalogue = load_catalogue(
            db,
            include_unverified=True,
        )

    if baseline["catalogue_hash"] != stable_hash(catalogue):
        raise SystemExit(
            "Catalogue changed. Preserve the original report."
        )

    labels = {
        "09": "at bedtime",
        "10": "every morning",
    }

    rows = []

    for record in baseline["records"]:
        case = record["case_id"]

        items = extract_medications(
            record["recognized_text"],
            {},
            catalogue,
        )["items"]

        fields = (
            items[0]["fields"]
            if len(items) == 1
            else {}
        )

        expected = (
            [labels[case]]
            if case in labels
            else []
        )

        timing = [
            observation["value"]
            for observation in fields.get("timing", [])
        ]

        old = {
            key: [
                entry["value"]
                for entry in fields.get(key, [])
            ]
            for key in record["predicted"]
        }

        passed = (
            len(items) == 1
            and expected == timing
            and old == record["predicted"]
        )

        rows.append(
            dict(
                case=case,
                expected_timing=expected,
                observed_timing=timing,
                unchanged_legacy_fields=(
                    old == record["predicted"]
                ),
                passed=passed,
            )
        )

    report = dict(
        scope="Saved synthetic OCR text replay",
        baseline=original.name,
        extractor=EXTRACTOR_VERSION,
        cases=rows,
    )

    timestamp = datetime.now().strftime(
        "%Y%m%d_%H%M%S_%f"
    )

    path = original.parent / (
        f"timing_replay_{timestamp}.json"
    )

    path.write_text(
        json.dumps(report, indent=2),
        encoding="utf-8",
    )

    passed_count = sum(row["passed"] for row in rows)

    print("Report:", path)
    print("Passed:", passed_count, "/", len(rows))

    if len(rows) != 12 or not all(
        row["passed"] for row in rows
    ):
        raise SystemExit(
            "Inspect timing differences in the new report."
        )


if __name__ == "__main__":
    main()