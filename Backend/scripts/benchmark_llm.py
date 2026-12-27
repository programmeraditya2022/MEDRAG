import json
import statistics
import time

from datetime import datetime, timezone
from pathlib import Path
from getpass import getpass

import httpx

from app.core.config import settings


BASE = "http://127.0.0.1:8023/api/v1"

OLLAMA = "http://127.0.0.1:11434"

CASES = [
    {
        "language": "en",
        "task": "greeting",
    },
    {
        "language": "hi",
        "task": "greeting",
    },
    {
        "language": "en",
        "task": "translation",
    },
    {
        "language": "hi",
        "task": "translation",
    },
    {
        "language": "en",
        "task": "instruction_following",
    },
    {
        "language": "hi",
        "task": "instruction_following",
    },
]


def get_runtime_info(client):
    response = client.get(
        OLLAMA + "/api/ps"
    )

    response.raise_for_status()

    return [
        {
            "model": model.get("name"),
            "size_bytes": model.get("size"),
            "vram_bytes": model.get("size_vram"),
            "digest": model.get("digest"),
        }
        for model in response.json().get("models", [])
    ]


def average(records, field):
    values = [
        row[field]
        for row in records
        if isinstance(row.get(field), (int, float))
    ]

    return (
        round(statistics.mean(values), 3)
        if values
        else None
    )


def main():
    if settings.DB_NAME != "medrag_phase11_test":
        raise SystemExit(
            "Use the isolated testing database"
        )

    email = "phase11test@example.com"

    password = getpass(
        "Enter Phase 11 synthetic account password: "
    )

    records = []

    with httpx.Client(
        timeout=180.0,
        trust_env=False,
    ) as client:

        login = client.post(
            BASE + "/auth/login",
            data={
                "username": email,
                "password": password,
            },
        )

        login.raise_for_status()

        headers = {
            "Authorization": (
                "Bearer "
                + login.json()["access_token"]
            )
        }

        status_response = client.get(
            BASE + "/llm/status",
            headers=headers,
        )

        status_response.raise_for_status()

        model_status = status_response.json()

        if not model_status.get("installed"):
            raise SystemExit(
                "Required Ollama model unavailable"
            )

        print("Model:", model_status["model"])

        print(
            "Already loaded:",
            model_status.get("loaded"),
        )

        print("\nStarting local inference benchmark")

        for index, case in enumerate(CASES, start=1):
            print(
                f"\nCase {index}/{len(CASES)}",
                case["language"],
                case["task"],
            )

            start = time.perf_counter()

            try:
                response = client.post(
                    BASE + "/llm/diagnostic",
                    headers=headers,
                    json=case,
                )

                elapsed = round(
                    (time.perf_counter() - start) * 1000,
                    3,
                )

                response.raise_for_status()

                data = response.json()

                if data.get("model") != "qwen3:4b":
                    raise ValueError(
                        "Unexpected model"
                    )

                if data.get("clinical_use_allowed") is not False:
                    raise ValueError(
                        "Clinical restriction missing"
                    )

                answer = data.get("response")

                if not isinstance(answer, str) or not answer.strip():
                    raise ValueError(
                        "Empty model response"
                    )

                record = {
                    "case_id": index,
                    "language": case["language"],
                    "task": case["task"],
                    "success": True,
                    "response": answer,
                    "latency_ms": data.get("latency_ms"),
                    "end_to_end_ms": elapsed,
                    "input_tokens": data.get("input_tokens"),
                    "output_tokens": data.get("output_tokens"),
                    "tokens_per_second": data.get(
                        "tokens_per_second"
                    ),
                    "human_review": "pending",
                }

                records.append(record)

                print("Response:", answer)

                print(
                    "Latency ms:",
                    record["latency_ms"],
                )

                print(
                    "Tokens per second:",
                    record["tokens_per_second"],
                )

            except (
                httpx.HTTPError,
                ValueError,
                KeyError,
            ) as exc:

                records.append({
                    "case_id": index,
                    "language": case["language"],
                    "task": case["task"],
                    "success": False,
                    "error_type": type(exc).__name__,
                    "error": str(exc),
                })

                print("FAILED:", str(exc))

        runtime = get_runtime_info(client)

    successful = [
        row for row in records
        if row["success"]
    ]

    english = [
        row for row in successful
        if row["language"] == "en"
    ]

    hindi = [
        row for row in successful
        if row["language"] == "hi"
    ]

    subsequent = [
        row for row in successful
        if row["case_id"] > 1
    ]

    report = {
        "scope": "Controlled local LLM diagnostics",
        "clinical_validation": False,
        "timestamp": datetime.now(
            timezone.utc
        ).isoformat(),
        "model_status": model_status,
        "runtime": runtime,
        "total_cases": len(records),
        "successful_requests": len(successful),
        "failed_requests": len(records) - len(successful),
        "first_request_ms": records[0].get(
            "end_to_end_ms"
        ),
        "mean_latency_ms": average(
            successful,
            "latency_ms",
        ),
        "subsequent_mean_ms": average(
            subsequent,
            "end_to_end_ms",
        ),
        "mean_tokens_per_second": average(
            successful,
            "tokens_per_second",
        ),
        "english_mean_ms": average(
            english,
            "end_to_end_ms",
        ),
        "hindi_mean_ms": average(
            hindi,
            "end_to_end_ms",
        ),
        "records": records,
    }

    folder = Path("data/evaluation")

    folder.mkdir(
        parents=True,
        exist_ok=True,
    )

    timestamp = datetime.now(
        timezone.utc
    ).strftime("%Y%m%d_%H%M%S_%f")

    path = folder / f"llm_benchmark_{timestamp}.json"

    path.write_text(
        json.dumps(
            report,
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

    print("\nLLM BENCHMARK COMPLETE")

    print("Successful requests:", len(successful))

    print("Failed requests:", report["failed_requests"])

    print("First request ms:", report["first_request_ms"])

    print("Mean latency ms:", report["mean_latency_ms"])

    print(
        "Mean tokens per second:",
        report["mean_tokens_per_second"],
    )

    print("Saved report:", path)

    if len(successful) != len(CASES):
        raise SystemExit(
            "One or more diagnostic requests failed."
        )


if __name__ == "__main__":
    main()