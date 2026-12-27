from app.core.database import SessionLocal
from app.schemas.rag import RAGQuestion
from app.services.rag_service import answer_question


questions = [
    "पैरासिटामोल का उपयोग किस लिए होता है?",
    "दवाओं की समीक्षा क्या है?",
]


with SessionLocal() as db:
    for question in questions:
        result = answer_question(
            db,
            RAGQuestion(
                question=question,
                language="hi",
            ),
        )

        print("\nQuestion:", question)
        print("Status:", result.status)
        print("Reason:", result.reason)
        print("Answer:", result.answer)
        print("Evidence verified:", result.evidence_verified)
        print("Latency:", result.total_ms)

        if result.citations:
            print(
                "Source:",
                result.citations[0].publisher,
            )

        db.rollback()