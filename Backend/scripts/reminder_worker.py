import argparse
import logging

from apscheduler.schedulers.blocking import BlockingScheduler

from app.core.config import settings
from app.core.database import SessionLocal

from app.services.reminder_service import process_due


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(message)s",
)

logger = logging.getLogger("medrag.reminders")


def run_once():
    with SessionLocal() as db:
        try:
            count = process_due(db)

            if count:
                logger.info(
                    "Updated %s reminder events",
                    count,
                )

            return count

        except Exception:
            db.rollback()
            logger.error("Reminder processing failed")
            raise


def main():
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--once",
        action="store_true",
    )

    args = parser.parse_args()

    if settings.APP_ENV != "development" or settings.DEBUG:
        raise SystemExit(
            "Development environment with DEBUG=False required"
        )

    print("Database:", settings.DB_NAME)

    if args.once:
        print("Updated events:", run_once())
        return

    scheduler = BlockingScheduler(timezone="UTC")

    scheduler.add_job(
        run_once,
        trigger="interval",
        seconds=15,
        id="medrag_reminder_dispatch",
        replace_existing=True,
        max_instances=1,
        coalesce=True,
        misfire_grace_time=60,
    )

    run_once()

    print("MEDRAG reminder worker started")

    try:
        scheduler.start()

    except (KeyboardInterrupt, SystemExit):
        if scheduler.running:
            scheduler.shutdown(wait=False)


if __name__ == "__main__":
    main()