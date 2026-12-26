from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


BASE_DIR = Path(__file__).resolve().parents[1]

OUTPUT_FILE = (
    BASE_DIR
    / "data"
    / "test_images"
    / "sample_prescription.png"
)


image = Image.new(
    "RGB",
    (1200, 1500),
    "white"
)

draw = ImageDraw.Draw(image)

font_path = Path(
    "C:/Windows/Fonts/arial.ttf"
)

title_font = ImageFont.truetype(
    str(font_path),
    55
)

body_font = ImageFont.truetype(
    str(font_path),
    38
)

draw.text(
    (100, 80),
    "MEDRAG DEMO PRESCRIPTION",
    fill="black",
    font=title_font
)

draw.line(
    (100, 170, 1100, 170),
    fill="black",
    width=3
)

lines = [
    "SYNTHETIC TEST DOCUMENT",
    "",
    "Patient: Test Patient",
    "Date: 25/12/2026",
    "",
    "Rx",
    "",
    "Demo Medicine A",
    "Strength: 500 mg",
    "",
    "Demo Medicine B",
    "Strength: 10 mg",
    "",
    "NOT FOR MEDICAL USE"
]

y = 220

for line in lines:

    draw.text(
        (100, y),
        line,
        fill="black",
        font=body_font
    )

    y += 75

OUTPUT_FILE.parent.mkdir(
    parents=True,
    exist_ok=True
)

image.save(OUTPUT_FILE)

print(
    f"Test image created: {OUTPUT_FILE}"
)