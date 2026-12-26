import json

from pathlib import Path
from datetime import datetime, timezone

from app.core.database import SessionLocal

from app.services.extraction_service import (
    load_catalogue,
    stable_hash,
)


BASE_DIR = Path(__file__).resolve().parents[1]

OUTPUT_DIR = (
    BASE_DIR / "data" / "catalogue_snapshots"
)

OUTPUT_DIR.mkdir(
    parents=True,
    exist_ok=True,
)


def main():

    with SessionLocal() as db:

        catalogue = load_catalogue(
            db,
            include_unverified=True,
        )

    if not catalogue:

        raise RuntimeError(
            "Medicine catalogue is empty."
        )

    fingerprint = stable_hash(catalogue)

    snapshot = {

        "created_at": datetime.now(
            timezone.utc
        ).isoformat(),

        "catalogue_hash": fingerprint,

        "total_products": len(catalogue),

        "verified_products": sum(
            bool(item["is_verified"])
            for item in catalogue
        ),

        "products": catalogue,

    }

    output = OUTPUT_DIR / f"{fingerprint}.json"

    if output.exists():

        existing = json.loads(
            output.read_text(encoding="utf-8")
        )

        if stable_hash(
            existing["products"]
        ) != fingerprint:

            raise RuntimeError(
                "Existing snapshot failed integrity check."
            )

        print("Existing snapshot verified.")

    else:

        with output.open(
            "x",
            encoding="utf-8",
        ) as file:

            json.dump(
                snapshot,
                file,
                indent=4,
                ensure_ascii=False,
            )

        print("New snapshot created.")

    print("Products:", len(catalogue))

    print("Catalogue hash:", fingerprint)

    print("Location:", output)


if __name__ == "__main__":

    main()