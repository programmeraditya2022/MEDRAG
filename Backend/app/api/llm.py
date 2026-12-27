from fastapi import APIRouter, Depends

from app.api.dependencies import get_current_user
from app.api.profiles import development_only

from app.schemas.llm import LLMDiagnostic

from app.services.llm_service import (
    generate_local,
    model_status,
)


router = APIRouter(
    prefix="/api/v1/llm",
    tags=["Local Language Model"],
    dependencies=[
        Depends(development_only),
        Depends(get_current_user),
    ],
)


PROMPTS = {
    ("en", "greeting"): (
        "Welcome a user to MEDRAG in one short English sentence."
    ),
    ("hi", "greeting"): (
        "Write one short welcome sentence for MEDRAG in Hindi "
        "using Devanagari script."
    ),
    ("en", "translation"): (
        "Translate into English: आज मौसम अच्छा है।"
    ),
    ("hi", "translation"): (
        "Translate into Hindi using Devanagari script: "
        "The library opens in the morning."
    ),
    ("en", "instruction_following"): (
        "Reply with exactly MEDRAG_READY"
    ),
    ("hi", "instruction_following"): (
        "Reply with exactly तैयार"
    ),
}


SYSTEM_PROMPT = (
    "You are performing a software diagnostic. "
    "Follow the supplied instruction concisely. "
    "Do not provide medical advice. "
    "Do not introduce additional information."
)


@router.get("/status")
def status():
    return model_status()


@router.post("/diagnostic")
def diagnostic(body: LLMDiagnostic):
    prompt = PROMPTS[
        (body.language, body.task)
    ]

    result = generate_local(
        system_prompt=SYSTEM_PROMPT,
        user_prompt=prompt,
        max_tokens=96,
    )

    return {
        "language": body.language,
        "task": body.task,
        **result,
    }