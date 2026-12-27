import json
import math
import time

from pathlib import Path

from fastapi import HTTPException
from sqlalchemy import select

from app.models.knowledge import (
    KnowledgeChunk,
    KnowledgeSource,
)

from app.services.knowledge_service import (
    eligible_query,
    fingerprint,
    load_collection,
    serialize,
    verify_source,
)

from app.services.retrieval_worker import worker


ROOT = Path(__file__).resolve().parents[2]

METADATA = (
    ROOT
    / "retrieval_cache"
    / "model_metadata.json"
)


def model_info():
    if not METADATA.exists():
        raise HTTPException(
            503,
            "Embedding model has not been installed",
        )

    return json.loads(
        METADATA.read_text(encoding="utf-8")
    )


def verified_records(db, language):
    from app.services.knowledge_service import (
        load_collection_version,
    )

    versions = set(
        db.scalars(
            select(KnowledgeSource.version)
            .where(KnowledgeSource.active.is_(True))
            .distinct()
        ).all()
    )

    if len(versions) != 1:
        raise HTTPException(
            409,
            "Invalid active knowledge collection",
        )

    version = next(iter(versions))

    if version == 1:
        collection = load_collection()

    elif version == 2:
        collection = load_collection_version(2)

    else:
        raise HTTPException(
            409,
            "Unsupported knowledge collection version",
        )

    expected = {
        source.key: source
        for source in collection.sources
    }

    sources = db.scalars(
        select(KnowledgeSource)
        .where(KnowledgeSource.active.is_(True))
    ).all()

    if (
        len(sources) != len(expected)
        or {source.source_key for source in sources}
        != set(expected)
    ):
        raise HTTPException(
            409,
            "Active knowledge sources differ from manifest",
        )

    for source in sources:
        incoming = expected[source.source_key]

        if (
            source.version != collection.version
            or source.content_hash
            != fingerprint(
                incoming.model_dump(mode="json")
            )
        ):
            raise HTTPException(
                409,
                "Knowledge version or source integrity mismatch",
            )

        try:
            verify_source(db, source, incoming)

        except ValueError:
            raise HTTPException(
                409,
                "Knowledge integrity verification failed",
            ) from None

    query = eligible_query()

    if language != "all":
        query = query.where(
            KnowledgeChunk.language == language
        )

    rows = db.execute(
        query.order_by(KnowledgeChunk.id)
    ).all()

    result = {}

    for chunk, source in rows:
        try:
            result[chunk.id] = serialize(
                chunk,
                source,
            )

        except ValueError:
            raise HTTPException(
                409,
                "Invalid passage fingerprint",
            ) from None

    return result


def semantic_search(db, body):
    start = time.perf_counter()

    metadata = model_info()

    records = verified_records(
        db,
        body.language,
    )

    documents = [
        {
            "id": chunk_id,
            "text": record["content"],
        }
        for chunk_id, record in records.items()
    ]

    try:
        result = worker.search({
            "query": body.query,
            "top_k": body.top_k,
            "scope": body.language,
            "documents": documents,
        })

    except Exception:
        raise HTTPException(
            503,
            "Local embedding service unavailable",
        ) from None

    hits = []
    seen = set()

    for position, hit in enumerate(
        result["hits"],
        start=1,
    ):
        chunk_id = hit["id"]
        score = hit["score"]

        if (
            chunk_id not in records
            or chunk_id in seen
            or not math.isfinite(score)
            or not -1.001 <= score <= 1.001
        ):
            raise HTTPException(
                503,
                "Invalid retrieval result",
            )

        seen.add(chunk_id)

        hits.append({
            "rank": position,
            "similarity": round(score, 6),
            **records[chunk_id],
        })

    return {
        "method": "semantic",
        "model": metadata["model"],
        "model_revision": metadata["revision"],
        "dimensions": metadata["dimensions"],
        "language": body.language,
        "requested_k": body.top_k,
        "returned_k": len(hits),
        "indexed_passages": result["indexed"],
        "index_fingerprint": result["digest"],
        "index_rebuilt": result["rebuilt"],
        "latency_ms": round(
            (time.perf_counter() - start) * 1000,
            3,
        ),
        "results": hits,
        "clinical_use_allowed": False,
    }