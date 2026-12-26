import argparse
import csv
import json

from datetime import datetime, timezone

from pathlib import Path

from time import perf_counter

import jiwer

from sklearn.metrics import (
    precision_recall_fscore_support,
)

from app.core.database import SessionLocal

from app.services.image_service import (
    preprocess_image,
)

from app.services.extraction_service import (
    load_catalogue,
    stable_hash,
)

from app.services.packaging_service import (
    extract_packaging_information,
    RECOGNIZER_VERSION,
)


BASE_DIR = Path(
    __file__
).resolve().parents[1]


IMAGE_DIR = (
    BASE_DIR
    / "data"
    / "packaging_test_images"
)


OUTPUT_DIR = (
    BASE_DIR
    / "data"
    / "evaluation"
)


OUTPUT_DIR.mkdir(
    parents=True,
    exist_ok=True,
)


FIELDS = [

    "brand_name",

    "active_ingredients",

    "strength",

    "dosage_form",

    "release_formulation",

]


def normalize(value):

    if isinstance(value, dict):

        value = value.get(
            "raw",
            "",
        )

    return " ".join(
        str(value).casefold().split()
    )


def calculate_metrics(records):

    metrics = {}

    for field in FIELDS:

        actual = []

        predicted = []

        for record in records:

            expected_values = {

                normalize(value)

                for value in record[
                    "expected"
                ][field]

            }

            predicted_values = {

                normalize(value)

                for value in record[
                    "predicted"
                ][field]

            }

            all_values = (
                expected_values
                | predicted_values
            )

            for value in sorted(all_values):

                actual.append(
                    int(
                        value in expected_values
                    )
                )

                predicted.append(
                    int(
                        value in predicted_values
                    )
                )

        if not actual:

            metrics[field] = {

                "precision": None,

                "recall": None,

                "f1": None,

                "support": 0,

            }

            continue

        precision, recall, f1, _ = (
            precision_recall_fscore_support(

                actual,

                predicted,

                average="binary",

                zero_division=0,

            )
        )

        metrics[field] = {

            "precision": float(precision),

            "recall": float(recall),

            "f1": float(f1),

            "support": sum(actual),

        }

    metrics["macro_average"] = {}

    for metric in [
        "precision",
        "recall",
        "f1",
    ]:

        available = [

            metrics[field][metric]

            for field in FIELDS

            if metrics[field][metric]
            is not None

        ]

        metrics["macro_average"][metric] = (

            sum(available) / len(available)

            if available

            else None

        )

    return metrics


def main(mode):

    labels_file = (
        IMAGE_DIR
        / "ground_truth.json"
    )

    if not labels_file.exists():

        raise FileNotFoundError(
            "Generate packaging test images first"
        )

    cases = json.loads(
        labels_file.read_text(
            encoding="utf-8"
        )
    )

    with SessionLocal() as db:

        catalogue = load_catalogue(

            db,

            include_unverified=True,

        )

    if not catalogue:

        raise RuntimeError(
            "Medicine catalogue is empty"
        )

    if (
        len(catalogue) != 11
        or any(
            item.get("source") != "DEMO"
            for item in catalogue
        )
    ):

        raise RuntimeError(
            "Use the original 11-product "
            "DEMO catalogue for this evaluation"
        )

    if mode == "ocr":

        from app.services.ocr_service import (
            extract_text,
        )

    records = []

    references = []

    hypotheses = []

    for index, case in enumerate(
        cases,
        start=1,
    ):

        print(

            f"Processing {index}/{len(cases)}:",

            case["id"],

        )

        reference_text = "\n".join(
            case["lines"]
        )

        started = perf_counter()

        if mode == "ocr":

            image_path = (
                IMAGE_DIR
                / f"{case['id']}.png"
            )

            image_bytes = (
                image_path.read_bytes()
            )

            processed_image, _ = (
                preprocess_image(
                    image_bytes
                )
            )

            ocr_result = extract_text(
                processed_image
            )

            recognized_text = ocr_result[
                "full_text"
            ]

            references.append(
                normalize(reference_text)
            )

            hypotheses.append(
                normalize(recognized_text)
            )

        else:

            recognized_text = reference_text

            ocr_result = {

                "regions": [],

            }

        result = (
            extract_packaging_information(

                ocr_text=recognized_text,

                ocr_results=ocr_result,

                catalogue=catalogue,

            )
        )

        elapsed = (
            perf_counter() - started
        )

        observations = result[
            "extracted_information"
        ]["observations"]

        expected = {}

        predicted = {}

        for field in FIELDS:

            expected[field] = case[field]

            predicted[field] = [

                item["value"]

                for item in observations[field]

            ]

        records.append({

            "case_id": case["id"],

            "reference_text": reference_text,

            "recognized_text": (
                recognized_text
            ),

            "expected": expected,

            "predicted": predicted,

            "uncertainty_flags": (
                result["uncertainty_flags"]
            ),

            "processing_seconds": elapsed,

        })

    metrics = calculate_metrics(
        records
    )

    report = {

        "evaluation_scope": (
            "Synthetic development evaluation"
        ),

        "mode": mode,

        "timestamp": datetime.now(
            timezone.utc
        ).isoformat(),

        "number_of_cases": len(records),

        "recognizer_version": (
            RECOGNIZER_VERSION
        ),

        "catalogue_hash": stable_hash(
            catalogue
        ),

        "metrics": metrics,

        "average_processing_seconds": (

            sum(
                record["processing_seconds"]
                for record in records
            ) / len(records)

        ),

        "records": records,

    }

    if mode == "ocr":

        report["cer"] = jiwer.cer(
            references,
            hypotheses,
        )

        report["wer"] = jiwer.wer(
            references,
            hypotheses,
        )

    timestamp = datetime.now().strftime(
        "%Y%m%d_%H%M%S_%f"
    )

    json_path = (
        OUTPUT_DIR
        / f"packaging_{mode}_{timestamp}.json"
    )

    csv_path = (
        OUTPUT_DIR
        / f"packaging_{mode}_{timestamp}.csv"
    )

    json_path.write_text(

        json.dumps(
            report,
            indent=4,
        ),

        encoding="utf-8",

    )

    with csv_path.open(

        "w",

        newline="",

        encoding="utf-8",

    ) as file:

        writer = csv.writer(file)

        writer.writerow([

            "Field",

            "Precision (%)",

            "Recall (%)",

            "F1 (%)",

            "Support",

        ])

        for field, values in metrics.items():

            row = [field]

            for metric in [
                "precision",
                "recall",
                "f1",
            ]:

                value = values[metric]

                row.append(

                    round(value * 100, 2)

                    if value is not None

                    else "N/A"

                )

            row.append(
                values.get("support", "")
            )

            writer.writerow(row)

    print("\nEVALUATION RESULTS\n")

    for field, values in metrics.items():

        print(field)

        for metric in [
            "precision",
            "recall",
            "f1",
        ]:

            value = values[metric]

            if value is not None:

                print(
                    f"  {metric}: "
                    f"{value * 100:.2f}%"
                )

            else:

                print(
                    f"  {metric}: N/A"
                )

    if mode == "ocr":

        print(
            f"\nCER: {report['cer'] * 100:.2f}%"
        )

        print(
            f"WER: {report['wer'] * 100:.2f}%"
        )

    print(
        "\nAverage processing time:",

        round(
            report[
                "average_processing_seconds"
            ],
            4,
        ),

        "seconds",

    )

    print("\nJSON:", json_path)

    print("CSV:", csv_path)


if __name__ == "__main__":

    parser = argparse.ArgumentParser()

    parser.add_argument(

        "--mode",

        choices=["text", "ocr"],

        required=True,

    )

    arguments = parser.parse_args()

    main(arguments.mode)