from fastapi import APIRouter, Depends

from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.api.profiles import development_only

from app.core.database import get_db

from app.schemas.retrieval import RetrievalQuery

from app.services.retrieval_service import (
    model_info,
    semantic_search,
    verified_records,
)


router = APIRouter(
    prefix="/api/v1/retrieval",
    tags=["Semantic Retrieval"],
    dependencies=[
        Depends(development_only),
        Depends(get_current_user),
    ],
)


@router.get("/status")
def retrieval_status(
    db: Session = Depends(get_db),
):
    metadata = model_info()

    records = verified_records(db, "all")

    return {
        "model": metadata["model"],
        "revision": metadata["revision"],
        "dimensions": metadata["dimensions"],
        "device": metadata["device"],
        "vector_engine": "FAISS",
        "similarity": "cosine",
        "index_type": "IndexFlatIP",
        "eligible_passages": len(records),
        "english": sum(
            row["language"] == "en"
            for row in records.values()
        ),
        "hindi": sum(
            row["language"] == "hi"
            for row in records.values()
        ),
        "clinical_use_allowed": False,
    }


from app.core.protection import search_slot

@router.post("/search", dependencies=[Depends(search_slot)])
def retrieve(
    body: RetrievalQuery,
    db: Session = Depends(get_db),
):
    return semantic_search(db, body)