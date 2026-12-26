import json

from pathlib import Path

from PIL import (
    Image,
    ImageDraw,
    ImageFont,
    ImageFilter,
)


BASE_DIR = Path(
    __file__
).resolve().parents[1]


OUTPUT_DIR = (
    BASE_DIR
    / "data"
    / "packaging_test_images"
)

OUTPUT_DIR.mkdir(
    parents=True,
    exist_ok=True,
)


def load_font(size):

    font_paths = [

        "C:/Windows/Fonts/arial.ttf",

        "C:/Windows/Fonts/calibri.ttf",

        "DejaVuSans.ttf",

    ]

    for path in font_paths:

        try:

            return ImageFont.truetype(
                path,
                size,
            )

        except OSError:

            continue

    return ImageFont.load_default(
        size=size
    )


CASES = [

    {

        "id": "01_paracetamol_500",

        "type": "strip",

        "lines": [
            "Demo Paracetamol 500 mg",
            "Tablets",
            "Batch No. ABC123",
            "MRP Rs. 30",
        ],

        "brand_name": [
            "Demo Paracetamol 500"
        ],

        "active_ingredients": [
            "Paracetamol"
        ],

        "strength": ["500 mg"],

        "dosage_form": ["tablet"],

        "release_formulation": [],

    },

    {

        "id": "02_paracetamol_650",

        "type": "box",

        "lines": [
            "Demo Paracetamol 650 mg",
            "Tablets",
            "Batch No. ABC456",
            "EXP 12/2028",
        ],

        "brand_name": [
            "Demo Paracetamol 650"
        ],

        "active_ingredients": [
            "Paracetamol"
        ],

        "strength": ["650 mg"],

        "dosage_form": ["tablet"],

        "release_formulation": [],

    },

    {

        "id": "03_metformin_sr",

        "type": "strip",

        "lines": [
            "Demo Metformin 500 mg SR",
            "Tablets",
            "Batch No. DEF123",
        ],

        "brand_name": [
            "Demo Metformin 500"
        ],

        "active_ingredients": [
            "Metformin"
        ],

        "strength": ["500 mg"],

        "dosage_form": ["tablet"],

        "release_formulation": ["SR"],

    },

    {

        "id": "04_amlodipine",

        "type": "box",

        "lines": [
            "Demo Amlodipine 5 mg",
            "Tablets",
            "MRP Rs. 25",
        ],

        "brand_name": [
            "Demo Amlodipine 5"
        ],

        "active_ingredients": [
            "Amlodipine"
        ],

        "strength": ["5 mg"],

        "dosage_form": ["tablet"],

        "release_formulation": [],

    },

    {

        "id": "05_omeprazole",

        "type": "strip",

        "lines": [
            "Demo Omeprazole 20 mg",
            "Capsules",
            "Batch No. OMP123",
        ],

        "brand_name": [
            "Demo Omeprazole 20"
        ],

        "active_ingredients": [
            "Omeprazole"
        ],

        "strength": ["20 mg"],

        "dosage_form": ["capsule"],

        "release_formulation": [],

    },

    {

        "id": "06_combination",

        "type": "box",

        "lines": [
            "Demo Combination A",
            "Amoxicillin 500 mg",
            "Clavulanic Acid 125 mg",
            "Tablets",
        ],

        "brand_name": [
            "Demo Combination A"
        ],

        "active_ingredients": [
            "Amoxicillin",
            "Clavulanic Acid",
        ],

        "strength": [
            "500 mg",
            "125 mg",
        ],

        "dosage_form": ["tablet"],

        "release_formulation": [],

    },

    {

        "id": "07_ambiguous_strength",

        "type": "box",

        "lines": [
            "Demo Combination A",
            "500/125 mg",
            "Tablets",
        ],

        "brand_name": [
            "Demo Combination A"
        ],

        "active_ingredients": [],

        "strength": [],

        "dosage_form": ["tablet"],

        "release_formulation": [],

    },

    {

        "id": "08_liquid_concentration",

        "type": "bottle",

        "lines": [
            "Paracetamol",
            "250 mg/5 ml",
            "Suspension",
            "100 ml",
        ],

        "brand_name": [],

        "active_ingredients": [
            "Paracetamol"
        ],

        "strength": [
            "250 mg/5 ml"
        ],

        "dosage_form": [
            "suspension"
        ],

        "release_formulation": [],

    },

    {

        "id": "09_unknown_product",

        "type": "box",

        "lines": [
            "ExampleZ 30 mg",
            "Capsules",
        ],

        "brand_name": [],

        "active_ingredients": [],

        "strength": ["30 mg"],

        "dosage_form": ["capsule"],

        "release_formulation": [],

    },

    {

        "id": "10_missing_strength",

        "type": "strip",

        "lines": [
            "Paracetamol",
            "Tablets",
        ],

        "brand_name": [],

        "active_ingredients": [
            "Paracetamol"
        ],

        "strength": [],

        "dosage_form": ["tablet"],

        "release_formulation": [],

    },

    {

        "id": "11_blurred_label",

        "type": "strip",

        "lines": [
            "Demo Cetirizine 10 mg",
            "Tablets",
        ],

        "brand_name": [
            "Demo Cetirizine 10"
        ],

        "active_ingredients": [
            "Cetirizine"
        ],

        "strength": ["10 mg"],

        "dosage_form": ["tablet"],

        "release_formulation": [],

        "blur": True,

    },

    {

        "id": "12_split_brand",

        "type": "box",

        "lines": [
            "Demo Paracetamol",
            "500 mg",
            "Tablets",
        ],

        "brand_name": [
            "Demo Paracetamol 500"
        ],

        "active_ingredients": [
            "Paracetamol"
        ],

        "strength": ["500 mg"],

        "dosage_form": ["tablet"],

        "release_formulation": [],

    },

]


def generate_image(case):

    image = Image.new(
        "RGB",
        (1500, 700),
        "white",
    )

    draw = ImageDraw.Draw(image)

    draw.rectangle(
        (25, 25, 1475, 675),
        outline="#155E75",
        width=6,
    )

    title_font = load_font(64)

    body_font = load_font(50)

    y = 85

    for index, line in enumerate(
        case["lines"]
    ):

        font = (
            title_font
            if index == 0
            else body_font
        )

        draw.text(

            (85, y),

            line,

            fill="#111827",

            font=font,

        )

        y += 120

    if case.get("blur"):

        image = image.filter(
            ImageFilter.GaussianBlur(
                radius=4
            )
        )

    filename = (
        OUTPUT_DIR
        / f"{case['id']}.png"
    )

    image.save(filename)

    print(
        "Created:",
        filename.name,
    )


def main():

    for case in CASES:

        generate_image(case)

    labels_file = (
        OUTPUT_DIR
        / "ground_truth.json"
    )

    labels_file.write_text(

        json.dumps(
            CASES,
            indent=4,
        ),

        encoding="utf-8",

    )

    print(
        "\nTotal synthetic images:",
        len(CASES),
    )

    print(
        "Ground truth saved:",
        labels_file,
    )


if __name__ == "__main__":

    main()