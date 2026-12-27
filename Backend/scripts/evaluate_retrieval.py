import json
import statistics
import time

from datetime import datetime, timezone
from pathlib import Path

from app.core.database import SessionLocal
from app.schemas.retrieval import RetrievalQuery
from app.services.retrieval_service import (
    semantic_search,
    model_info,
)

from app.services.knowledge_service import (
    fingerprint,
    load_collection,
)


CASES = [
    {
        "query": "Which medicine is associated with fever relief?",
        "language": "en",
        "relevant": [
            "paracetamol-purpose",
            "paracetamol-purpose-hi",
        ],
    },
    {
        "query": "What medicine is used for sneezing and itchy eyes?",
        "language": "en",
        "relevant": [
            "cetirizine-purpose",
            "cetirizine-purpose-hi",
        ],
    },
    {
        "query": "Why should I maintain a list of my medicines?",
        "language": "en",
        "relevant": [
            "medicine-list",
            "medicine-list-hi",
        ],
    },
    {
        "query": "How can I review my existing treatment?",
        "language": "en",
        "relevant": [
            "medicine-review",
            "medicine-review-hi",
        ],
    },
    {
        "query": "What should I ask before starting a new medicine?",
        "language": "en",
        "relevant": [
            "starting-medicine",
            "starting-medicine-hi",
        ],
    },
    {
        "query": "Where should known allergies be recorded?",
        "language": "en",
        "relevant": [
            "allergy-list",
            "allergy-list-hi",
        ],
    },
    {
        "query": "बुखार कम करने के लिए किस दवा की जानकारी है?",
        "language": "hi",
        "relevant": [
            "paracetamol-purpose",
            "paracetamol-purpose-hi",
        ],
    },
    {
        "query": "छींक और आंखों की खुजली के लिए कौन सी दवा है?",
        "language": "hi",
        "relevant": [
            "cetirizine-purpose",
            "cetirizine-purpose-hi",
        ],
    },
    {
        "query": "अपनी सभी दवाओं की सूची क्यों रखनी चाहिए?",
        "language": "hi",
        "relevant": [
            "medicine-list",
            "medicine-list-hi",
        ],
    },
    {
        "query": "वर्तमान उपचार की समीक्षा कैसे करें?",
        "language": "hi",
        "relevant": [
            "medicine-review",
            "medicine-review-hi",
        ],
    },
    {
        "query": "नई दवा शुरू करने से पहले क्या पूछना चाहिए?",
        "language": "hi",
        "relevant": [
            "starting-medicine",
            "starting-medicine-hi",
        ],
    },
    {
        "query": "एलर्जी की जानकारी कहां दर्ज करनी चाहिए?",
        "language": "hi",
        "relevant": [
            "allergy-list",
            "allergy-list-hi",
        ],
    },
]


K_VALUES = [1, 3, 5, 10]


def calculate_metrics(ranked, relevant):
    expected = set(relevant)

    if not expected:
        raise ValueError("Missing relevance labels")

    if len(ranked) < max(K_VALUES):
        raise ValueError(
            "Insufficient candidates for evaluation"
        )

    if len(ranked) != len(set(ranked)):
        raise ValueError("Duplicate retrieval results")

    result = {}

    for k in K_VALUES:
        top = set(ranked[:k])

        correct = len(top & expected)

        result[f"precision@{k}"] = correct / k
        result[f"recall@{k}"] = correct / len(expected)

    result["reciprocal_rank@10"] = next(
        (
            1 / rank
            for rank, key in enumerate(ranked, 1)
            if key in expected
        ),
        0.0,
    )

    return result


def aggregate(records):
    keys = records[0]["metrics"].keys()

    return {
        key: round(
            statistics.mean(
                row["metrics"][key]
                for row in records
            ),
            6,
        )
        for key in keys
    }


def main():
    collection = load_collection()

    available = [
        passage.key
        for source in collection.sources
        for passage in source.passages
    ]

    assert len(available) == len(set(available))

    for case in CASES:
        assert set(case["relevant"]).issubset(
            set(available)
        )

    records = []

    with SessionLocal() as db:
        start = time.perf_counter()

        warmup = semantic_search(
            db,
            RetrievalQuery(
                query="Medication information",
                language="all",
                top_k=10,
            ),
        )

        cold_start_ms = round(
            (time.perf_counter() - start) * 1000,
            3,
        )

        assert warmup["indexed_passages"] == len(available)

        for number, case in enumerate(CASES, start=1):
            response = semantic_search(
                db,
                RetrievalQuery(
                    query=case["query"],
                    language="all",
                    top_k=10,
                ),
            )

            ranked = [
                row["chunk_key"]
                for row in response["results"]
            ]

            metrics = calculate_metrics(
                ranked,
                case["relevant"],
            )

            records.append({
                "case_id": number,
                "query": case["query"],
                "query_language": case["language"],
                "relevant": case["relevant"],
                "ranked": ranked,
                "scores": [
                    row["similarity"]
                    for row in response["results"]
                ],
                "latency_ms": response["latency_ms"],
                "metrics": metrics,
            })

            print(
                f"Evaluated {number}/{len(CASES)}"
            )

    latencies = [
        row["latency_ms"]
        for row in records
    ]

    report = {
        "scope": (
            "Small synthetic bilingual retrieval benchmark"
        ),
        "clinical_validation": False,
        "model": model_info(),
        "knowledge_hash": fingerprint(
            collection.model_dump(mode="json")
        ),
        "benchmark_hash": fingerprint(CASES),
        "total_queries": len(records),
        "candidate_passages": len(available),
        "k_values": K_VALUES,
        "overall": aggregate(records),
        "english": aggregate([
            row for row in records
            if row["query_language"] == "en"
        ]),
        "hindi": aggregate([
            row for row in records
            if row["query_language"] == "hi"
        ]),
        "cold_start_ms": cold_start_ms,
        "mean_latency_ms": round(
            statistics.mean(latencies),
            3,
        ),
        "median_latency_ms": round(
            statistics.median(latencies),
            3,
        ),
        "top1_failures": [
            row["case_id"]
            for row in records
            if row["metrics"]["precision@1"] == 0
        ],
        "records": records,
    }

    folder = Path("data/evaluation")
    folder.mkdir(parents=True, exist_ok=True)

    timestamp = datetime.now(timezone.utc).strftime(
        "%Y%m%d_%H%M%S_%f"
    )

    path = folder / f"retrieval_{timestamp}.json"

    path.write_text(
        json.dumps(
            report,
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    print("\nRETRIEVAL EVALUATION COMPLETE")

    for key, value in report["overall"].items():
        print(key, round(value * 100, 2), "%")

    print("Cold start ms:", cold_start_ms)
    print("Mean latency ms:", report["mean_latency_ms"])
    print("Top-1 failures:", report["top1_failures"])
    print("Saved report:", path)


if __name__ == "__main__":
    main()