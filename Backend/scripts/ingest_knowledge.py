import json

from app.core.config import settings
from app.core.database import SessionLocal

from app.services.knowledge_service import (
    load_collection,
    ingest,
    collection_status,
    fingerprint,
)


def main():
    if settings.APP_ENV != "development" or settings.DEBUG:
        raise SystemExit(
            "Development mode with DEBUG=False required"
        )

    collection = load_collection()

    print("Database:", settings.DB_NAME)

    print(
        "Collection fingerprint:",
        fingerprint(
            collection.model_dump(mode="json")
        ),
    )

    with SessionLocal() as db:
        try:
            result = ingest(db, collection)

            status = collection_status(db)

            db.commit()

        except Exception:
            db.rollback()
            raise

    print(json.dumps(result, indent=2))
    print(json.dumps(status, indent=2))


if __name__ == "__main__":
    main()