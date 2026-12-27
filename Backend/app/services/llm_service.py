import json
import threading
import time

import httpx

from fastapi import HTTPException


OLLAMA_URL = "http://127.0.0.1:11434"

MODEL = "qwen3:4b"

CONTEXT_SIZE = 2048

GENERATION_LOCK = threading.Lock()


OUTPUT_SCHEMA = {
    "type": "object",
    "properties": {
        "answer": {
            "type": "string",
        }
    },
    "required": ["answer"],
    "additionalProperties": False,
}


def request_ollama(method, path, payload=None):
    try:
        with httpx.Client(
            timeout=httpx.Timeout(
                180.0,
                connect=10.0,
            ),
            trust_env=False,
        ) as client:

            if method == "GET":
                response = client.get(
                    OLLAMA_URL + path
                )

            elif method == "POST":
                response = client.post(
                    OLLAMA_URL + path,
                    json=payload,
                )

            else:
                raise ValueError(
                    "Unsupported HTTP method"
                )

            response.raise_for_status()

            data = response.json()

            if not isinstance(data, dict):
                raise ValueError(
                    "Invalid Ollama response"
                )

            if data.get("error"):
                raise HTTPException(
                    502,
                    "Local model returned an error",
                )

            return data

    except httpx.TimeoutException:
        raise HTTPException(
            504,
            "Local LLM inference timed out",
        ) from None

    except httpx.HTTPError:
        raise HTTPException(
            503,
            "Local Ollama service unavailable",
        ) from None

    except ValueError:
        raise HTTPException(
            502,
            "Invalid local model response",
        ) from None


def model_status():
    version = request_ollama(
        "GET",
        "/api/version",
    )

    installed = request_ollama(
        "GET",
        "/api/tags",
    )

    running = request_ollama(
        "GET",
        "/api/ps",
    )

    models = installed.get("models", [])

    loaded_models = running.get("models", [])

    selected = next(
        (
            item for item in models
            if item.get("name") == MODEL
        ),
        None,
    )

    active = next(
        (
            item for item in loaded_models
            if item.get("name") == MODEL
        ),
        None,
    )

    return {
        "runtime": "Ollama",
        "runtime_version": version.get("version"),
        "model": MODEL,
        "installed": selected is not None,
        "loaded": active is not None,
        "model_digest": (
            selected.get("digest")
            if selected else None
        ),
        "model_size_bytes": (
            selected.get("size")
            if selected else None
        ),
        "vram_bytes": (
            active.get("size_vram")
            if active else None
        ),
        "context_size": CONTEXT_SIZE,
        "thinking_enabled": False,
        "structured_output": True,
        "clinical_use_allowed": False,
    }


def parse_structured_answer(content):
    if not isinstance(content, str):
        raise HTTPException(
            502,
            "Missing model response",
        )

    try:
        parsed = json.loads(content)

    except json.JSONDecodeError:
        raise HTTPException(
            502,
            "Model returned invalid structured output",
        ) from None

    if not isinstance(parsed, dict):
        raise HTTPException(
            502,
            "Invalid response structure",
        )

    if set(parsed.keys()) != {"answer"}:
        raise HTTPException(
            502,
            "Unexpected response fields",
        )

    answer = parsed["answer"]

    if not isinstance(answer, str):
        raise HTTPException(
            502,
            "Invalid answer type",
        )

    answer = answer.strip()

    if not answer:
        raise HTTPException(
            502,
            "Empty model answer",
        )

    if (
        "<think>" in answer.lower()
        or "</think>" in answer.lower()
    ):
        raise HTTPException(
            502,
            "Unexpected reasoning tags",
        )

    return answer


def generate_local(
    system_prompt: str,
    user_prompt: str,
    max_tokens: int = 128,
):
    if (
        not isinstance(system_prompt, str)
        or not system_prompt.strip()
        or not isinstance(user_prompt, str)
        or not user_prompt.strip()
    ):
        raise HTTPException(
            422,
            "Invalid model input",
        )

    if (
        type(max_tokens) is not int
        or not 1 <= max_tokens <= 256
    ):
        raise HTTPException(
            422,
            "Invalid output token limit",
        )

    if not GENERATION_LOCK.acquire(blocking=False):
        raise HTTPException(
            429,
            "Local model is busy",
        )

    try:
        payload = {
            "model": MODEL,
            "messages": [
                {
                    "role": "system",
                    "content": (
                        system_prompt.strip()
                        + "\nReturn a JSON object containing "
                        "only the answer field. "
                        "Put the final answer inside that field. "
                        "Do not include reasoning or analysis."
                    ),
                },
                {
                    "role": "user",
                    "content": user_prompt.strip(),
                },
            ],
            "format": OUTPUT_SCHEMA,
            "stream": False,
            "think": False,
            "keep_alive": "5m",
            "options": {
                "temperature": 0,
                "num_ctx": CONTEXT_SIZE,
                "num_predict": max_tokens,
            },
        }

        start = time.perf_counter()

        response = request_ollama(
            "POST",
            "/api/chat",
            payload,
        )

        latency_ms = round(
            (time.perf_counter() - start) * 1000,
            3,
        )

        if response.get("model") != MODEL:
            raise HTTPException(
                502,
                "Unexpected model response",
            )

        if response.get("done") is not True:
            raise HTTPException(
                502,
                "Incomplete model response",
            )

        if response.get("done_reason") != "stop":
            raise HTTPException(
                502,
                "Generation truncated or interrupted",
            )

        message = response.get("message")

        if not isinstance(message, dict):
            raise HTTPException(
                502,
                "Invalid model message",
            )

        answer = parse_structured_answer(
            message.get("content")
        )

        input_tokens = response.get(
            "prompt_eval_count"
        )

        output_tokens = response.get(
            "eval_count"
        )

        duration = response.get(
            "eval_duration"
        )

        speed = None

        if (
            isinstance(output_tokens, int)
            and isinstance(duration, (int, float))
            and duration > 0
        ):
            speed = round(
                output_tokens / (duration / 1_000_000_000),
                3,
            )

        return {
            "model": MODEL,
            "response": answer,
            "latency_ms": latency_ms,
            "input_tokens": input_tokens,
            "output_tokens": output_tokens,
            "tokens_per_second": speed,
            "structured_output": True,
            "clinical_use_allowed": False,
        }

    finally:
        GENERATION_LOCK.release()