from threading import Lock

from paddleocr import PaddleOCR


_ocr_engine = None

_ocr_lock = Lock()


def get_ocr_engine():

    global _ocr_engine

    if _ocr_engine is None:

        _ocr_engine = PaddleOCR(
            lang="en",
            device="cpu",

            enable_mkldnn=False,
            cpu_threads=8,

            use_doc_orientation_classify=False,

            use_doc_unwarping=False,

            use_textline_orientation=True
        )

    return _ocr_engine


def extract_text(image):

    regions = []

    with _ocr_lock:

        engine = get_ocr_engine()

        results = engine.predict(
            input=image
        )

        for result in results:

            result_data = result.json

            data = result_data.get(
                "res",
                result_data
            )

            texts = data.get(
                "rec_texts",
                []
            )

            scores = data.get(
                "rec_scores",
                []
            )

            polygons = data.get(
                "rec_polys",
                []
            )

            for text, score, polygon in zip(
                texts,
                scores,
                polygons,
                strict=True
            ):

                clean_text = str(text).strip()

                if not clean_text:

                    continue

                bounding_box = [
                    [
                        float(point[0]),
                        float(point[1])
                    ]
                    for point in polygon
                ]

                regions.append({
                    "text": clean_text,
                    "recognition_score": round(
                        float(score),
                        4
                    ),
                    "bounding_box": bounding_box
                })

    full_text = "\n".join(
        region["text"]
        for region in regions
    )

    mean_score = (
        sum(
            region["recognition_score"]
            for region in regions
        ) / len(regions)
        if regions
        else 0.0
    )

    return {
        "full_text": full_text,

        "mean_recognition_score": round(
            mean_score,
            4
        ),

        "region_count": len(regions),

        "regions": regions,

        "engine": "PaddleOCR"
    }