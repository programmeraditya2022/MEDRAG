from app.services.split_brand_service import find_split_brands

import re

from app.services.extraction_service import (
    build_rows,
    stable_hash,
)

from app.utils.medication_normalization import (
    extract_strengths,
)

from app.utils.normalization import (
    normalize_medicine_name,
)


RECOGNIZER_VERSION = "medrag-packaging-v1.1"

LOW_OCR_THRESHOLD = 0.85


METADATA_PATTERN = re.compile(
    r"^(?:"
    r"batch|"
    r"b\.?\s*no|"
    r"lot|"
    r"mfg|"
    r"mfd|"
    r"exp(?:iry)?|"
    r"mrp|"
    r"price|"
    r"manufactured|"
    r"marketed|"
    r"storage|"
    r"store|"
    r"warning|"
    r"directions|"
    r"dosage|"
    r"net\s+(?:weight|wt|content)"
    r")\b",
    re.IGNORECASE,
)


FORM_PATTERN = re.compile(
    r"\b("
    r"tablets?|"
    r"tabs?|"
    r"capsules?|"
    r"caps?|"
    r"syrup|"
    r"suspension|"
    r"injection|"
    r"cream|"
    r"ointment|"
    r"solution|"
    r"drops|"
    r"gel|"
    r"patch|"
    r"inhaler"
    r")\b",
    re.IGNORECASE,
)


RELEASE_PATTERN = re.compile(
    r"\b("
    r"SR|XR|ER|CR|IR|MR|DR|XL|"
    r"extended[ -]release|"
    r"sustained[ -]release|"
    r"controlled[ -]release|"
    r"immediate[ -]release|"
    r"modified[ -]release|"
    r"delayed[ -]release"
    r")\b",
    re.IGNORECASE,
)


FORM_MAPPING = {

    "tablet": "tablet",
    "tablets": "tablet",
    "tab": "tablet",
    "tabs": "tablet",

    "capsule": "capsule",
    "capsules": "capsule",
    "cap": "capsule",
    "caps": "capsule",

}


def normalize_label_text(text):

    text = re.sub(
        r"(?<=\d)[.,](?=\d)",
        " decimal ",
        text,
    )

    return normalize_medicine_name(text)


def contains_complete_name(text, name):

    normalized_text = normalize_label_text(
        text
    )

    normalized_name = normalize_label_text(
        name
    )

    if not normalized_name:
        return False

    return (
        f" {normalized_name} "
        in f" {normalized_text} "
    )


def separate_metadata(text):

    parts = [
        part.strip()
        for part in text.split("|")
        if part.strip()
    ]

    useful_parts = []

    excluded_parts = []

    for part in parts:

        if METADATA_PATTERN.match(part):

            excluded_parts.append(part)

        else:

            useful_parts.append(part)

    return (
        " | ".join(useful_parts),
        excluded_parts,
    )


def add_observation(
    observations,
    field,
    value,
    row,
    row_index,
):

    observation = {

        "value": value,

        "row_index": row_index,

        "original_text": row["text"],

        "region_indices": row.get(
            "region_indices",
            [],
        ),

        "recognition_score": row.get(
            "score"
        ),

        "bounding_box": row.get(
            "bbox"
        ),

    }

    if observation not in observations[field]:

        observations[field].append(
            observation
        )


def identify_catalogue_matches(
    text,
    catalogue,
    observations,
    candidates,
    row,
    row_index,
):

    for medicine in catalogue:

        matched_fields = []

        brand_name = medicine.get(
            "name",
            "",
        )

        if (
            brand_name
            and contains_complete_name(
                text,
                brand_name,
            )
        ):

            add_observation(
                observations,
                "brand_name",
                brand_name,
                row,
                row_index,
            )

            matched_fields.append(
                "brand_name"
            )

        for composition in medicine.get(
            "compositions",
            [],
        ):

            ingredient = composition.get(
                "ingredient",
                "",
            )

            if (
                ingredient
                and contains_complete_name(
                    text,
                    ingredient,
                )
            ):

                add_observation(
                    observations,
                    "active_ingredients",
                    ingredient,
                    row,
                    row_index,
                )

                matched_fields.append(
                    "active_ingredient"
                )

        if matched_fields:

            medicine_id = medicine["id"]

            if medicine_id not in candidates:

                candidates[medicine_id] = {

                    "medicine_id": medicine_id,

                    "name": medicine["name"],

                    "is_verified": medicine.get(
                        "is_verified",
                        False,
                    ),

                    "source": medicine.get(
                        "source"
                    ),

                    "source_reference": (
                        medicine.get(
                            "source_reference"
                        )
                    ),

                    "catalogue_compositions": (
                        medicine.get(
                            "compositions",
                            [],
                        )
                    ),

                    "matches": [],

                }

            candidates[medicine_id][
                "matches"
            ].append({

                "row_index": row_index,

                "matched_fields": sorted(
                    set(matched_fields)
                ),

            })


def extract_packaging_information(
    ocr_text,
    ocr_results,
    catalogue,
):

    rows = build_rows(
        ocr_text or "",
        ocr_results or {},
    )

    observations = {

        "brand_name": [],

        "active_ingredients": [],

        "strength": [],

        "dosage_form": [],

        "release_formulation": [],

    }

    candidates = {}

    issues = set()

    excluded_metadata = []

    if not rows:

        issues.add(
            "no_readable_text"
        )

    for row_index, row in enumerate(rows):

        original_text = row["text"]

        score = row.get("score")

        if (
            score is None
            or score < LOW_OCR_THRESHOLD
        ):

            issues.add(
                "low_or_missing_ocr_confidence"
            )

        if (
            row.get("layout_ambiguous")
            or not row.get("bbox")
        ):

            issues.add(
                "uncertain_layout"
            )

        text, excluded = separate_metadata(
            original_text
        )

        if excluded:

            excluded_metadata.append({

                "row_index": row_index,

                "excluded_text": excluded,

                "original_text": original_text,

            })

            if text:

                issues.add(
                    "mixed_metadata_row"
                )

        if not text:

            continue

        strengths, strength_issues = (
            extract_strengths(text)
        )

        issues.update(
            strength_issues
        )

        for strength in strengths:

            add_observation(
                observations,
                "strength",
                strength,
                row,
                row_index,
            )

        for match in FORM_PATTERN.finditer(
            text
        ):

            raw_form = match.group(0).lower()

            normalized_form = FORM_MAPPING.get(
                raw_form,
                raw_form,
            )

            add_observation(
                observations,
                "dosage_form",
                normalized_form,
                row,
                row_index,
            )

        for match in RELEASE_PATTERN.finditer(
            text
        ):

            release = match.group(0).upper()

            add_observation(
                observations,
                "release_formulation",
                release,
                row,
                row_index,
            )

        identify_catalogue_matches(
            text=text,
            catalogue=catalogue,
            observations=observations,
            candidates=candidates,
            row=row,
            row_index=row_index,
        )


    if not observations["brand_name"]:

        split_brands = find_split_brands(
            rows,
            catalogue,
        )

        if len(split_brands) == 1:

            observation = split_brands[0]

            observations["brand_name"].append(
                observation
            )

            issues.add(
                "split_brand_requires_review"
            )

            product = next(

                item
                for item in catalogue

                if item["id"] == observation[
                    "medicine_id"
                ]

            )

            candidate = candidates.setdefault(

                product["id"],

                {

                    "medicine_id": product["id"],

                    "name": product["name"],

                    "is_verified": product.get(
                        "is_verified",
                        False,
                    ),

                    "source": product.get(
                        "source"
                    ),

                    "source_reference": product.get(
                        "source_reference"
                    ),

                    "catalogue_compositions": (
                        product.get(
                            "compositions",
                            [],
                        )
                    ),

                    "matches": [],

                },

            )

            candidate["matches"].append({

                "row_index": observation[
                    "row_index"
                ],

                "row_indices": observation[
                    "row_indices"
                ],

                "matched_fields": [
                    "reconstructed_brand_name"
                ],

            })

        elif len(split_brands) > 1:

            issues.add(
                "ambiguous_split_brand"
            )

    for field, values in observations.items():

        if not values:

            issues.add(
                f"missing_{field}"
            )

        unique_values = {

            stable_hash(
                observation["value"]
            )

            for observation in values

        }

        if len(unique_values) > 1:

            issues.add(
                f"multiple_{field}"
            )

    candidate_list = list(
        candidates.values()
    )

    if not candidate_list:

        issues.add(
            "no_catalogue_match"
        )

    if len(candidate_list) > 1:

        issues.add(
            "multiple_catalogue_candidates"
        )

    if any(
        not candidate["is_verified"]
        for candidate in candidate_list
    ):

        issues.add(
            "unverified_catalogue_candidate"
        )

    if (
        "multiple_strength" in issues
        or "multiple_active_ingredients" in issues
    ):

        issues.add(
            "ingredient_strength_mapping_unresolved"
        )

    return {

        "extracted_information": {

            "observations": observations,

            "reconstructed_rows": rows,

            "excluded_metadata": (
                excluded_metadata
            ),

        },

        "catalogue_candidates": (
            candidate_list
        ),

        "uncertainty_flags": sorted(
            issues
        ),

        "recognizer_version": (
            RECOGNIZER_VERSION
        ),

        "catalogue_hash": stable_hash(
            catalogue
        ),

        "status": "needs_review",

    }