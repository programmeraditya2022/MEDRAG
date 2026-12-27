from typing import Literal

from pydantic import BaseModel, ConfigDict


class LLMDiagnostic(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        strict=True,
    )

    language: Literal["en", "hi"]

    task: Literal[
        "greeting",
        "translation",
        "instruction_following",
    ]