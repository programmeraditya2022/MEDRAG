import json
import os
import platform
import statistics
import threading
import time

from datetime import datetime
from pathlib import Path

import psutil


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


def memory_mb():

    process = psutil.Process(
        os.getpid()
    )

    return round(
        process.memory_info().rss
        / (1024 ** 2),
        2,
    )


class ResourceMonitor:

    def __init__(self):

        self.stop_event = threading.Event()

        self.memory_samples = []

        self.cpu_samples = []

        self.thread = threading.Thread(
            target=self.monitor,
            daemon=True,
        )

    def monitor(self):

        process = psutil.Process(
            os.getpid()
        )

        process.cpu_percent(None)

        while not self.stop_event.wait(0.5):

            try:

                self.memory_samples.append(
                    memory_mb()
                )

                self.cpu_samples.append(

                    process.cpu_percent(None)
                    / (psutil.cpu_count() or 1)

                )

            except psutil.Error:

                break

    def start(self):

        self.thread.start()

    def stop(self):

        self.stop_event.set()

        self.thread.join()

    def results(self):

        return {

            "peak_memory_mb": max(

                self.memory_samples
                or [memory_mb()]

            ),

            "average_process_cpu_percent": (

                round(
                    statistics.mean(
                        self.cpu_samples
                    ),
                    2,
                )

                if self.cpu_samples

                else None

            ),

        }


def main():

    print("\nMEDRAG OCR PERFORMANCE PROFILING")

    print(
        "Keep Uvicorn stopped during testing."
    )

    monitor = ResourceMonitor()

    monitor.start()

    try:

        hardware = {

            "processor": platform.processor(),

            "physical_cores": psutil.cpu_count(
                logical=False
            ),

            "logical_cores": psutil.cpu_count(
                logical=True
            ),

            "total_ram_gb": round(

                psutil.virtual_memory().total
                / (1024 ** 3),

                2,

            ),

            "available_ram_gb": round(

                psutil.virtual_memory().available
                / (1024 ** 3),

                2,

            ),

            "python_version": (
                platform.python_version()
            ),

        }

        print(
            "\nHardware:",
            json.dumps(
                hardware,
                indent=4,
            ),
        )

        print("\nImporting OCR dependencies...")

        started = time.perf_counter()

        import paddle

        from app.services.image_service import (
            preprocess_image,
        )

        from app.services.ocr_service import (
            get_ocr_engine,
            extract_text,
        )

        from app.services.packaging_service import (
            extract_packaging_information,
        )

        from app.services.extraction_service import (
            load_catalogue,
        )

        from app.core.database import (
            SessionLocal,
        )

        import_seconds = (
            time.perf_counter() - started
        )

        print(
            "Dependency import:",
            round(import_seconds, 3),
            "seconds",
        )

        print("\nLoading catalogue...")

        started = time.perf_counter()

        with SessionLocal() as db:

            catalogue = load_catalogue(

                db,

                include_unverified=True,

            )

        catalogue_seconds = (
            time.perf_counter() - started
        )

        print(
            "Catalogue loading:",
            round(catalogue_seconds, 3),
            "seconds",
        )

        print("\nInitializing PaddleOCR...")

        started = time.perf_counter()

        engine = get_ocr_engine()

        initialization_seconds = (
            time.perf_counter() - started
        )

        print(
            "Model initialization:",
            round(initialization_seconds, 3),
            "seconds",
        )

        print(
            "Memory after initialization:",
            memory_mb(),
            "MB",
        )

        test_images = [

            "01_paracetamol_500.png",

            "01_paracetamol_500.png",

            "05_omeprazole.png",

        ]

        records = []

        for index, filename in enumerate(
            test_images,
            start=1,
        ):

            print(
                f"\nProcessing {index}/3:",
                filename,
                flush=True,
            )

            image_path = IMAGE_DIR / filename

            if not image_path.exists():

                raise FileNotFoundError(
                    image_path
                )

            overall_start = time.perf_counter()

            started = time.perf_counter()

            image_bytes = (
                image_path.read_bytes()
            )

            reading_seconds = (
                time.perf_counter() - started
            )

            started = time.perf_counter()

            image, metadata = preprocess_image(
                image_bytes
            )

            preprocessing_seconds = (
                time.perf_counter() - started
            )

            print(
                "Preprocessing:",
                round(preprocessing_seconds, 3),
                "seconds",
                flush=True,
            )

            print(
                "Running OCR inference...",
                flush=True,
            )

            started = time.perf_counter()

            ocr = extract_text(image)

            inference_seconds = (
                time.perf_counter() - started
            )

            started = time.perf_counter()

            result = extract_packaging_information(

                ocr_text=ocr["full_text"],

                ocr_results=ocr,

                catalogue=catalogue,

            )

            extraction_seconds = (
                time.perf_counter() - started
            )

            total_seconds = (
                time.perf_counter() - overall_start
            )

            record = {

                "run": index,

                "filename": filename,

                "reading_seconds": reading_seconds,

                "preprocessing_seconds": (
                    preprocessing_seconds
                ),

                "ocr_inference_seconds": (
                    inference_seconds
                ),

                "attribute_extraction_seconds": (
                    extraction_seconds
                ),

                "total_seconds": total_seconds,

                "memory_mb": memory_mb(),

                "recognized_regions": (
                    ocr["region_count"]
                ),

                "mean_confidence": (
                    ocr["mean_recognition_score"]
                ),

                "recognized_text": (
                    ocr["full_text"]
                ),

                "processed_width": (
                    metadata["processed_width"]
                ),

                "processed_height": (
                    metadata["processed_height"]
                ),

                "uncertainty_flags": (
                    result["uncertainty_flags"]
                ),

                "same_engine_instance": (
                    engine is get_ocr_engine()
                ),

            }

            records.append(record)

            print(
                "OCR inference:",
                round(inference_seconds, 3),
                "seconds",
            )

            print(
                "Attribute extraction:",
                round(extraction_seconds, 4),
                "seconds",
            )

            print(
                "Total processing:",
                round(total_seconds, 3),
                "seconds",
            )

            print(
                "Memory:",
                memory_mb(),
                "MB",
            )

    finally:

        monitor.stop()

    report = {

        "hardware": hardware,

        "paddle_version": paddle.__version__,

        "cuda_available": (
            paddle.device.is_compiled_with_cuda()
        ),

        "current_device": (
            paddle.device.get_device()
        ),

        "import_seconds": import_seconds,

        "catalogue_seconds": catalogue_seconds,

        "initialization_seconds": (
            initialization_seconds
        ),

        "first_inference_seconds": (
            records[0]["ocr_inference_seconds"]
        ),

        "warm_inference_average_seconds": (

            statistics.mean(

                record["ocr_inference_seconds"]

                for record in records[1:]

            )

        ),

        "resources": monitor.results(),

        "records": records,

    }

    timestamp = datetime.now().strftime(
        "%Y%m%d_%H%M%S"
    )

    output_file = (

        OUTPUT_DIR
        / f"ocr_profile_{timestamp}.json"

    )

    output_file.write_text(

        json.dumps(
            report,
            indent=4,
        ),

        encoding="utf-8",

    )

    print("\nFINAL PERFORMANCE SUMMARY")

    print(
        json.dumps(

            {

                key: value

                for key, value in report.items()

                if key != "records"

            },

            indent=4,

        )
    )

    print(
        "\nProfile saved:",
        output_file,
    )


if __name__ == "__main__":

    main()