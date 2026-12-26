import re

from app.services.extraction_service import (
    rows_are_adjacent,
)

from app.utils.normalization import (
    normalize_medicine_name,
)

from app.utils.medication_normalization import (
    extract_strengths,
)


MINIMUM_SCORE = 0.85


def find_split_brands(rows, catalogue):

    results = []

    for index in range(len(rows) - 1):

        first = rows[index]

        second = rows[index + 1]

        if not first.get("bbox"):
            continue

        if not second.get("bbox"):
            continue

        if first.get("layout_ambiguous"):
            continue

        if second.get("layout_ambiguous"):
            continue

        if (first.get("score") or 0) < MINIMUM_SCORE:
            continue

        if (second.get("score") or 0) < MINIMUM_SCORE:
            continue

        if not rows_are_adjacent(first, second):
            continue

        first_text = first["text"].strip()

        second_text = second["text"].strip()

        if not first_text or not second_text:
            continue

        if re.search(r"\d", first_text):
            continue

        if not re.match(
            r"^\d+(?:\.\d+)?\s*"
            r"(?:mg|mcg|g)\b",
            second_text,
            re.IGNORECASE,
        ):
            continue

        strengths, issues = extract_strengths(
            second_text
        )

        if issues or len(strengths) != 1:
            continue

        strength = strengths[0]

        if strength.get("volume_ml") is not None:
            continue

        if strength["raw"].strip().casefold() != (
            second_text.casefold()
        ):
            continue

        amount = strength["amount"]

        if not amount.isdigit():
            continue

        reconstructed_name = (
            f"{first_text} {amount}"
        )

        normalized_name = normalize_medicine_name(
            reconstructed_name
        )

        matches = []

        for product in catalogue:

            product_name = product.get(
                "name",
                "",
            )

            if normalize_medicine_name(
                product_name
            ) == normalized_name:

                matches.append(product)

        if len(matches) != 1:
            continue

        product = matches[0]

        compositions = product.get(
            "compositions",
            [],
        )

        if len(compositions) != 1:
            continue

        composition = compositions[0]

        catalogue_strengths, catalogue_issues = (
            extract_strengths(
                f"{composition['strength']} "
                f"{composition['unit']}"
            )
        )

        if catalogue_issues:
            continue

        if len(catalogue_strengths) != 1:
            continue

        expected_mg = catalogue_strengths[0].get(
            "normalized_mg"
        )

        if expected_mg is None:
            continue

        if expected_mg != strength.get(
            "normalized_mg"
        ):
            continue

        results.append({

            "value": product["name"],

            "medicine_id": product["id"],

            "row_index": index,

            "row_indices": [
                index,
                index + 1,
            ],

            "original_text": (
                f"{first_text}\n{second_text}"
            ),

            "region_indices": (

                first.get(
                    "region_indices",
                    [],
                )

                + second.get(
                    "region_indices",
                    [],
                )

            ),

            "recognition_score": min(
                first["score"],
                second["score"],
            ),

            "bounding_boxes": [
                first["bbox"],
                second["bbox"],
            ],

            "reconstructed": True,

            "requires_review": True,

        })

    return results