import csv
import json

from datetime import datetime
from pathlib import Path

from sklearn.metrics import confusion_matrix

from app.services.verification_service import (
    compare_attributes,
    VERSION,
)

from app.utils.medication_normalization import (
    extract_strengths,
)


ROOT = Path(__file__).resolve().parents[1]

OUTPUT = ROOT / "data" / "evaluation"

OUTPUT.mkdir(
    parents=True,
    exist_ok=True,
)


PRODUCTS = [

    ("Paracetamol", "500 mg", "tablet"),
    ("Paracetamol", "650 mg", "tablet"),
    ("Metformin", "500 mg", "tablet"),
    ("Amlodipine", "5 mg", "tablet"),
    ("Amlodipine", "10 mg", "tablet"),
    ("Atorvastatin", "10 mg", "tablet"),
    ("Atorvastatin", "20 mg", "tablet"),
    ("Cetirizine", "10 mg", "tablet"),
    ("Pantoprazole", "40 mg", "tablet"),
    ("Omeprazole", "20 mg", "capsule"),

]


def strength(text):

    values, issues = extract_strengths(text)

    if issues or len(values) != 1:

        raise ValueError(text)

    return values


def make_pair(name, amount, form, release):

    return {

        "rx_ingredients": [name],

        "package_ingredients": [name],

        "rx_strengths": strength(amount),

        "package_strengths": strength(amount),

        "rx_forms": [form],

        "package_forms": [form],

        "rx_release": [release],

        "package_release": [release],

    }


def generate_cases():

    cases = []

    releases = ["IR", "SR", "ER", "CR", "DR"]

    for index, product in enumerate(PRODUCTS):

        name, amount, form = product

        for variant, release in enumerate(releases):

            matching = make_pair(
                name,
                amount,
                form,
                release,
            )

            cases.append({

                "case_id": f"M_{index}_{variant}",

                "expected": "match",

                "input": matching,

            })

            mismatch = make_pair(
                name,
                amount,
                form,
                release,
            )

            if variant == 0:

                mismatch["package_strengths"] = (
                    strength("125 mg")
                )

            elif variant == 1:

                mismatch["package_ingredients"] = [
                    "Metformin"
                    if name != "Metformin"
                    else "Paracetamol"
                ]

            elif variant == 2:

                mismatch["package_forms"] = [
                    "capsule"
                    if form == "tablet"
                    else "tablet"
                ]

            elif variant == 3:

                mismatch["package_release"] = [
                    "SR"
                ]

            else:

                mismatch["package_strengths"] = (
                    strength("250 mg")
                )

            cases.append({

                "case_id": f"X_{index}_{variant}",

                "expected": "mismatch",

                "input": mismatch,

            })

        uncertain = make_pair(
            name,
            amount,
            form,
            "IR",
        )

        uncertain["package_strengths"] = []

        cases.append({

            "case_id": f"U_{index}",

            "expected": "inconclusive",

            "input": uncertain,

        })

    return cases


def divide(a, b):

    return a / b if b else None


def main():

    cases = generate_cases()

    records = []

    for case in cases:

        result = compare_attributes(
            **case["input"]
        )

        records.append({

            **case,

            "predicted": result["result"],

            "issues": result["issues"],

        })

    binary = [

        record

        for record in records

        if record["expected"] != "inconclusive"

    ]

    decided = [

        record

        for record in binary

        if record["predicted"] != "inconclusive"

    ]

    y_true = [

        int(record["expected"] == "match")

        for record in decided

    ]

    y_pred = [

        int(record["predicted"] == "match")

        for record in decided

    ]

    tn, fp, fn, tp = [

        int(value)

        for value in confusion_matrix(

            y_true,

            y_pred,

            labels=[0, 1],

        ).ravel()

    ]

    uncertain = [

        record

        for record in records

        if record["expected"] == "inconclusive"

    ]

    metrics = {

        "binary_cases": len(binary),

        "decided_cases": len(decided),

        "inconclusive_predictions_on_binary_cases": (
            len(binary) - len(decided)
        ),

        "tp": tp,

        "tn": tn,

        "fp": fp,

        "fn": fn,

        "coverage": divide(
            len(decided),
            len(binary),
        ),

        "decided_accuracy": divide(
            tp + tn,
            len(decided),
        ),

        "all_binary_case_success": divide(
            tp + tn,
            len(binary),
        ),

        "precision": divide(
            tp,
            tp + fp,
        ),

        "recall_decided": divide(
            tp,
            tp + fn,
        ),

        "f1_decided": divide(
            2 * tp,
            2 * tp + fp + fn,
        ),

        "false_acceptance_rate": divide(

            fp,

            sum(
                record["expected"] == "mismatch"
                for record in binary
            ),

        ),

        "inconclusive_case_success": divide(

            sum(

                record["predicted"] == "inconclusive"

                for record in uncertain

            ),

            len(uncertain),

        ),

    }

    report = {

        "scope": (
            "Synthetic structured rule tests only"
        ),

        "version": VERSION,

        "metrics": metrics,

        "records": records,

    }

    timestamp = datetime.now().strftime(
        "%Y%m%d_%H%M%S"
    )

    json_path = OUTPUT / (
        f"verification_{timestamp}.json"
    )

    csv_path = OUTPUT / (
        f"verification_{timestamp}.csv"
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
            "Metric",
            "Value",
        ])

        writer.writerows(
            metrics.items()
        )

    print(
        json.dumps(
            metrics,
            indent=4,
        )
    )

    print("\nJSON:", json_path)

    print("CSV:", csv_path)


if __name__ == "__main__":

    main()