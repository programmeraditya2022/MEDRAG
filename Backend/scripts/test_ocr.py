import json

from pathlib import Path

import cv2

from app.services.image_service import (
    preprocess_image
)

from app.services.ocr_service import (
    extract_text
)


BASE_DIR = Path(__file__).resolve().parents[1]

IMAGE_PATH = (
    BASE_DIR
    / "data"
    / "test_images"
    / "sample_prescription.png"
)


def main():

    image_bytes = IMAGE_PATH.read_bytes()

    processed_image, metadata = (
        preprocess_image(image_bytes)
    )

    processed_path = (
        IMAGE_PATH.parent
        / "processed_prescription.png"
    )

    cv2.imwrite(
        str(processed_path),
        processed_image
    )

    print("Image preprocessing successful")

    print(
        json.dumps(
            metadata,
            indent=2
        )
    )

    print("Starting OCR extraction...")

    result = extract_text(
        processed_image
    )

    print("\nExtracted text:\n")

    print(result["full_text"])

    print(
        "\nMean recognition score:",
        result["mean_recognition_score"]
    )

    print(
        "Detected regions:",
        result["region_count"]
    )

    output_path = (
        IMAGE_PATH.parent
        / "ocr_result.json"
    )

    output_path.write_text(
        json.dumps(
            result,
            indent=2,
            ensure_ascii=False
        ),
        encoding="utf-8"
    )

    print(
        f"\nOCR results saved: {output_path}"
    )


if __name__ == "__main__":

    main()