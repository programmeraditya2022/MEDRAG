import json
import argparse

from sqlalchemy import text

from app.core.config import settings
from app.core.database import SessionLocal

from app.services.knowledge_service import (
    load_collection_version,
    ingest,
    collection_status,
)

from app.services.retrieval_service import verified_records


def main():
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--apply",
        action="store_true",
    )

    args = parser.parse_args()

    if settings.APP_ENV != "development" or settings.DEBUG:
        raise SystemExit(
            "Development mode with DEBUG=False required."
        )

    allowed = {
        "medrag_db",
        "medrag_phase11_test",
    }

    if settings.DB_NAME not in allowed:
        raise SystemExit("Unexpected database.")

    collection = load_collection_version(2)

    with SessionLocal() as db:
        try:
            actual = db.scalar(
                text("SELECT current_database()")
            )

            if actual != settings.DB_NAME:
                raise RuntimeError(
                    "Database identity mismatch."
                )

            print("Database:", actual)

            current = collection_status(db)

            reviews = current["review_status"]

            if reviews.get("approved", 0):
                raise RuntimeError(
                    "Approved content requires review migration."
                )

            if reviews.get("rejected", 0):
                raise RuntimeError(
                    "Rejected content must not be reintroduced."
                )

            result = ingest(db, collection)

            status = collection_status(db)

            records = verified_records(db, "all")

            if len(records) != 18:
                raise RuntimeError(
                    "Expected 18 verified records."
                )

            if status["active_sources"] != 4:
                raise RuntimeError(
                    "Expected four active sources."
                )

            if status["languages"] != {"en": 9, "hi": 9}:
                raise RuntimeError(
                    "Language distribution mismatch."
                )

            print(json.dumps(result, indent=2))
            print(json.dumps(status, indent=2))

            if args.apply:

                if actual != "medrag_db":
                    raise RuntimeError(
                        "Permanent import restricted to development DB."
                    )

                db.commit()

                print("KNOWLEDGE V2 COMMITTED")

            else:
                db.rollback()

                print("DRY RUN PASSED")
                print("DATABASE CHANGES ROLLED BACK")

        except Exception:
            db.rollback()
            raise


if __name__ == "__main__":
    main()