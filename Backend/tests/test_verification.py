import pytest

from app.services.verification_service import (
    compare_attributes,
)

from app.utils.medication_normalization import (
    extract_strengths,
)

from scripts.evaluate_verification import (
    generate_cases,
)


def strengths(text):

    return extract_strengths(text)[0]


def base():

    return {

        "rx_ingredients": ["Paracetamol"],

        "package_ingredients": ["Paracetamol"],

        "rx_strengths": strengths("500 mg"),

        "package_strengths": strengths("500 mg"),

        "rx_forms": ["tablet"],

        "package_forms": ["tablet"],

        "rx_release": ["IR"],

        "package_release": ["IR"],

    }


def result(**changes):

    values = base()

    values.update(changes)

    return compare_attributes(**values)


def test_match():

    assert result()["result"] == "match"


def test_strength_mismatch():

    assert result(
        package_strengths=strengths("650 mg")
    )["result"] == "mismatch"


def test_ingredient_mismatch():

    assert result(
        package_ingredients=["Metformin"]
    )["result"] == "mismatch"


def test_form_mismatch():

    assert result(
        package_forms=["capsule"]
    )["result"] == "mismatch"


def test_release_mismatch():

    assert result(
        package_release=["SR"]
    )["result"] == "mismatch"


def test_mass_equivalence():

    assert result(
        package_strengths=strengths("0.5 g")
    )["result"] == "match"


def test_concentration_equivalence():

    assert result(

        rx_strengths=strengths("250 mg/5 ml"),

        package_strengths=strengths("50 mg/ml"),

    )["result"] == "match"


def test_incompatible_dimensions():

    assert result(

        package_strengths=strengths(
            "500 mg/5 ml"
        ),

    )["result"] == "inconclusive"


def test_missing_strength():

    assert result(
        package_strengths=[]
    )["result"] == "inconclusive"


def test_missing_ingredient():

    assert result(
        package_ingredients=[]
    )["result"] == "inconclusive"


def test_missing_release():

    assert result(
        package_release=[]
    )["result"] == "inconclusive"


def test_missing_form():

    assert result(
        package_forms=[]
    )["result"] == "inconclusive"


def test_low_confidence():

    assert result(
        flags=["low_ocr_score"]
    )["result"] == "inconclusive"


def test_uncertain_layout():

    assert result(
        flags=["uncertain_layout"]
    )["result"] == "inconclusive"


def test_review_required():

    assert result()["status"] == "needs_review"


def test_release_normalization():

    assert result(

        rx_release=["SR"],

        package_release=["Sustained Release"],

    )["result"] == "match"


def test_unresolved_combination():

    assert result(

        rx_ingredients=[
            "Amoxicillin",
            "Clavulanic Acid",
        ],

        package_ingredients=[
            "Amoxicillin",
            "Clavulanic Acid",
        ],

        rx_strengths=strengths("500 mg + 125 mg"),

        package_strengths=strengths(
            "500 mg + 125 mg"
        ),

    )["result"] == "inconclusive"


def test_swapped_combination_strengths():

    ingredients = [

        "Amoxicillin",

        "Clavulanic Acid",

    ]

    output = result(

        rx_ingredients=ingredients,

        package_ingredients=ingredients,

        rx_strengths=strengths(
            "500 mg + 125 mg"
        ),

        package_strengths=strengths(
            "125 mg + 500 mg"
        ),

        rx_rows=[

            {"text": "Amoxicillin 500 mg"},

            {"text": "Clavulanic Acid 125 mg"},

        ],

        package_rows=[

            {"text": "Amoxicillin 125 mg"},

            {"text": "Clavulanic Acid 500 mg"},

        ],

    )

    assert output["result"] == "mismatch"


@pytest.mark.parametrize(
    "case",
    generate_cases(),
    ids=lambda case: case["case_id"],
)
def test_generated_cases(case):

    output = compare_attributes(
        **case["input"]
    )

    assert output["result"] == case["expected"]

    assert output["status"] == "needs_review"