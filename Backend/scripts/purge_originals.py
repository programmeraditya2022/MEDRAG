import argparse

from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, func, select

from app.core.database import SessionLocal
from app.core.config import settings
from app.models.profile import OriginalImage


def main():
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--apply",
        action="store_true",
    )

    args = parser.parse_args()

    if settings.APP_ENV != "development":
        raise SystemExit("Demo retention policy only")

    expired = OriginalImage.created_at <= (
        datetime.now(timezone.utc) - timedelta(days=30)
    )

    with SessionLocal() as db:
        count = db.scalar(
            select(func.count())
            .select_from(OriginalImage)
            .where(expired)
        )

        print("Database:", settings.DB_NAME)
        print("Expired originals:", count)

        if args.apply:
            result = db.execute(
                delete(OriginalImage).where(expired)
            )

            db.commit()

            print("Deleted originals:", result.rowcount)

        else:
            print("Dry run completed. Nothing deleted.")


if __name__ == "__main__":
    main()