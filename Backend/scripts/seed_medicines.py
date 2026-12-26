import csv

from decimal import Decimal
from pathlib import Path

from sqlalchemy import select

from app.core.database import SessionLocal

from app.models import (
    Medicine,
    ActiveIngredient,
    MedicineComposition
)

from app.utils.normalization import (
    normalize_medicine_name
)


BASE_DIR = Path(__file__).resolve().parents[1]

CSV_FILE = BASE_DIR / "data" / "medicines.csv"


def seed_medicines():

    created_medicines = 0
    created_ingredients = 0
    created_compositions = 0

    with SessionLocal() as db:

        try:

            with CSV_FILE.open(
                encoding="utf-8-sig",
                newline=""
            ) as file:

                reader = csv.DictReader(file)

                for row in reader:

                    generic_name = row[
                        "generic_name"
                    ].strip()

                    normalized_generic = (
                        normalize_medicine_name(
                            generic_name
                        )
                    )

                    ingredient = db.execute(
                        select(ActiveIngredient).where(
                            ActiveIngredient.normalized_name
                            == normalized_generic
                        )
                    ).scalar_one_or_none()

                    if ingredient is None:

                        ingredient = ActiveIngredient(
                            generic_name=generic_name,
                            normalized_name=normalized_generic
                        )

                        db.add(ingredient)
                        db.flush()

                        created_ingredients += 1

                    medicine = db.execute(
                        select(Medicine).where(
                            Medicine.source_name
                            == row["source_name"],

                            Medicine.source_reference
                            == row["source_reference"]
                        )
                    ).scalar_one_or_none()

                    if medicine is None:

                        medicine = Medicine(
                            brand_name=row["brand_name"],

                            normalized_name=(
                                normalize_medicine_name(
                                    row["brand_name"]
                                )
                            ),

                            dosage_form=row[
                                "dosage_form"
                            ].lower(),

                            manufacturer=(
                                row["manufacturer"]
                                or None
                            ),

                            source_name=row["source_name"],

                            source_reference=row[
                                "source_reference"
                            ],

                            is_verified=False
                        )

                        db.add(medicine)
                        db.flush()

                        created_medicines += 1

                    composition = db.execute(
                        select(MedicineComposition).where(
                            MedicineComposition.medicine_id
                            == medicine.id,

                            MedicineComposition.ingredient_id
                            == ingredient.id
                        )
                    ).scalar_one_or_none()

                    if composition is None:

                        composition = MedicineComposition(
                            medicine_id=medicine.id,

                            ingredient_id=ingredient.id,

                            strength_value=Decimal(
                                row["strength_value"]
                            ),

                            strength_unit=row[
                                "strength_unit"
                            ].lower()
                        )

                        db.add(composition)
                        db.flush()

                        created_compositions += 1

            db.commit()

            print("Medicine import successful!")
            print(
                f"Medicines added: {created_medicines}"
            )
            print(
                f"Ingredients added: {created_ingredients}"
            )
            print(
                f"Compositions added: {created_compositions}"
            )

        except Exception as error:

            db.rollback()

            print(f"Import failed: {error}")

            raise


if __name__ == "__main__":

    seed_medicines()