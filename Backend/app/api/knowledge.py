from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
)

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.api.profiles import development_only

from app.core.database import get_db

from app.models.knowledge import (
    KnowledgeChunk,
    KnowledgeSource,
)

from app.schemas.knowledge import KnowledgeSearch

from app.services.knowledge_service import (
    collection_status,
    eligible_query,
    keyword_search,
    serialize,
)


router = APIRouter(
    prefix="/api/v1/knowledge",
    tags=["Medical Knowledge Base"],
    dependencies=[
        Depends(development_only),
        Depends(get_current_user),
    ],
)


@router.get("/status")
def status(
    db: Session = Depends(get_db),
):
    return collection_status(db)


@router.get("/sources")
def sources(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    rows = db.scalars(
        select(KnowledgeSource)
        .where(KnowledgeSource.active.is_(True))
        .order_by(KnowledgeSource.id)
        .limit(limit)
        .offset(offset)
    ).all()

    return [
        {
            "id": row.id,
            "source_key": row.source_key,
            "publisher": row.publisher,
            "title": row.title,
            "url": row.url,
            "version": row.version,
            "accessed_on": row.accessed_on,
            "content_hash": row.content_hash,
        }
        for row in rows
    ]


@router.get("/chunks/{chunk_id}")
def get_chunk(
    chunk_id: int,
    db: Session = Depends(get_db),
):
    if not 1 <= chunk_id <= 2147483647:
        raise HTTPException(422, "Invalid chunk ID")

    row = db.execute(
        eligible_query().where(
            KnowledgeChunk.id == chunk_id
        )
    ).one_or_none()

    if row is None:
        raise HTTPException(
            404,
            "Knowledge passage unavailable",
        )

    try:
        return serialize(*row)

    except ValueError:
        raise HTTPException(
            409,
            "Knowledge integrity verification failed",
        ) from None


@router.post("/search")
def search(
    body: KnowledgeSearch,
    db: Session = Depends(get_db),
):
    try:
        results = keyword_search(db, body)

    except ValueError:
        raise HTTPException(
            409,
            "Knowledge integrity verification failed",
        ) from None

    return {
        "method": "keyword",
        "language": body.language,
        "count": len(results),
        "results": results,
        "clinical_use_allowed": False,
    }