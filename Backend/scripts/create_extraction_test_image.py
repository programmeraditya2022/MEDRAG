from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


BASE_DIR = Path(__file__).resolve().parents[1]

OUTPUT = (
    BASE_DIR
    / "data"
    / "test_images"
    / "extraction_test.png"
)

image = Image.new(
    "RGB",
    (1400, 1600),
    "white",
)

draw = ImageDraw.Draw(image)

font_path = "C:/Windows/Fonts/arial.ttf"

title_font = ImageFont.truetype(font_path, 46)

body_font = ImageFont.truetype(font_path, 36)

draw.text(
    (100, 60),
    "MEDRAG SYNTHETIC TEST",
    font=title_font,
    fill="black",
)

lines = [
    "NOT FOR MEDICAL USE",
    "Patient: Fictional Test Patient",
    "Rx",
    "Medicine: Demo Medicine A",
    "Strength: 500 mg",
    "Form: tablet",
    "Dose: 1 tablet",
    "Frequency: twice daily",
    "Duration: 5 days",
    "Route: oral",
    "Medicine: Demo Medicine B",
    "Strength: 250 mg/5 mL",
    "Form: suspension",
    "Frequency: BD",
    "NOT FOR MEDICAL USE",
]

y = 160

for line in lines:

    draw.text(
        (100, y),
        line,
        font=body_font,
        fill="black",
    )

    y += 85

OUTPUT.parent.mkdir(
    parents=True,
    exist_ok=True,
)

image.save(OUTPUT)

print(f"Test image created: {OUTPUT}")