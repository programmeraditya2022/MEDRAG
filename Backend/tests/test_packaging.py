from app.services.packaging_service import (
    extract_packaging_information,
)


CATALOGUE = [

    {

        "id": 1,

        "name": "Demo Paracetamol 500",

        "is_verified": False,

        "source": "DEMO",

        "source_reference": "DEMO001",

        "compositions": [

            {

                "ingredient": "Paracetamol",

                "strength": "500",

                "unit": "mg",

            }

        ],

    },

    {

        "id": 2,

        "name": "Demo Paracetamol 650",

        "is_verified": False,

        "source": "DEMO",

        "source_reference": "DEMO002",

        "compositions": [

            {

                "ingredient": "Paracetamol",

                "strength": "650",

                "unit": "mg",

            }

        ],

    },

]


def recognize(text):

    return extract_packaging_information(

        ocr_text=text,

        ocr_results={},

        catalogue=CATALOGUE,

    )


def values(result, field):

    observations = result[
        "extracted_information"
    ]["observations"]

    return [

        item["value"]

        for item in observations[field]

    ]


def test_brand_recognition():

    result = recognize(
        "Demo Paracetamol 500 mg"
    )

    assert values(
        result,
        "brand_name",
    ) == ["Demo Paracetamol 500"]


def test_active_ingredient():

    result = recognize(
        "Paracetamol 500 mg"
    )

    assert values(
        result,
        "active_ingredients",
    ) == ["Paracetamol"]


def test_strength_extraction():

    result = recognize(
        "Paracetamol 500 mg"
    )

    strength = values(
        result,
        "strength",
    )[0]

    assert strength["normalized_mg"] == "500"


def test_mass_conversion():

    result = recognize(
        "Paracetamol 0.5 g"
    )

    strength = values(
        result,
        "strength",
    )[0]

    assert strength["normalized_mg"] == "500"


def test_concentration():

    result = recognize(
        "250 mg/5 ml"
    )

    strength = values(
        result,
        "strength",
    )[0]

    assert (
        strength["normalized_mg_per_ml"]
        == "50"
    )


def test_dosage_form():

    result = recognize(
        "Paracetamol Tablets"
    )

    assert values(
        result,
        "dosage_form",
    ) == ["tablet"]


def test_capsules():

    result = recognize(
        "ExampleZ 20 mg Capsules"
    )

    assert values(
        result,
        "dosage_form",
    ) == ["capsule"]


def test_release_formulation():

    result = recognize(
        "Metformin 500 mg SR"
    )

    assert values(
        result,
        "release_formulation",
    ) == ["SR"]


def test_missing_strength():

    result = recognize(
        "Paracetamol Tablets"
    )

    assert (
        "missing_strength"
        in result["uncertainty_flags"]
    )


def test_ambiguous_combination():

    result = recognize(
        "500/125 mg"
    )

    assert values(
        result,
        "strength",
    ) == []

    assert (
        "ambiguous_combination_strength"
        in result["uncertainty_flags"]
    )


def test_multiple_strengths():

    result = recognize(
        "500 mg\n125 mg"
    )

    assert (
        "multiple_strength"
        in result["uncertainty_flags"]
    )

    assert (
        "ingredient_strength_mapping_unresolved"
        in result["uncertainty_flags"]
    )


def test_negative_strength():

    result = recognize(
        "-500 mg"
    )

    assert values(
        result,
        "strength",
    ) == []


def test_metadata_exclusion():

    result = recognize(
        "Batch 500 mg\nMRP 100 mg"
    )

    assert values(
        result,
        "strength",
    ) == []


def test_unknown_product():

    result = recognize(
        "UnknownXYZ 30 mg"
    )

    assert (
        "no_catalogue_match"
        in result["uncertainty_flags"]
    )


def test_multiple_candidates():

    result = recognize(
        "Paracetamol"
    )

    assert len(
        result["catalogue_candidates"]
    ) == 2


def test_unverified_catalogue():

    result = recognize(
        "Demo Paracetamol 500 mg"
    )

    assert (
        "unverified_catalogue_candidate"
        in result["uncertainty_flags"]
    )


def test_empty_ocr():

    result = recognize("")

    assert (
        "no_readable_text"
        in result["uncertainty_flags"]
    )


def test_review_required():

    result = recognize(
        "Demo Paracetamol 500 mg"
    )

    assert result["status"] == "needs_review"


def test_product_number_not_strength():

    result = recognize(
        "Demo Paracetamol 500"
    )

    assert values(
        result,
        "strength",
    ) == []


def test_unrelated_name():

    result = recognize(
        "XParacetamol 500 mg"
    )

    assert result["catalogue_candidates"] == []


def test_original_evidence():

    result = recognize(
        "Paracetamol 500 mg"
    )

    observation = result[
        "extracted_information"
    ]["observations"]["strength"][0]

    assert (
        observation["original_text"]
        == "Paracetamol 500 mg"
    )


def test_mixed_metadata():

    result = recognize(
        "Batch 11 mg | Paracetamol 500 mg"
    )

    strengths = values(
        result,
        "strength",
    )

    assert len(strengths) == 1

    assert strengths[0]["normalized_mg"] == "500"


def test_low_confidence():

    result = extract_packaging_information(

        ocr_text="Paracetamol",

        ocr_results={

            "regions": [

                {

                    "text": "Paracetamol",

                    "recognition_score": 0.40,

                    "bounding_box": [

                        [0, 0],

                        [200, 0],

                        [200, 40],

                        [0, 40],

                    ],

                }

            ]

        },

        catalogue=CATALOGUE,

    )

    assert (
        "low_or_missing_ocr_confidence"
        in result["uncertainty_flags"]
    )


def test_catalogue_hash_reproducibility():

    first = recognize(
        "Paracetamol 500 mg"
    )

    second = recognize(
        "Paracetamol 500 mg"
    )

    assert (
        first["catalogue_hash"]
        == second["catalogue_hash"]
    )