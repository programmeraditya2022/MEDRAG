import re

from decimal import Decimal, InvalidOperation

from app.utils.normalization import (
    normalize_medicine_name,
)

from app.services.extraction_service import (
    stable_hash,
)


VERSION = "medrag-verification-v1.0"


BLOCKING_FLAGS = {

    "low_ocr_score",
    "ocr_score_unavailable",
    "spatial_evidence_unavailable",
    "ambiguous_document_layout",
    "low_or_missing_ocr_confidence",
    "uncertain_layout",
    "ambiguous_combination_strength",
    "ambiguous_strength_range",
    "invalid_negative_strength",
    "invalid_strength_value",
    "unsupported_strength_ratio",
    "ambiguous_numeric_separator",
    "unit_requires_manual_review",
    "split_brand_requires_review",
    "ambiguous_split_brand",
    "no_readable_text",
    "conflicting_medicine_name",
    "conflicting_dosage_form",
    "conflicting_release_formulation",
    "multiple_dosage_form",
    "multiple_release_formulation",
    "multiple_brand_name",

}


def normalize(value):

    return normalize_medicine_name(
        str(value)
    )


def observations(fields, name):

    return [

        entry["value"]

        for entry in fields.get(name, [])

        if entry.get("value") is not None

    ]


def unique_text(values):

    return sorted({

        normalize(value)

        for value in values

        if isinstance(value, str)
        and normalize(value)

    })


def normalize_strength(value):

    if not isinstance(value, dict):
        return None

    try:

        concentration = value.get(
            "normalized_mg_per_ml"
        )

        if concentration is not None:

            number = Decimal(
                str(concentration)
            )

            unit = "mg/ml"

        elif (

            value.get("normalized_mg") is not None
            and value.get("volume_ml") is None

        ):

            number = Decimal(
                str(value["normalized_mg"])
            )

            unit = "mg"

        else:

            return None

        if not number.is_finite() or number <= 0:
            return None

        return (
            format(number.normalize(), "f"),
            unit,
        )

    except (
        InvalidOperation,
        ValueError,
        TypeError,
    ):

        return None


def strength_set(values):

    result = set()

    for value in values:

        normalized = normalize_strength(value)

        if normalized is None:

            return None

        result.add(normalized)

    return result


def normalize_release(value):

    text = normalize(value)

    mapping = {

        "sustained release": "sr",
        "extended release": "er",
        "controlled release": "cr",
        "immediate release": "ir",
        "modified release": "mr",
        "delayed release": "dr",

    }

    return mapping.get(text, text)


def direct_ingredient_mapping(
    rows,
    ingredients,
):

    from app.utils.medication_normalization import (
        extract_strengths,
    )

    mapping = {}

    for row in rows:

        text = row.get("text", "")

        segments = re.split(
            r"\s*\+\s*",
            text,
        )

        for segment in segments:

            matched = [

                name

                for name in ingredients

                if re.search(

                    r"(?<!\w)"
                    + re.escape(name)
                    + r"(?!\w)",

                    normalize(segment),

                )

            ]

            if len(matched) != 1:
                continue

            strengths, flags = extract_strengths(
                segment
            )

            if flags or len(strengths) != 1:
                continue

            normalized = normalize_strength(
                strengths[0]
            )

            if normalized is None:
                continue

            name = matched[0]

            if (
                name in mapping
                and mapping[name] != normalized
            ):

                return None

            mapping[name] = normalized

    if set(mapping) != set(ingredients):

        return None

    return mapping


def resolve_prescription_ingredients(
    medicine_name,
    candidates,
    catalogue,
    demo_mode,
):

    name = normalize(medicine_name)

    permitted = [

        product

        for product in catalogue

        if product.get("is_verified")

        or (

            demo_mode

            and product.get("source") == "DEMO"

        )

    ]

    known_ingredients = {

        normalize(composition["ingredient"])

        for product in permitted

        for composition in product.get(
            "compositions",
            [],
        )

    }

    if name in known_ingredients:

        return [name]

    exact_products = [

        product

        for product in permitted

        if normalize(product["name"]) == name

    ]

    if len(exact_products) != 1:

        return []

    product = exact_products[0]

    candidate_ids = {

        candidate.get("medicine_id")

        for candidate in candidates

        if candidate.get("match_type")
        == "exact_name"

    }

    if product["id"] not in candidate_ids:

        return []

    return unique_text([

        composition["ingredient"]

        for composition in product.get(
            "compositions",
            [],
        )

    ])


def compare_attributes(

    rx_ingredients,

    package_ingredients,

    rx_strengths,

    package_strengths,

    rx_forms,

    package_forms,

    rx_release,

    package_release,

    rx_rows=None,

    package_rows=None,

    flags=None,

):

    issues = set(flags or [])

    blocking = issues.intersection(
        BLOCKING_FLAGS
    )

    checks = {}

    rx_ingredients = unique_text(
        rx_ingredients
    )

    package_ingredients = unique_text(
        package_ingredients
    )

    if not rx_ingredients or not package_ingredients:

        checks["ingredients"] = "unknown"

    elif set(rx_ingredients) == set(
        package_ingredients
    ):

        checks["ingredients"] = "match"

    else:

        checks["ingredients"] = "mismatch"

    left = strength_set(rx_strengths)

    right = strength_set(package_strengths)

    if (
        len(rx_ingredients) > 1
        or len(package_ingredients) > 1
    ):

        rx_mapping = direct_ingredient_mapping(

            rx_rows or [],

            rx_ingredients,

        )

        package_mapping = direct_ingredient_mapping(

            package_rows or [],

            package_ingredients,

        )

        if not rx_mapping or not package_mapping:

            checks["strength"] = "unknown"

            issues.add(
                "unresolved_combination_mapping"
            )

        elif (

            not left or not right

            or left != set(rx_mapping.values())

            or right != set(package_mapping.values())

        ):

            checks["strength"] = "unknown"

            issues.add(
                "inconsistent_combination_evidence"
            )

        elif rx_mapping == package_mapping:

            checks["strength"] = "match"

        else:

            checks["strength"] = "mismatch"

    elif (

        not left
        or not right
        or len(left) != 1
        or len(right) != 1

    ):

        checks["strength"] = "unknown"

    elif next(iter(left))[1] != next(iter(right))[1]:

        checks["strength"] = "unknown"

        issues.add(
            "incompatible_strength_dimensions"
        )

    elif left == right:

        checks["strength"] = "match"

    else:

        checks["strength"] = "mismatch"

    forms_a = unique_text(rx_forms)

    forms_b = unique_text(package_forms)

    if len(forms_a) != 1 or len(forms_b) != 1:

        checks["dosage_form"] = "unknown"

    elif forms_a == forms_b:

        checks["dosage_form"] = "match"

    else:

        checks["dosage_form"] = "mismatch"

    release_a = {

        normalize_release(value)

        for value in rx_release

    }

    release_b = {

        normalize_release(value)

        for value in package_release

    }

    if len(release_a) != 1 or len(release_b) != 1:

        checks["release_formulation"] = "unknown"

    elif release_a == release_b:

        checks["release_formulation"] = "match"

    else:

        checks["release_formulation"] = "mismatch"

    for field, outcome in checks.items():

        if outcome == "unknown":

            issues.add(
                f"insufficient_{field}_evidence"
            )

        if outcome == "mismatch":

            issues.add(
                f"{field}_mismatch"
            )

    if blocking:

        result = "inconclusive"

    elif "mismatch" in checks.values():

        result = "mismatch"

    elif "unknown" in checks.values():

        result = "inconclusive"

    else:

        result = "match"

    return {

        "result": result,

        "comparison": {

            "checks": checks,

            "prescription_ingredients": (
                rx_ingredients
            ),

            "packaging_ingredients": (
                package_ingredients
            ),

            "prescription_strengths": (
                sorted(left) if left else []
            ),

            "packaging_strengths": (
                sorted(right) if right else []
            ),

            "blocking_flags": sorted(blocking),

        },

        "issues": sorted(issues),

        "status": "needs_review",

    }


def verify_medicine(

    item,

    scan,

    run,

    catalogue,

    demo_mode=False,

):

    fields = item.fields

    package = scan.extracted_information.get(
        "observations",
        {},
    )

    names = unique_text(
        observations(
            fields,
            "medicine_name",
        )
    )

    ingredients = []

    if len(names) == 1:

        ingredients = (
            resolve_prescription_ingredients(

                names[0],

                item.catalogue_candidates,

                catalogue,

                demo_mode,

            )
        )

    flags = set(item.issues)

    flags.update(
        scan.uncertainty_flags
    )

    evidence = {

        "item_id": item.id,

        "scan_id": scan.id,

        "rx_fields": item.fields,

        "scan_fields": (
            scan.extracted_information
        ),

        "rx_catalogue_hash": run.catalogue_hash,

        "scan_catalogue_hash": scan.catalogue_hash,

        "rx_source_hash": run.source_hash,

        "image_hash": scan.image_sha256,

        "extractor_version": (
            run.extractor_version
        ),

        "recognizer_version": (
            scan.recognizer_version
        ),

        "rx_issues": item.issues,

        "scan_issues": scan.uncertainty_flags,

        "verification_version": VERSION,

    }

    output = compare_attributes(

        rx_ingredients=ingredients,

        package_ingredients=observations(
            package,
            "active_ingredients",
        ),

        rx_strengths=observations(
            fields,
            "strength",
        ),

        package_strengths=observations(
            package,
            "strength",
        ),

        rx_forms=observations(
            fields,
            "dosage_form",
        ),

        package_forms=observations(
            package,
            "dosage_form",
        ),

        rx_release=observations(
            fields,
            "release_formulation",
        ),

        package_release=observations(
            package,
            "release_formulation",
        ),

        rx_rows=item.source_rows,

        package_rows=(
            scan.extracted_information.get(
                "reconstructed_rows",
                [],
            )
        ),

        flags=flags,

    )

    current_hash = stable_hash(catalogue)

    additional_issues = set()

    if (

        run.catalogue_hash != current_hash

        or scan.catalogue_hash != current_hash

    ):

        additional_issues.add(
            "catalogue_version_mismatch"
        )

    if not catalogue:

        additional_issues.add(
            "reference_catalogue_unavailable"
        )

    if not demo_mode:

        if any(
            not candidate.get("is_verified")
            for candidate in scan.catalogue_candidates
        ):

            additional_issues.add(
                "unverified_reference_evidence"
            )

        if not scan.catalogue_candidates:

            additional_issues.add(
                "missing_verified_packaging_candidate"
            )

    if additional_issues:

        output["result"] = "inconclusive"

        output["issues"] = sorted(

            set(output["issues"])
            | additional_issues

        )

    output["comparison"]["development_mode"] = (
        demo_mode
    )

    output["comparison"]["catalogue_hash"] = (
        current_hash
    )

    output["comparison"]["source_versions"] = {

        "prescription": run.extractor_version,

        "packaging": scan.recognizer_version,

    }

    output["verification_version"] = VERSION

    output["evidence_hash"] = stable_hash(
        evidence
    )

    return output