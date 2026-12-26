import argparse
import csv
import json
import time

from datetime import datetime
from pathlib import Path

import jiwer

from PIL import Image, ImageDraw, ImageFont

from sklearn.metrics import (
    precision_recall_fscore_support,
)

from app.core.database import SessionLocal

from app.services.extraction_service import (
    extract_medications,
    load_catalogue,
    stable_hash,
    EXTRACTOR_VERSION,
)

from app.services.image_service import (
    preprocess_image,
)


BASE_DIR = Path(__file__).resolve().parents[1]

IMAGE_DIR = (
    BASE_DIR
    / "data"
    / "prescription_evaluation"
)

OUTPUT_DIR = (
    BASE_DIR
    / "data"
    / "evaluation"
)

IMAGE_DIR.mkdir(
    parents=True,
    exist_ok=True,
)

OUTPUT_DIR.mkdir(
    parents=True,
    exist_ok=True,
)


FIELDS = [

    "medicine_name",
    "strength",
    "dosage",
    "frequency",
    "duration",

]


# Synthetic development fixtures only.
# These are not medical recommendations.

CASES = [

    (
        "01",
        "Demo Paracetamol 500 mg tablet",
        "1 tablet twice daily for 5 days",
        "Demo Paracetamol 500",
        "500 mg",
        "1 tablet",
        "twice daily",
        "5 days",
    ),

    (
        "02",
        "Demo Metformin 500 mg SR tablet",
        "1 tablet once daily for 7 days",
        "Demo Metformin 500",
        "500 mg",
        "1 tablet",
        "once daily",
        "7 days",
    ),

    (
        "03",
        "Demo Amlodipine 5 mg tablet",
        "1 tablet daily for 2 weeks",
        "Demo Amlodipine 5",
        "5 mg",
        "1 tablet",
        "daily",
        "2 weeks",
    ),

    (
        "04",
        "Demo Cetirizine 10 mg tablet",
        "1 tablet once daily for 3 days",
        "Demo Cetirizine 10",
        "10 mg",
        "1 tablet",
        "once daily",
        "3 days",
    ),

    (
        "05",
        "Demo Atorvastatin 20 mg tablet",
        "1 tablet once daily for 1 month",
        "Demo Atorvastatin 20",
        "20 mg",
        "1 tablet",
        "once daily",
        "1 month",
    ),

    (
        "06",
        "Demo Omeprazole 20 mg capsule",
        "1 capsule daily for 10 days",
        "Demo Omeprazole 20",
        "20 mg",
        "1 capsule",
        "daily",
        "10 days",
    ),

    (
        "07",
        "Paracetamol 500 mg tablet",
        "Take 1 tablet every 8 hours for 3 days",
        "Paracetamol",
        "500 mg",
        "1 tablet",
        "every 8 hours",
        "3 days",
    ),

    (
        "08",
        "Metformin 500 mg tablet",
        "Take 2 tablets twice daily for 7 days",
        "Metformin",
        "500 mg",
        "2 tablets",
        "twice daily",
        "7 days",
    ),

    (
        "09",
        "Cetirizine 10 mg tablet",
        "1 tablet at bedtime for 5 days",
        "Cetirizine",
        "10 mg",
        "1 tablet",
        "at bedtime",
        "5 days",
    ),

    (
        "10",
        "Omeprazole 20 mg capsule",
        "1 capsule every morning for 7 days",
        "Omeprazole",
        "20 mg",
        "1 capsule",
        "every morning",
        "7 days",
    ),

    (
        "11",
        "Paracetamol 250 mg/5 ml suspension",
        "Take 5 ml twice daily for 3 days",
        "Paracetamol",
        "250 mg/5 ml",
        "5 ml",
        "twice daily",
        "3 days",
    ),

    (
        "12",
        "Amlodipine 10 mg tablet",
        "1 tablet once daily for 2 months",
        "Amlodipine",
        "10 mg",
        "1 tablet",
        "once daily",
        "2 months",
    ),

]


def normalize(value):

    if isinstance(value, dict):

        if "raw" in value:

            value = value["raw"]

        elif "amount" in value:

            value = (
                f"{value['amount']} "
                f"{value['unit']}"
            )

        else:

            value = json.dumps(
                value,
                sort_keys=True,
            )

    return " ".join(
        str(value).casefold().split()
    )


def prepare_cases():

    cases = []

    for case in CASES:

        case_id = case[0]

        lines = [

            "MEDRAG SYNTHETIC TEST",

            "NOT FOR MEDICAL USE",

            "Rx",

            case[1],

            case[2],

        ]

        expected = {

            field: [value]

            for field, value in zip(
                FIELDS,
                case[3:],
                strict=True,
            )

        }

        cases.append({

            "case_id": case_id,

            "lines": lines,

            "expected": expected,

        })

    return cases


def generate_images():

    cases = prepare_cases()

    font = ImageFont.truetype(
        "C:/Windows/Fonts/arial.ttf",
        42,
    )

    for case in cases:

        image = Image.new(
            "RGB",
            (1600, 800),
            "white",
        )

        draw = ImageDraw.Draw(image)

        y = 75

        for line in case["lines"]:

            draw.text(

                (80, y),

                line,

                font=font,

                fill="black",

            )

            y += 105

        filename = (

            IMAGE_DIR

            / f"rx_{case['case_id']}.png"

        )

        image.save(filename)

        print(
            "Generated:",
            filename.name,
        )

    labels = (
        IMAGE_DIR
        / "ground_truth.json"
    )

    labels.write_text(

        json.dumps(
            cases,
            indent=4,
        ),

        encoding="utf-8",

    )

    print(
        "\nTotal prescriptions:",
        len(cases),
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

            combined = (
                expected_values
                | predicted_values
            )

            for value in sorted(combined):

                actual.append(
                    int(value in expected_values)
                )

                predicted.append(
                    int(value in predicted_values)
                )

        precision, recall, f1, _ = (
            precision_recall_fscore_support(

                actual,

                predicted,

                average="binary",

                zero_division=0,

            )
        )

        tp = sum(

            a == 1 and p == 1

            for a, p in zip(
                actual,
                predicted,
                strict=True,
            )

        )

        fp = sum(

            a == 0 and p == 1

            for a, p in zip(
                actual,
                predicted,
                strict=True,
            )

        )

        fn = sum(

            a == 1 and p == 0

            for a, p in zip(
                actual,
                predicted,
                strict=True,
            )

        )

        metrics[field] = {

            "precision": float(precision),

            "recall": float(recall),

            "f1": float(f1),

            "tp": tp,

            "fp": fp,

            "fn": fn,

            "support": sum(actual),

        }

    metrics["macro_average"] = {

        metric: sum(

            metrics[field][metric]

            for field in FIELDS

        ) / len(FIELDS)

        for metric in [

            "precision",

            "recall",

            "f1",

        ]

    }

    return metrics


def evaluate(mode):

    labels_file = (
        IMAGE_DIR
        / "ground_truth.json"
    )

    if not labels_file.exists():

        raise FileNotFoundError(
            "Generate prescription images first."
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

    if (

        len(catalogue) != 11

        or any(

            product.get("source") != "DEMO"

            for product in catalogue

        )

    ):

        raise RuntimeError(
            "Expected the original DEMO catalogue."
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

            f"Processing {index}/{len(cases)}",

            flush=True,

        )

        reference = "\n".join(
            case["lines"]
        )

        started = time.perf_counter()

        if mode == "ocr":

            image_path = (

                IMAGE_DIR

                / f"rx_{case['case_id']}.png"

            )

            processed, _ = preprocess_image(
                image_path.read_bytes()
            )

            ocr_result = extract_text(
                processed
            )

            recognized = ocr_result[
                "full_text"
            ]

            references.append(
                normalize(reference)
            )

            hypotheses.append(
                normalize(recognized)
            )

        else:

            recognized = reference

            ocr_result = {

                "regions": [],

            }

        extraction = extract_medications(

            ocr_text=recognized,

            ocr_results=ocr_result,

            catalogue=catalogue,

        )

        elapsed = (
            time.perf_counter() - started
        )

        items = extraction["items"]

        predictions = {

            field: [

                observation["value"]

                for item in items

                for observation in item[
                    "fields"
                ][field]

            ]

            for field in FIELDS

        }

        incorrect_fields = []

        for field in FIELDS:

            expected_values = {

                normalize(value)

                for value in case[
                    "expected"
                ][field]

            }

            predicted_values = {

                normalize(value)

                for value in predictions[field]

            }

            if expected_values != predicted_values:

                incorrect_fields.append(field)

        records.append({

            "case_id": case["case_id"],

            "reference_text": reference,

            "recognized_text": recognized,

            "expected": case["expected"],

            "predicted": predictions,

            "incorrect_fields": incorrect_fields,

            "item_count": len(items),

            "issues": [

                item["issues"]

                for item in items

            ],

            "unassigned_rows": extraction[
                "unassigned_rows"
            ],

            "processing_seconds": elapsed,

        })

    metrics = calculate_metrics(records)

    report = {

        "evaluation_scope": (
            "Synthetic single-medication "
            "prescription development evaluation"
        ),

        "mode": mode,

        "extractor_version": EXTRACTOR_VERSION,

        "catalogue_hash": stable_hash(catalogue),

        "dataset_hash": stable_hash(cases),

        "number_of_cases": len(records),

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
        "%Y%m%d_%H%M%S"
    )

    json_path = (

        OUTPUT_DIR

        / f"prescription_{mode}_{timestamp}.json"

    )

    csv_path = (

        OUTPUT_DIR

        / f"prescription_{mode}_{timestamp}.csv"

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

            "Attribute",

            "Precision (%)",

            "Recall (%)",

            "F1 (%)",

            "TP",

            "FP",

            "FN",

        ])

        for field, values in metrics.items():

            writer.writerow([

                field,

                round(values["precision"] * 100, 2),

                round(values["recall"] * 100, 2),

                round(values["f1"] * 100, 2),

                values.get("tp", ""),

                values.get("fp", ""),

                values.get("fn", ""),

            ])

    print("\nPRESCRIPTION EVALUATION RESULTS\n")

    for field, values in metrics.items():

        print(
            f"{field}: "
            f"P={values['precision']*100:.2f}% "
            f"R={values['recall']*100:.2f}% "
            f"F1={values['f1']*100:.2f}%"
        )

    if mode == "ocr":

        print(
            f"\nCER: {report['cer']*100:.2f}%"
        )

        print(
            f"WER: {report['wer']*100:.2f}%"
        )

    print("\nINCORRECT OR INCOMPLETE CASES")

    for record in records:

        if (

            record["incorrect_fields"]

            or record["item_count"] != 1

        ):

            print(

                record["case_id"],

                record["incorrect_fields"],

                "Items:",

                record["item_count"],

            )

    print("\nJSON:", json_path)

    print("CSV:", csv_path)


if __name__ == "__main__":

    parser = argparse.ArgumentParser()

    parser.add_argument(

        "--mode",

        choices=[
            "generate",
            "text",
            "ocr",
        ],

        required=True,

    )

    args = parser.parse_args()

    if args.mode == "generate":

        generate_images()

    else:

        evaluate(args.mode)