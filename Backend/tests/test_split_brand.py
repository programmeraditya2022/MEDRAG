from app.services.split_brand_service import (
    find_split_brands,
)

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

                "strength": "500.0000",

                "unit": "mg",

            }

        ],

    }

]


def make_rows():

    return [

        {

            "text": "Demo Paracetamol",

            "score": 0.99,

            "bbox": [50, 50, 400, 100],

            "layout_ambiguous": False,

            "region_indices": [0],

        },

        {

            "text": "500 mg",

            "score": 0.98,

            "bbox": [50, 130, 250, 180],

            "layout_ambiguous": False,

            "region_indices": [1],

        },

    ]


def test_valid_split_brand():

    result = find_split_brands(
        make_rows(),
        CATALOGUE,
    )

    assert len(result) == 1

    assert result[0]["value"] == (
        "Demo Paracetamol 500"
    )

    assert result[0]["requires_review"]


def test_low_confidence_rejected():

    rows = make_rows()

    rows[1]["score"] = 0.40

    assert find_split_brands(
        rows,
        CATALOGUE,
    ) == []


def test_distant_rows_rejected():

    rows = make_rows()

    rows[1]["bbox"] = [
        50,
        900,
        250,
        950,
    ]

    assert find_split_brands(
        rows,
        CATALOGUE,
    ) == []


def test_missing_coordinates_rejected():

    rows = make_rows()

    rows[0]["bbox"] = None

    assert find_split_brands(
        rows,
        CATALOGUE,
    ) == []


def test_ambiguous_layout_rejected():

    rows = make_rows()

    rows[0]["layout_ambiguous"] = True

    assert find_split_brands(
        rows,
        CATALOGUE,
    ) == []


def test_wrong_strength_rejected():

    rows = make_rows()

    rows[1]["text"] = "650 mg"

    assert find_split_brands(
        rows,
        CATALOGUE,
    ) == []


def test_wrong_unit_rejected():

    rows = make_rows()

    rows[1]["text"] = "500 mcg"

    assert find_split_brands(
        rows,
        CATALOGUE,
    ) == []


def test_missing_unit_rejected():

    rows = make_rows()

    rows[1]["text"] = "500"

    assert find_split_brands(
        rows,
        CATALOGUE,
    ) == []


def test_combination_rejected():

    rows = make_rows()

    rows[1]["text"] = "500/125 mg"

    assert find_split_brands(
        rows,
        CATALOGUE,
    ) == []


def test_duplicate_candidates_rejected():

    catalogue = CATALOGUE + [

        {

            **CATALOGUE[0],

            "id": 2,

        }

    ]

    assert find_split_brands(
        make_rows(),
        catalogue,
    ) == []


def test_integration_with_packaging_service():

    rows = make_rows()

    regions = []

    for row in rows:

        x1, y1, x2, y2 = row["bbox"]

        regions.append({

            "text": row["text"],

            "recognition_score": row["score"],

            "bounding_box": [

                [x1, y1],

                [x2, y1],

                [x2, y2],

                [x1, y2],

            ],

        })

    result = extract_packaging_information(

        ocr_text="Demo Paracetamol\n500 mg",

        ocr_results={

            "regions": regions,

        },

        catalogue=CATALOGUE,

    )

    brands = result[
        "extracted_information"
    ]["observations"]["brand_name"]

    assert len(brands) == 1

    assert brands[0]["reconstructed"]

    assert brands[0]["region_indices"] == [0, 1]

    assert (
        "split_brand_requires_review"
        in result["uncertainty_flags"]
    )

    assert result["status"] == "needs_review"