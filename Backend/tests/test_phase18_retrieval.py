import json

from app.services import rag_service
from app.schemas.rag import RAGQuestion


def test_hinglish_rank_six(monkeypatch):

    record = {
        "chunk_id": 1,
        "chunk_key": "test",
        "topic": "cetirizine_effects",
        "language": "hi",
        "publisher": "Synthetic",
        "title": "Test evidence",
        "url": "https://example.org",
        "source_version": 2,
        "content_hash": "a"*64,
        "review_status": "approved",
        "clinical_use_allowed": False,
        "similarity": 0.36,
        "content": "Synthetic test evidence"
    }

    def search(db, body):
        assert body.top_k == 7
        rows = [
            dict(record, topic="other")
            for _ in range(5)
        ]
        rows.append(record)

        return {
            "latency_ms": 1,
            "results": rows[:body.top_k]
        }

    def generate(**kwargs):
        prompt = json.loads(kwargs["user_prompt"])
        assert len(prompt["passages"]) == 1

        return {
            "response": "REF_1",
            "model": "test",
            "latency_ms": 1
        }

    monkeypatch.setattr(
        rag_service,"semantic_search",search
    )

    monkeypatch.setattr(
        rag_service,"generate_local",generate
    )

    result = rag_service.answer_question(
        None,
        RAGQuestion(
            question="Cetirizine ke side effects kya hain?",
            language="hi"
        )
    )

    assert result.status == "answered"
    assert result.evidence_verified
    assert not result.clinical_use_allowed
    assert len(result.citations) == 1


def test_missing_evidence_remains_refused(monkeypatch):

    monkeypatch.setattr(
        rag_service,
        "semantic_search",
        lambda db,body:{
            "latency_ms":1,
            "results":[]
        }
    )

    result = rag_service.answer_question(
        None,
        RAGQuestion(
            question="Cetirizine ke side effects kya hain?",
            language="hi"
        )
    )

    assert result.status == "refused"
    assert result.reason == "insufficient_evidence"
