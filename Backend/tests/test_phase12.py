import pytest

from pydantic import ValidationError
from sqlalchemy import select

from app.core.config import settings
from app.models.knowledge import KnowledgeChunk
from app.schemas.retrieval import RetrievalQuery

from app.services.retrieval_worker import worker

if __package__:
    from .test_phase9 import lab, account
else:
    from test_phase9 import lab, account


BASE = "/api/v1/retrieval"


@pytest.mark.parametrize(
    "field,value",
    [
        ("query", ""),
        ("query", " "),
        ("query", "x" * 251),
        ("language", "invalid"),
        ("top_k", 0),
        ("top_k", 11),
        ("top_k", True),
        ("query", "test\nquery"),
    ],
)
def test_retrieval_validation(field, value):
    body = {
        "query": "medicine",
        "language": "en",
        "top_k": 5,
    }

    body[field] = value

    with pytest.raises(ValidationError):
        RetrievalQuery.model_validate(body)


def test_default_parameters():
    body = RetrievalQuery(query="medicine")

    assert body.top_k == 5
    assert body.language == "en"


@pytest.fixture
def retrieval_lab(lab):
    if settings.DB_NAME != "medrag_phase11_test":
        pytest.skip("Requires isolated knowledge database")

    client, conn = lab

    headers, _ = account(client)

    return client, conn, headers


def test_retrieval_authentication(retrieval_lab):
    client, conn, headers = retrieval_lab

    assert client.get(
        BASE + "/status"
    ).status_code == 401

    assert client.post(
        BASE + "/search",
        json={"query": "medicine"},
    ).status_code == 401


def test_retrieval_status(retrieval_lab):
    client, conn, headers = retrieval_lab

    response = client.get(
        BASE + "/status",
        headers=headers,
    )

    assert response.status_code == 200

    data = response.json()

    assert data["dimensions"] == 384
    assert data["eligible_passages"] == 12
    assert data["english"] == 6
    assert data["hindi"] == 6
    assert data["clinical_use_allowed"] is False


@pytest.mark.parametrize(
    "language,query",
    [
        ("en", "medicine for fever"),
        ("hi", "बुखार की दवा"),
    ],
)
def test_language_isolation(
    retrieval_lab,
    language,
    query,
):
    client, conn, headers = retrieval_lab

    response = client.post(
        BASE + "/search",
        headers=headers,
        json={
            "query": query,
            "language": language,
            "top_k": 5,
        },
    )

    assert response.status_code == 200, response.text

    data = response.json()

    assert data["returned_k"] == 5

    results = data["results"]

    assert all(
        row["language"] == language
        for row in results
    )

    scores = [
        row["similarity"] for row in results
    ]

    assert scores == sorted(scores, reverse=True)

    assert len({
        row["chunk_id"] for row in results
    }) == 5

    for row in results:
        assert row["url"].startswith("https://")
        assert row["publisher"]
        assert row["clinical_use_allowed"] is False


def test_top_k_limit(retrieval_lab):
    client, conn, headers = retrieval_lab

    response = client.post(
        BASE + "/search",
        headers=headers,
        json={
            "query": "medicine",
            "language": "en",
            "top_k": 10,
        },
    )

    assert response.status_code == 200

    assert response.json()["returned_k"] == 6


def test_index_cache(retrieval_lab):
    client, conn, headers = retrieval_lab

    body = {
        "query": "medicine information",
        "language": "all",
        "top_k": 3,
    }

    first = client.post(
        BASE + "/search",
        headers=headers,
        json=body,
    )

    second = client.post(
        BASE + "/search",
        headers=headers,
        json=body,
    )

    assert first.status_code == 200
    assert second.status_code == 200

    assert second.json()["index_rebuilt"] is False

    assert (
        first.json()["index_fingerprint"]
        == second.json()["index_fingerprint"]
    )


def test_rejected_evidence_excluded(retrieval_lab):
    client, conn, headers = retrieval_lab

    chunk_id = conn.scalar(
        select(KnowledgeChunk.id)
        .where(KnowledgeChunk.language == "en")
        .order_by(KnowledgeChunk.id)
    )

    conn.execute(
        KnowledgeChunk.__table__.update()
        .where(KnowledgeChunk.id == chunk_id)
        .values(review_status="rejected")
    )

    response = client.post(
        BASE + "/search",
        headers=headers,
        json={
            "query": "medicine",
            "language": "en",
            "top_k": 10,
        },
    )

    assert response.status_code == 200

    result = response.json()

    assert result["indexed_passages"] == 5

    assert all(
        row["chunk_id"] != chunk_id
        for row in result["results"]
    )


def test_integrity_protection(retrieval_lab):
    client, conn, headers = retrieval_lab

    chunk_id = conn.scalar(
        select(KnowledgeChunk.id)
        .order_by(KnowledgeChunk.id)
    )

    conn.execute(
        KnowledgeChunk.__table__.update()
        .where(KnowledgeChunk.id == chunk_id)
        .values(content="Synthetic modified evidence")
    )

    response = client.post(
        BASE + "/search",
        headers=headers,
        json={"query": "medicine"},
    )

    assert response.status_code == 409


def test_worker_failure(retrieval_lab, monkeypatch):
    client, conn, headers = retrieval_lab

    def failure(request):
        raise RuntimeError("Simulated worker failure")

    monkeypatch.setattr(worker, "search", failure)

    response = client.post(
        BASE + "/search",
        headers=headers,
        json={"query": "medicine"},
    )

    assert response.status_code == 503