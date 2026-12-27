import hashlib
import json
import unicodedata

from pathlib import Path

from sqlalchemy import select, func, text

from app.models.knowledge import (
    KnowledgeSource,
    KnowledgeChunk,
)

from app.schemas.knowledge import KnowledgeCollection


ROOT = Path(__file__).resolve().parents[2]

COLLECTION = ROOT / "knowledge" / "medical_sources.json"


def fingerprint(value):
    serialized = json.dumps(
        value,
        ensure_ascii=False,
        sort_keys=True,
        separators=(",", ":"),
    )

    return hashlib.sha256(
        serialized.encode("utf-8")
    ).hexdigest()


def normalize(value):
    value = unicodedata.normalize("NFC", value)

    return " ".join(
        value.casefold().split()
    )


def load_collection():
    return KnowledgeCollection.model_validate_json(
        COLLECTION.read_text(encoding="utf-8-sig")
    )


def passage_hash(passage):
    return fingerprint(
        passage.model_dump(mode="json")
    )


def stored_passage_hash(chunk):
    return fingerprint({
        "key": chunk.chunk_key,
        "language": chunk.language,
        "topic": chunk.topic,
        "text": chunk.content,
    })


def verify_source(db, stored, incoming):
    expected = {
        passage.key: passage_hash(passage)
        for passage in incoming.passages
    }

    chunks = db.scalars(
        select(KnowledgeChunk).where(
            KnowledgeChunk.source_id == stored.id
        )
    ).all()

    if len(chunks) != len(expected):
        raise ValueError(
            "Stored passage count differs from manifest"
        )

    if (
        stored.publisher != incoming.publisher
        or stored.title != incoming.title
        or stored.url != incoming.url
        or stored.accessed_on != incoming.accessed_on
    ):
        raise ValueError(
            "Source attribution differs from manifest"
        )

    for chunk in chunks:
        if (
            expected.get(chunk.chunk_key)
            != chunk.content_hash
            or chunk.content_hash
            != stored_passage_hash(chunk)
        ):
            raise ValueError(
                "Stored passage integrity check failed"
            )


def ingest(db, collection):
    db.execute(
        text(
            "SELECT pg_advisory_xact_lock(110011)"
        )
    )

    latest = db.scalar(
        select(func.max(KnowledgeSource.version))
    )

    if latest and collection.version < latest:
        raise ValueError(
            "Older collection versions cannot replace newer versions"
        )

    existing = db.scalars(
        select(KnowledgeSource).where(
            KnowledgeSource.version == collection.version
        )
    ).all()

    existing_map = {
        source.source_key: source
        for source in existing
    }

    incoming_keys = {
        source.key for source in collection.sources
    }

    if existing_map and set(existing_map) != incoming_keys:
        raise ValueError(
            "Source list changed. Increment collection version."
        )

    inserted_sources = 0
    inserted_chunks = 0
    unchanged = 0

    for source in collection.sources:
        digest = fingerprint(
            source.model_dump(mode="json")
        )

        stored = existing_map.get(source.key)

        if stored:
            if stored.content_hash != digest:
                raise ValueError(
                    "Source changed without a new collection version"
                )

            verify_source(db, stored, source)

            unchanged += 1
            continue

        stored = KnowledgeSource(
            source_key=source.key,
            publisher=source.publisher,
            title=source.title,
            url=source.url,
            accessed_on=source.accessed_on,
            version=collection.version,
            content_hash=digest,
            active=True,
        )

        db.add(stored)
        db.flush()

        inserted_sources += 1

        for passage in source.passages:
            db.add(
                KnowledgeChunk(
                    source_id=stored.id,
                    chunk_key=passage.key,
                    topic=passage.topic,
                    language=passage.language,
                    content=passage.text,
                    content_hash=passage_hash(passage),
                    review_status="pending_review",
                )
            )

            inserted_chunks += 1

    db.flush()

    previous_sources = db.scalars(
        select(KnowledgeSource).where(
            KnowledgeSource.version < collection.version,
            KnowledgeSource.active.is_(True),
        )
    ).all()

    for previous in previous_sources:
        previous.active = False

    db.flush()

    return {
        "version": collection.version,
        "inserted_sources": inserted_sources,
        "inserted_chunks": inserted_chunks,
        "unchanged_sources": unchanged,
    }


def eligible_query():
    return (
        select(KnowledgeChunk, KnowledgeSource)
        .join(
            KnowledgeSource,
            KnowledgeSource.id
            == KnowledgeChunk.source_id,
        )
        .where(
            KnowledgeSource.active.is_(True),
            KnowledgeChunk.review_status.in_(
                ("pending_review", "approved")
            ),
        )
    )


def serialize(chunk, source):
    if stored_passage_hash(chunk) != chunk.content_hash:
        raise ValueError(
            "Knowledge passage integrity failure"
        )

    return {
        "chunk_id": chunk.id,
        "source_id": source.id,
        "source_key": source.source_key,
        "title": source.title,
        "publisher": source.publisher,
        "url": source.url,
        "source_version": source.version,
        "accessed_on": source.accessed_on,
        "chunk_key": chunk.chunk_key,
        "topic": chunk.topic,
        "language": chunk.language,
        "content": chunk.content,
        "content_hash": chunk.content_hash,
        "review_status": chunk.review_status,
        "development_only": True,
        "clinical_use_allowed": False,
    }


def keyword_search(db, body):
    query = normalize(body.query)

    records = db.execute(
        eligible_query()
        .where(
            KnowledgeChunk.language == body.language
        )
        .order_by(KnowledgeChunk.id)
    ).all()

    results = []

    for chunk, source in records:
        searchable = normalize(
            chunk.topic.replace("_", " ")
            + " "
            + chunk.content
        )

        if query in searchable:
            results.append(
                serialize(chunk, source)
            )

        if len(results) >= body.limit:
            break

    return results


def collection_status(db):
    sources = db.scalar(
        select(func.count())
        .select_from(KnowledgeSource)
        .where(KnowledgeSource.active.is_(True))
    )

    rows = db.execute(
        select(
            KnowledgeChunk.language,
            KnowledgeChunk.review_status,
            func.count(KnowledgeChunk.id),
        )
        .join(
            KnowledgeSource,
            KnowledgeSource.id
            == KnowledgeChunk.source_id,
        )
        .where(KnowledgeSource.active.is_(True))
        .group_by(
            KnowledgeChunk.language,
            KnowledgeChunk.review_status,
        )
    ).all()

    languages = {"en": 0, "hi": 0}

    reviews = {
        "pending_review": 0,
        "approved": 0,
        "rejected": 0,
    }

    for language, status, count in rows:
        languages[language] += count
        reviews[status] += count

    return {
        "active_sources": sources,
        "total_chunks": sum(languages.values()),
        "languages": languages,
        "review_status": reviews,
        "clinical_use_allowed": False,
    }


def load_collection_version(version):
    if version == 1:
        return load_collection()

    if version == 2:
        path = ROOT / "knowledge" / "medical_sources_v2.json"

        collection = KnowledgeCollection.model_validate_json(
            path.read_text(encoding="utf-8-sig")
        )

        if collection.version != 2:
            raise ValueError("Invalid collection version")

        return collection

    raise ValueError("Unknown knowledge collection version")
