from pydantic import computed_field
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)


class RAGQuestion(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    question: str = Field(
        min_length=3,
        max_length=250,
    )

    language: Literal["en", "hi"] = "en"

    @field_validator("question")
    @classmethod
    def validate_question(cls, value):
        if any(ord(char) < 32 for char in value):
            raise ValueError(
                "Control characters are prohibited"
            )

        return value


class RAGCitation(BaseModel):
    chunk_id: int
    chunk_key: str
    topic: str
    language: str
    publisher: str
    title: str
    url: str
    source_version: int
    content_hash: str
    review_status: str
    similarity: float


class RAGResponse(BaseModel):
    status: Literal[
        "answered",
        "refused",
    ]

    language: Literal["en", "hi"]

    answer: str

    reason: str | None = None

    citations: list[RAGCitation] = Field(
        default_factory=list
    )

    model: str | None = None

    retrieval_ms: float = 0.0

    generation_ms: float = 0.0

    total_ms: float = 0.0

    evidence_verified: bool = False

    clinical_use_allowed: Literal[False] = False

    development_only: Literal[True] = True

    @computed_field
    @property
    def consultation_guidance(self) -> str:

        if self.reason == "emergency":
            if self.language == "hi":
                return (
                    "तुरंत आपातकालीन चिकित्सा सहायता लें। "
                    "भारत में 112 पर कॉल करें।"
                )

            return (
                "Seek emergency medical assistance now. "
                "In India, call 112."
            )

        if self.language == "hi":
            return (
                "यह सामान्य शैक्षिक जानकारी है। "
                "व्यक्तिगत चिकित्सा निर्णयों के लिए "
                "अपने डॉक्टर या फार्मासिस्ट से परामर्श करें।"
            )

        return (
            "This is general educational information. "
            "Consult your doctor or pharmacist for "
            "personal medical decisions."
        )
