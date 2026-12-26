from app.services.extraction_service import (
    extract_medications,
)

from app.utils.medication_normalization import (
    extract_strengths,
)


CATALOGUE = [
    {
        "id": 1,
        "name": "Demo Paracetamol 500",
        "aliases": [
            "paracetamol",
            "demo paracetamol 500",
        ],
        "is_verified": False,
        "source": "DEMO",
    },
    {
        "id": 2,
        "name": "Demo Metformin 500",
        "aliases": [
            "metformin",
            "demo metformin 500",
        ],
        "is_verified": False,
        "source": "DEMO",
    },
]


def values(item, field):

    return [
        entry["value"]
        for entry in item["fields"][field]
    ]


def test_mass_normalization():

    results, issues = extract_strengths("0.5 g")

    assert results[0]["normalized_mg"] == "500"

    assert not issues


def test_microgram_normalization():

    results, _ = extract_strengths("500 mcg")

    assert results[0]["normalized_mg"] == "0.5"


def test_concentration_normalization():

    results, issues = extract_strengths(
        "250 mg/5 mL"
    )

    assert (
        results[0]["normalized_mg_per_ml"]
        == "50"
    )

    assert not issues


def test_ambiguous_combination_strength():

    results, issues = extract_strengths(
        "500/125 mg"
    )

    assert results == []

    assert "ambiguous_combination_strength" in issues


def test_negative_strength():

    results, issues = extract_strengths("-5 mg")

    assert results == []

    assert "invalid_negative_strength" in issues


def test_strength_range():

    results, issues = extract_strengths("5-10 mg")

    assert results == []

    assert "ambiguous_strength_range" in issues


def test_extract_two_medications():

    text = (
        "Rx\n"
        "Demo Paracetamol 500 mg tablet\n"
        "1 tablet twice daily for 5 days\n"
        "Demo Metformin 500 mg SR tablet\n"
        "1 tablet once daily for 7 days"
    )

    result = extract_medications(
        text,
        {},
        CATALOGUE,
    )

    assert len(result["items"]) == 2

    first, second = result["items"]

    assert values(first, "frequency") == [
        "twice daily"
    ]

    assert values(second, "frequency") == [
        "once daily"
    ]

    assert values(
        second,
        "release_formulation",
    ) == ["SR"]

    assert values(first, "strength")[0][
        "normalized_mg"
    ] == "500"


def test_missing_attributes_are_not_invented():

    result = extract_medications(
        "Medicine: Demo Unknown",
        {},
        CATALOGUE,
    )

    item = result["items"][0]

    assert values(item, "dosage") == []

    assert values(item, "frequency") == []

    assert values(item, "duration") == []

    assert "missing_frequency" in item["issues"]


def test_conflicting_dosages():

    result = extract_medications(
        "Medicine: Demo A\n"
        "Dose: 1 tablet\n"
        "Dose: 2 tablets",
        {},
        [],
    )

    item = result["items"][0]

    assert len(values(item, "dosage")) == 2

    assert "conflicting_dosage" in item["issues"]


def test_unknown_release_is_not_assumed():

    result = extract_medications(
        "Demo Paracetamol 500 mg tablet",
        {},
        CATALOGUE,
    )

    item = result["items"][0]

    assert values(
        item,
        "release_formulation",
    ) == []


def test_abbreviation_requires_review():

    result = extract_medications(
        "Medicine: Demo A\n"
        "Frequency: BD",
        {},
        [],
    )

    item = result["items"][0]

    assert values(item, "frequency") == []

    assert (
        "administration_abbreviation_requires_review"
        in item["issues"]
    )


def test_unverified_candidate_is_not_confirmed():

    result = extract_medications(
        "Paracetamol 500 mg",
        {},
        CATALOGUE,
    )

    item = result["items"][0]

    assert item["catalogue_candidates"]

    assert (
        "only_unverified_catalogue_candidates"
        in item["issues"]
    )


def test_unassigned_text_is_preserved():

    result = extract_medications(
        "Date: 26/12/2026\n"
        "Strength: 500 mg",
        {},
        [],
    )

    assert result["items"] == []

    assert len(result["unassigned_rows"]) == 2


def test_ambiguous_spatial_layout():

    ocr_results = {
        "regions": [
            {
                "text": "Medicine: Demo A",
                "recognition_score": 0.98,
                "bounding_box": [
                    [10, 10], [150, 10],
                    [150, 30], [10, 30],
                ],
            },
            {
                "text": "Strength: 500 mg",
                "recognition_score": 0.99,
                "bounding_box": [
                    [500, 10], [650, 10],
                    [650, 30], [500, 30],
                ],
            },
        ]
    }

    result = extract_medications(
        "",
        ocr_results,
        [],
    )

    assert len(result["items"]) == 1

    item = result["items"][0]

    assert values(item, "strength") == []

    assert (
        "ambiguous_document_layout"
        in item["issues"]
    )

    assert len(result["unassigned_rows"]) == 1


def test_empty_ocr_result():

    result = extract_medications(
        "",
        {"regions": []},
        [],
    )

    assert result["items"] == []

def test_product_number_is_not_dosage():

    result = extract_medications(
        "Medicine: Demo A 500 tablet",
        {},
        [],
    )

    item = result["items"][0]

    assert values(item, "dosage") == []