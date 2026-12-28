from typing import Literal

from fastapi import (
    APIRouter,
    Depends,
)

from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.api.profiles import development_only

from app.core.database import get_db

from app.schemas.rag import (
    RAGQuestion,
    RAGResponse,
)

from app.services.rag_questions import (
    available_questions,
)

from app.services.rag_service import answer_question


router = APIRouter(
    prefix="/api/v1/rag",
    tags=["Medical RAG"],
    dependencies=[
        Depends(development_only),
        Depends(get_current_user),
    ],
)


@router.get("/questions")
def questions(
    language: Literal["en", "hi"] = "en",
):
    return {
        "language": language,
        "topics": available_questions(language),
        "development_only": True,
        "clinical_use_allowed": False,
    }


from app.core.protection import search_slot

@router.post(
    "/ask", dependencies=[Depends(search_slot)],
    response_model=RAGResponse,
)
def ask(
    body: RAGQuestion,
    db: Session = Depends(get_db),
):
    return answer_question(
        db,
        body,
    )