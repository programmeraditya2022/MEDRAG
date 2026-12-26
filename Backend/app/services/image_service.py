from io import BytesIO

import cv2
import numpy as np

from PIL import Image, ImageOps


MAX_FILE_SIZE = 10 * 1024 * 1024
MAX_IMAGE_PIXELS = 20_000_000
MAX_IMAGE_DIMENSION = 2000

ALLOWED_FORMATS = {
    "JPEG",
    "PNG",
    "WEBP"
}


def preprocess_image(image_bytes: bytes):

    if not image_bytes:

        raise ValueError("Empty image file")

    if len(image_bytes) > MAX_FILE_SIZE:

        raise ValueError(
            "Image exceeds the 10 MB size limit"
        )

    with Image.open(
        BytesIO(image_bytes)
    ) as source:

        if source.format not in ALLOWED_FORMATS:

            raise ValueError(
                "Unsupported image format"
            )

        width, height = source.size

        if width * height > MAX_IMAGE_PIXELS:

            raise ValueError(
                "Image resolution is too large"
            )

        image = ImageOps.exif_transpose(
            source
        ).convert("RGB")

        image.thumbnail(
            (
                MAX_IMAGE_DIMENSION,
                MAX_IMAGE_DIMENSION
            ),
            Image.Resampling.LANCZOS
        )

        rgb_image = np.array(image)

    bgr_image = cv2.cvtColor(
        rgb_image,
        cv2.COLOR_RGB2BGR
    )

    grayscale = cv2.cvtColor(
        bgr_image,
        cv2.COLOR_BGR2GRAY
    )

    blur_score = float(
        cv2.Laplacian(
            grayscale,
            cv2.CV_64F
        ).var()
    )

    denoised = cv2.GaussianBlur(
        grayscale,
        (3, 3),
        0
    )

    clahe = cv2.createCLAHE(
        clipLimit=2.0,
        tileGridSize=(8, 8)
    )

    enhanced = clahe.apply(denoised)

    processed_image = cv2.cvtColor(
        enhanced,
        cv2.COLOR_GRAY2BGR
    )

    metadata = {
        "original_width": width,
        "original_height": height,
        "processed_width": int(
            processed_image.shape[1]
        ),
        "processed_height": int(
            processed_image.shape[0]
        ),
        "blur_score": round(blur_score, 2)
    }

    return processed_image, metadata