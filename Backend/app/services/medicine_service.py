from rapidfuzz import fuzz

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Medicine

from app.utils.normalization import (
    normalize_medicine_name
)

from app.schemas.medicine import (
    MedicineResponse,
    MedicineSearchResult
)


def search_medicines(
    db: Session,
    query: str,
    limit: int = 10,
    verified_only: bool = True
):

    normalized_query = normalize_medicine_name(
        query
    )

    if not normalized_query:

        return []

    statement = select(Medicine)

    if verified_only:

        statement = statement.where(
            Medicine.is_verified.is_(True)
        )

    medicines = db.execute(
        statement
    ).scalars().all()

    results = []

    for medicine in medicines:

        candidate_names = [
            medicine.normalized_name
        ]

        for composition in medicine.compositions:

            candidate_names.append(
                composition.ingredient.normalized_name
            )

        if normalized_query in candidate_names:

            score = 100.0
            match_type = "exact_name"

        else:

            score = max(
                fuzz.ratio(
                    normalized_query,
                    candidate
                )
                for candidate in candidate_names
            )

            match_type = "fuzzy_name"

        if score < 70:

            continue

        results.append(
            MedicineSearchResult(
                medicine=MedicineResponse.model_validate(
                    medicine
                ),

                match_score=round(score, 2),

                match_type=match_type
            )
        )

    results.sort(
        key=lambda item: (
            -item.match_score,
            item.medicine.id
        )
    )

    return results[:limit]