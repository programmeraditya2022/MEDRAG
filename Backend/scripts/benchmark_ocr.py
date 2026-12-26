import argparse
import json
import statistics
import subprocess
import sys
import time

from datetime import datetime
from pathlib import Path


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


def run_benchmark(threads, output_file):

    import psutil
    import jiwer

    from paddleocr import PaddleOCR

    from app.services import ocr_service

    from app.services.image_service import (
        preprocess_image,
    )

    print(
        f"\nTesting {threads} CPU threads",
        flush=True,
    )

    available_ram = round(
        psutil.virtual_memory().available
        / 1024 ** 3,
        2,
    )

    labels = json.loads(
        (
            IMAGE_DIR / "ground_truth.json"
        ).read_text(
            encoding="utf-8"
        )
    )

    references = {

        case["id"]: " ".join(
            case["lines"]
        )

        for case in labels

    }

    started = time.perf_counter()

    engine = PaddleOCR(

        lang="en",

        device="cpu",

        enable_mkldnn=False,

        cpu_threads=threads,

        use_doc_orientation_classify=False,

        use_doc_unwarping=False,

        use_textline_orientation=True,

    )

    initialization = (
        time.perf_counter() - started
    )

    # Temporary benchmark process only.
    ocr_service._ocr_engine = engine

    cases = [

        "01_paracetamol_500",

        "01_paracetamol_500",

        "05_omeprazole",

        "06_combination",

    ]

    records = []

    for index, case_id in enumerate(
        cases,
        start=1,
    ):

        print(
            f"Processing {index}/{len(cases)}",
            flush=True,
        )

        image_path = (
            IMAGE_DIR / f"{case_id}.png"
        )

        image, _ = preprocess_image(
            image_path.read_bytes()
        )

        started = time.perf_counter()

        result = ocr_service.extract_text(
            image
        )

        elapsed = (
            time.perf_counter() - started
        )

        reference = " ".join(
            references[case_id]
            .casefold()
            .split()
        )

        prediction = " ".join(
            result["full_text"]
            .casefold()
            .split()
        )

        record = {

            "case_id": case_id,

            "run": index,

            "seconds": elapsed,

            "reference": reference,

            "prediction": prediction,

            "cer": jiwer.cer(
                reference,
                prediction,
            ),

            "wer": jiwer.wer(
                reference,
                prediction,
            ),

            "confidence": result[
                "mean_recognition_score"
            ],

            "memory_mb": round(
                psutil.Process()
                .memory_info().rss
                / 1024 ** 2,
                2,
            ),

        }

        records.append(record)

        print(
            f"Time: {elapsed:.2f} seconds",
            flush=True,
        )

    warm_records = records[1:]

    report = {

        "cpu_threads": threads,

        "available_ram_gb": available_ram,

        "initialization_seconds": initialization,

        "first_inference_seconds": (
            records[0]["seconds"]
        ),

        "warm_average_seconds": (
            statistics.mean(
                item["seconds"]
                for item in warm_records
            )
        ),

        "warm_median_seconds": (
            statistics.median(
                item["seconds"]
                for item in warm_records
            )
        ),

        "cer": jiwer.cer(

            [
                item["reference"]
                for item in warm_records
            ],

            [
                item["prediction"]
                for item in warm_records
            ],

        ),

        "wer": jiwer.wer(

            [
                item["reference"]
                for item in warm_records
            ],

            [
                item["prediction"]
                for item in warm_records
            ],

        ),

        "records": records,

    }

    Path(output_file).write_text(

        json.dumps(
            report,
            indent=4,
        ),

        encoding="utf-8",

    )


def main():

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--threads",
        type=int,
    )

    parser.add_argument(
        "--output",
    )

    arguments = parser.parse_args()

    if arguments.threads:

        run_benchmark(
            arguments.threads,
            arguments.output,
        )

        return

    timestamp = datetime.now().strftime(
        "%Y%m%d_%H%M%S"
    )

    reports = []

    for threads in [4, 2, 8]:

        output_file = (

            OUTPUT_DIR

            / f"ocr_{threads}threads_{timestamp}.json"

        )

        subprocess.run(

            [

                sys.executable,

                "-m",

                "scripts.benchmark_ocr",

                "--threads",

                str(threads),

                "--output",

                str(output_file),

            ],

            cwd=BASE_DIR,

            check=True,

        )

        report = json.loads(
            output_file.read_text(
                encoding="utf-8"
            )
        )

        reports.append(report)

    combined_file = (

        OUTPUT_DIR

        / f"ocr_benchmark_{timestamp}.json"

    )

    combined_file.write_text(

        json.dumps(
            reports,
            indent=4,
        ),

        encoding="utf-8",

    )

    print("\nBENCHMARK RESULTS\n")

    for report in reports:

        print(
            "Threads:",
            report["cpu_threads"],
        )

        print(
            "Average:",
            round(
                report["warm_average_seconds"],
                2,
            ),
            "seconds",
        )

        print(
            "Median:",
            round(
                report["warm_median_seconds"],
                2,
            ),
            "seconds",
        )

        print(
            "CER:",
            round(
                report["cer"] * 100,
                2,
            ),
            "%",
        )

        print(
            "WER:",
            round(
                report["wer"] * 100,
                2,
            ),
            "%",
        )

        print("-" * 40)

    print(
        "\nCombined report:",
        combined_file,
    )


if __name__ == "__main__":

    main()