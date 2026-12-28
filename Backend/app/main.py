from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
)

from sqlalchemy import text

from sqlalchemy.orm import Session

from sqlalchemy.exc import SQLAlchemyError

from app.api.auth import (
    router as auth_router,
)

from app.api.patients import (
    router as patient_router,
)

from app.api.caregivers import (
    router as caregiver_router,
)

from app.api.medicines import (
    router as medicine_router,
)

from app.api.prescriptions import (
    router as prescription_router,
)

from app.api.extractions import (
    router as extraction_router,
)

from app.api.packaging import (
    router as packaging_router,
)

from app.core.config import settings

from app.core.database import get_db


app = FastAPI(

    title=settings.APP_NAME,

    version=settings.APP_VERSION,

    description=(
        "Multimodal Medication Management "
        "and RAG Framework"
    ),

    debug=settings.DEBUG,

)


from app.core.body_limit import BodyLimit

app.add_middleware(BodyLimit)
from app.core.protection import install
install(app)

app.include_router(auth_router)

app.include_router(patient_router)

app.include_router(caregiver_router)

app.include_router(medicine_router)
from app.api.pmbi import router as pmbi_router
app.include_router(pmbi_router)

app.include_router(prescription_router)

app.include_router(extraction_router)

app.include_router(packaging_router)


@app.get("/")
def root():

    return {

        "message": "Welcome to MEDRAG API",

        "version": settings.APP_VERSION,

        "status": "running",

    }


@app.get("/api/v1/health")
def health_check():

    return {

        "status": "healthy",

        "service": settings.APP_NAME,

        "environment": settings.APP_ENV,

    }


@app.get("/api/v1/db-health")
def database_health(
    db: Session = Depends(get_db),
):

    try:

        db.execute(
            text("SELECT 1")
        )

        return {

            "status": "healthy",

            "database": settings.DB_NAME,

            "connection": "successful",

        }

    except SQLAlchemyError:

        raise HTTPException(

            status_code=503,

            detail="Database connection failed",

        )

from app.api.verification import router as verification_router

app.include_router(verification_router)

from app.api.profiles import router as profiles_router
app.include_router(profiles_router)


from app.api.reminders import router as reminders_router

app.include_router(reminders_router)


from app.api.knowledge import router as knowledge_router

app.include_router(knowledge_router)


from app.api.retrieval import router as retrieval_router

app.include_router(retrieval_router)


from app.api.llm import router as llm_router

app.include_router(llm_router)


from app.api.rag import router as rag_router

app.include_router(rag_router)


from app.api.safety import router as safety_router

app.include_router(safety_router)

from app.api.voice import router as voice_router
app.include_router(voice_router)
