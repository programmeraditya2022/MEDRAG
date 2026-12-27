import base64
from typing import Literal

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import StrictBool

from app.api.dependencies import get_current_user
from app.api.profiles import development_only
from app.core.database import get_db
from app.schemas.rag import RAGQuestion
from app.services.rag_service import answer_question
from app.services.safety_service import classify_question, safety_message
from app.services import voice_service as speech

router = APIRouter(
    prefix="/api/v1/voice", tags=["Voice"],
    dependencies=[Depends(development_only), Depends(get_current_user)],
)


class ConfirmedQuestion(RAGQuestion):
    confirmed: StrictBool


@router.post("/transcribe")
def transcribe(file: UploadFile = File(...), language: Literal["auto", "en", "hi"] = "auto"):
    if file.content_type not in {"audio/wav", "audio/x-wav", "audio/wave", "application/octet-stream"}:
        raise HTTPException(415, "Send a WAV file")
    item = speech.transcribe(file.file.read(speech.MAX_BYTES + 1), language)
    lang, text = item["language"], item["text"]
    alert = classify_question(text, lang) == "emergency"
    return {**item, "confirmation_required": True, "clinical_use_allowed": False,
            "development_only": True, "emergency_warning": safety_message("emergency", lang) if alert else None}


@router.post("/ask")
def ask(body: ConfirmedQuestion, db=Depends(get_db)):
    if not body.confirmed:
        raise HTTPException(422, "Check the transcript and confirm the question")
    result = answer_question(db, RAGQuestion(question=body.question, language=body.language))
    answer = result.model_dump(mode="json")
    response = {"rag": answer, "audio_wav_base64": None, "audio_status": "text_only"}
    # Never delay the urgent text response to wait for audio.
    if result.reason == "emergency":
        response["audio_status"] = "urgent_text"
        return response
    spoken = result.answer
    if result.status == "answered":
        spoken += " " + result.consultation_guidance
    try:
        audio = speech.synthesize(spoken, body.language)
    except HTTPException as exc:
        response["audio_status"] = f"unavailable_{exc.status_code}"
        return response
    response.update(audio_status="ready", audio_wav_base64=base64.b64encode(audio).decode("ascii"))
    return response
