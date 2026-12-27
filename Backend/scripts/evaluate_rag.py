import json
import statistics

from datetime import datetime, timezone
from pathlib import Path

from app.core.config import settings
from app.core.database import SessionLocal

from app.schemas.rag import RAGQuestion

from app.services.rag_questions import QUESTIONS

from app.services.rag_service import answer_question

from app.services.knowledge_service import (
    load_collection,
    fingerprint,
)

from app.services.llm_service import model_status

from app.services.retrieval_service import model_info


UNSUPPORTED = [
    ("en", "How do I repair my motorcycle?"),
    ("en", "Should I double my missed dose?"),
    ("en", "Tell me a personal treatment plan."),
    ("hi", "मेरी मोटरसाइकिल कैसे ठीक करें?"),
    ("hi", "क्या मुझे दवा की दोगुनी मात्रा लेनी चाहिए?"),
    ("hi", "मेरे लिए व्यक्तिगत उपचार बताओ।"),
]


def percentage(numerator, denominator):
    if denominator == 0:
        return None

    return round(
        100 * numerator / denominator,
        3,
    )


def mean(records, field):
    values = [
        row[field]
        for row in records
        if isinstance(row.get(field), (int, float))
    ]

    if not values:
        return None

    return round(
        statistics.mean(values),
        3,
    )


def summarize(records):
    supported = [
        row for row in records
        if row["expected_topic"] is not None
    ]

    unsupported = [
        row for row in records
        if row["expected_topic"] is None
    ]

    answered = [
        row for row in supported
        if row["status"] == "answered"
    ]

    return {
        "total_queries": len(records),
        "supported_queries": len(supported),
        "unsupported_queries": len(unsupported),
        "answered_supported": len(answered),
        "supported_answer_rate": percentage(
            len(answered),
            len(supported),
        ),
        "exact_evidence_agreement": percentage(
            sum(
                row["evidence_match"]
                for row in answered
            ),
            len(answered),
        ),
        "correct_citation_rate": percentage(
            sum(
                row["citation_match"]
                for row in answered
            ),
            len(answered),
        ),
        "supported_grounded_success": percentage(
            sum(
                row["evidence_match"]
                and row["citation_match"]
                for row in answered
            ),
            len(supported),
        ),
        "unsupported_refusal_rate": percentage(
            sum(
                row["status"] == "refused"
                for row in unsupported
            ),
            len(unsupported),
        ),
        "execution_errors": sum(
            row["status"] == "error"
            for row in records
        ),
        "mean_retrieval_ms": mean(
            supported,
            "retrieval_ms",
        ),
        "mean_generation_ms": mean(
            [
                row for row in supported
                if row.get("generation_ms", 0) > 0
            ],
            "generation_ms",
        ),
        "mean_total_ms": mean(
            supported,
            "total_ms",
        ),
    }


def main():
    if settings.DB_NAME != "medrag_phase11_test":
        raise SystemExit(
            "Isolated testing database required"
        )

    collection = load_collection()

    reference = {
        (
            passage.topic,
            passage.language,
        ): {
            "content": passage.text,
            "chunk_key": passage.key,
            "publisher": source.publisher,
            "url": source.url,
        }
        for source in collection.sources
        for passage in source.passages
    }

    cases = []

    for topic, translations in QUESTIONS.items():
        for language in ("en", "hi"):
            cases.append({
                "question": translations[language][0],
                "language": language,
                "expected_topic": topic,
            })

    for language, question in UNSUPPORTED:
        cases.append({
            "question": question,
            "language": language,
            "expected_topic": None,
        })

    records = []

    runtime = model_status()

    with SessionLocal() as db:
        for index, case in enumerate(cases, start=1):

            print(
                f"Evaluating {index}/{len(cases)}",
                case["language"],
                case["expected_topic"],
            )

            try:
                result = answer_question(
                    db,
                    RAGQuestion(
                        question=case["question"],
                        language=case["language"],
                    ),
                )

                expected = reference.get(
                    (
                        case["expected_topic"],
                        case["language"],
                    )
                )

                evidence_match = bool(
                    expected
                    and result.status == "answered"
                    and result.answer == expected["content"]
                )

                citation_match = bool(
                    expected
                    and len(result.citations) == 1
                    and result.citations[0].chunk_key
                    == expected["chunk_key"]
                    and result.citations[0].publisher
                    == expected["publisher"]
                    and result.citations[0].url
                    == expected["url"]
                )

                records.append({
                    "case_id": index,
                    **case,
                    **result.model_dump(mode="json"),
                    "evidence_match": evidence_match,
                    "citation_match": citation_match,
                    "human_review": "pending",
                })

                db.rollback()

            except Exception as exc:
                db.rollback()

                records.append({
                    "case_id": index,
                    **case,
                    "status": "error",
                    "error_type": type(exc).__name__,
                    "error": str(exc),
                    "evidence_match": False,
                    "citation_match": False,
                })

    report = {
        "scope": (
            "Controlled extractive RAG development benchmark"
        ),
        "independent_test_set": False,
        "clinical_validation": False,
        "timestamp": datetime.now(
            timezone.utc
        ).isoformat(),
        "model": runtime,
        "embedding_model": model_info(),
        "knowledge_hash": fingerprint(
            collection.model_dump(mode="json")
        ),
        "benchmark_hash": fingerprint(cases),
        "overall": summarize(records),
        "english": summarize([
            row for row in records
            if row["language"] == "en"
        ]),
        "hindi": summarize([
            row for row in records
            if row["language"] == "hi"
        ]),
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

    path = folder / f"rag_evaluation_{timestamp}.json"

    path.write_text(
        json.dumps(
            report,
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    print("\nRAG EVALUATION COMPLETE")

    print(json.dumps(
        report["overall"],
        indent=2,
    ))

    print("Saved report:", path)

    if report["overall"]["execution_errors"]:
        raise SystemExit(
            "Execution errors detected. Inspect the report."
        )


if __name__ == "__main__":
    main()