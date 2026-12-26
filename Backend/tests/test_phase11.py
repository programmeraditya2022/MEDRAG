import pytest

from pydantic import ValidationError

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings

from app.models.knowledge import (
    KnowledgeChunk,
    KnowledgeSource,
)

from app.schemas.knowledge import (
    KnowledgeCollection,
    KnowledgeSearch,
)

from app.services.knowledge_service import (
    fingerprint,
    load_collection,
    ingest,
    collection_status,
)

if __package__:
    from .test_phase9 import lab, account
else:
    from test_phase9 import lab, account


BASE = "/api/v1/knowledge"


def test_collection_structure():
    collection = load_collection()

    assert collection.version == 1
    assert len(collection.sources) == 4

    passages = [
        passage
        for source in collection.sources
        for passage in source.passages
    ]

    assert len(passages) == 12

    assert sum(
        p.language == "en" for p in passages
    ) == 6

    assert sum(
        p.language == "hi" for p in passages
    ) == 6


def test_fingerprint_is_deterministic():
    assert fingerprint(
        {"a": 1, "b": 2}
    ) == fingerprint(
        {"b": 2, "a": 1}
    )

    assert fingerprint(
        {"a": 1}
    ) != fingerprint(
        {"a": 2}
    )


@pytest.mark.parametrize(
    "field,value",
    [
        ("query", ""),
        ("query", " "),
        ("query", "x" * 251),
        ("language", "invalid"),
        ("limit", 0),
        ("limit", 21),
    ],
)
def test_search_validation(field, value):
    data = {
        "query": "medicine",
        "language": "en",
        "limit": 5,
    }

    data[field] = value

    with pytest.raises(ValidationError):
        KnowledgeSearch.model_validate(data)


def test_unapproved_source():
    data = load_collection().model_dump()

    data["sources"][0]["url"] = (
        "https://example.com/medical"
    )

    with pytest.raises(ValidationError):
        KnowledgeCollection.model_validate(data)


def test_duplicate_source():
    data = load_collection().model_dump()

    data["sources"].append(
        data["sources"][0].copy()
    )

    with pytest.raises(ValidationError):
        KnowledgeCollection.model_validate(data)


def test_duplicate_passage():
    data = load_collection().model_dump()

    source = data["sources"][0]

    source["passages"].append(
        source["passages"][0].copy()
    )

    with pytest.raises(ValidationError):
        KnowledgeCollection.model_validate(data)


@pytest.fixture
def kb(lab):
    if settings.DB_NAME != "medrag_phase11_test":
        pytest.skip("Requires Phase 11 test database")

    client, conn = lab

    headers, _ = account(client)

    with Session(
        bind=conn,
        join_transaction_mode="create_savepoint",
    ) as db:
        ingest(db, load_collection())
        db.commit()

    return client, conn, headers


def test_knowledge_status(kb):
    client, conn, headers = kb

    result = client.get(
        BASE + "/status",
        headers=headers,
    )

    assert result.status_code == 200

    data = result.json()

    assert data["active_sources"] == 4
    assert data["total_chunks"] == 12

    assert data["languages"]["en"] == 6
    assert data["languages"]["hi"] == 6

    assert data["clinical_use_allowed"] is False


def test_access_control(kb):
    client, conn, headers = kb

    assert client.get(
        BASE + "/status"
    ).status_code == 401

    assert client.get(
        BASE + "/sources"
    ).status_code == 401

    assert client.post(
        BASE + "/search",
        json={"query": "medicine"},
    ).status_code == 401


def test_english_search(kb):
    client, conn, headers = kb

    result = client.post(
        BASE + "/search",
        headers=headers,
        json={
            "query": "paracetamol",
            "language": "en",
        },
    )

    assert result.status_code == 200

    rows = result.json()["results"]

    assert rows

    assert all(
        row["language"] == "en"
        for row in rows
    )

    assert rows[0]["publisher"] == "NHS"
    assert rows[0]["clinical_use_allowed"] is False


def test_hindi_search(kb):
    client, conn, headers = kb

    result = client.post(
        BASE + "/search",
        headers=headers,
        json={
            "query": "बुखार",
            "language": "hi",
        },
    )

    assert result.status_code == 200

    rows = result.json()["results"]

    assert rows

    assert all(
        row["language"] == "hi"
        for row in rows
    )


def test_no_evidence(kb):
    client, conn, headers = kb

    result = client.post(
        BASE + "/search",
        headers=headers,
        json={
            "query": "unknownmedicine987654",
            "language": "en",
        },
    )

    assert result.status_code == 200
    assert result.json()["results"] == []


def test_duplicate_ingestion(kb):
    client, conn, headers = kb

    with Session(
        bind=conn,
        join_transaction_mode="create_savepoint",
    ) as db:
        result = ingest(db, load_collection())

        assert result["inserted_sources"] == 0
        assert result["inserted_chunks"] == 0
        assert result["unchanged_sources"] == 4

        assert collection_status(db)["total_chunks"] == 12


def test_version_protection(kb):
    client, conn, headers = kb

    collection = load_collection()

    collection.sources[0].passages[0].text += (
        " Synthetic edit."
    )

    with Session(
        bind=conn,
        join_transaction_mode="create_savepoint",
    ) as db:
        with pytest.raises(ValueError):
            ingest(db, collection)

        db.rollback()


def test_passage_integrity(kb):
    client, conn, headers = kb

    chunk_id = conn.scalar(
        select(KnowledgeChunk.id)
        .order_by(KnowledgeChunk.id)
    )

    conn.execute(
        KnowledgeChunk.__table__.update()
        .where(KnowledgeChunk.id == chunk_id)
        .values(content="Modified synthetic evidence")
    )

    result = client.get(
        BASE + f"/chunks/{chunk_id}",
        headers=headers,
    )

    assert result.status_code == 409


def test_rejected_passage_hidden(kb):
    client, conn, headers = kb

    chunk_id = conn.scalar(
        select(KnowledgeChunk.id)
        .order_by(KnowledgeChunk.id)
    )

    conn.execute(
        KnowledgeChunk.__table__.update()
        .where(KnowledgeChunk.id == chunk_id)
        .values(review_status="rejected")
    )

    result = client.get(
        BASE + f"/chunks/{chunk_id}",
        headers=headers,
    )

    assert result.status_code == 404


def test_new_version_preserves_history(kb):
    client, conn, headers = kb

    collection = load_collection()
    collection.version = 2

    with Session(
        bind=conn,
        join_transaction_mode="create_savepoint",
    ) as db:
        result = ingest(db, collection)

        assert result["inserted_sources"] == 4
        assert result["inserted_chunks"] == 12

        old = db.scalars(
            select(KnowledgeSource).where(
                KnowledgeSource.version == 1
            )
        ).all()

        assert len(old) == 4

        assert all(
            not source.active for source in old
        )

        assert collection_status(db)["total_chunks"] == 12

        db.rollback()