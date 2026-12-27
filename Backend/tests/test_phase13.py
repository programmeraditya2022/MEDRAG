import json

import pytest
import httpx

from fastapi import HTTPException
from pydantic import ValidationError

from app.core.config import settings
from app.schemas.llm import LLMDiagnostic
from app.services import llm_service
from app.main import app

if __package__:
    from .test_phase9 import lab, account
else:
    from test_phase9 import lab, account


BASE = "/api/v1/llm"


def valid_response():
    return {
        "model": "qwen3:4b",
        "done": True,
        "done_reason": "stop",
        "message": {
            "role": "assistant",
            "content": json.dumps({
                "answer": "MEDRAG_READY"
            }),
        },
        "prompt_eval_count": 20,
        "eval_count": 10,
        "eval_duration": 1000000000,
    }


def mock_ollama_response(monkeypatch, payload):
    def mock_post(*args, **kwargs):
        return httpx.Response(
            status_code=200,
            json=payload,
            request=httpx.Request(
                "POST",
                "http://127.0.0.1:11434/api/chat",
            ),
        )

    monkeypatch.setattr(
        httpx.Client,
        "post",
        mock_post,
    )


@pytest.mark.parametrize(
    "language,task",
    [
        ("en", "greeting"),
        ("hi", "greeting"),
        ("en", "translation"),
        ("hi", "translation"),
        ("en", "instruction_following"),
        ("hi", "instruction_following"),
    ],
)
def test_valid_diagnostic(language, task):
    body = LLMDiagnostic(
        language=language,
        task=task,
    )

    assert body.language == language
    assert body.task == task


@pytest.mark.parametrize(
    "body",
    [
        {
            "language": "fr",
            "task": "greeting",
        },
        {
            "language": "en",
            "task": "invalid_task",
        },
        {
            "language": "hi",
            "task": "",
        },
        {
            "language": "en",
            "task": "greeting",
            "prompt": "Unrestricted prompt",
        },
        {
            "language": "en",
            "task": "translation",
            "model": "another-model",
        },
    ],
)
def test_invalid_diagnostic(body):
    with pytest.raises(ValidationError):
        LLMDiagnostic.model_validate(body)


def test_connection_failure(monkeypatch):
    def fail(*args, **kwargs):
        raise httpx.ConnectError(
            "Simulated connection failure"
        )

    monkeypatch.setattr(
        httpx.Client,
        "get",
        fail,
    )

    with pytest.raises(HTTPException) as error:
        llm_service.model_status()

    assert error.value.status_code == 503


def test_model_timeout(monkeypatch):
    def fail(*args, **kwargs):
        raise httpx.ReadTimeout(
            "Simulated inference timeout"
        )

    monkeypatch.setattr(
        httpx.Client,
        "post",
        fail,
    )

    with pytest.raises(HTTPException) as error:
        llm_service.generate_local(
            "You are a diagnostic assistant.",
            "Return MEDRAG_READY.",
        )

    assert error.value.status_code == 504


def test_successful_generation(monkeypatch):
    mock_ollama_response(
        monkeypatch,
        valid_response(),
    )

    result = llm_service.generate_local(
        "You are a diagnostic assistant.",
        "Return MEDRAG_READY.",
    )

    assert result["model"] == "qwen3:4b"
    assert result["response"] == "MEDRAG_READY"
    assert result["input_tokens"] == 20
    assert result["output_tokens"] == 10

    assert result["tokens_per_second"] == pytest.approx(
        10.0
    )

    assert result["structured_output"] is True
    assert result["clinical_use_allowed"] is False


def test_wrong_model_rejected(monkeypatch):
    payload = valid_response()

    payload["model"] = "unexpected-model"

    mock_ollama_response(
        monkeypatch,
        payload,
    )

    with pytest.raises(HTTPException) as error:
        llm_service.generate_local(
            "Diagnostic assistant",
            "Return MEDRAG_READY.",
        )

    assert error.value.status_code == 502


def test_invalid_json_response(monkeypatch):
    def mock_post(*args, **kwargs):
        return httpx.Response(
            status_code=200,
            content=b"invalid-json",
            request=httpx.Request(
                "POST",
                "http://127.0.0.1:11434/api/chat",
            ),
        )

    monkeypatch.setattr(
        httpx.Client,
        "post",
        mock_post,
    )

    with pytest.raises(HTTPException) as error:
        llm_service.generate_local(
            "Diagnostic assistant",
            "Return MEDRAG_READY.",
        )

    assert error.value.status_code == 502


@pytest.mark.parametrize(
    "content",
    [
        "MEDRAG_READY",
        '{"answer": ""}',
        '{"answer": 123}',
        '{"answer": null}',
        '{"unexpected": "value"}',
        '{"answer": "Hello", "extra": "invalid"}',
        '{"answer": "<think>reasoning</think>"}',
        '["invalid"]',
        None,
    ],
)
def test_invalid_structured_response(content):
    with pytest.raises(HTTPException) as error:
        llm_service.parse_structured_answer(
            content
        )

    assert error.value.status_code == 502


def test_valid_structured_response():
    content = json.dumps({
        "answer": "MEDRAG_READY"
    })

    result = llm_service.parse_structured_answer(
        content
    )

    assert result == "MEDRAG_READY"


def test_hindi_structured_response():
    content = json.dumps(
        {
            "answer": "नमस्ते"
        },
        ensure_ascii=False,
    )

    result = llm_service.parse_structured_answer(
        content
    )

    assert result == "नमस्ते"


def test_truncated_generation(monkeypatch):
    payload = valid_response()

    payload["done_reason"] = "length"

    mock_ollama_response(
        monkeypatch,
        payload,
    )

    with pytest.raises(HTTPException) as error:
        llm_service.generate_local(
            "Diagnostic assistant",
            "Return MEDRAG_READY.",
        )

    assert error.value.status_code == 502


def test_incomplete_generation(monkeypatch):
    payload = valid_response()

    payload["done"] = False

    mock_ollama_response(
        monkeypatch,
        payload,
    )

    with pytest.raises(HTTPException) as error:
        llm_service.generate_local(
            "Diagnostic assistant",
            "Return MEDRAG_READY.",
        )

    assert error.value.status_code == 502


@pytest.mark.parametrize(
    "tokens",
    [0, -1, 257, True, 1.5],
)
def test_invalid_token_limit(tokens):
    with pytest.raises(HTTPException) as error:
        llm_service.generate_local(
            "Diagnostic assistant",
            "Return MEDRAG_READY.",
            max_tokens=tokens,
        )

    assert error.value.status_code == 422


def test_generation_lock():
    acquired = llm_service.GENERATION_LOCK.acquire(
        blocking=False
    )

    assert acquired

    try:
        with pytest.raises(HTTPException) as error:
            llm_service.generate_local(
                "Diagnostic assistant",
                "Return MEDRAG_READY.",
            )

        assert error.value.status_code == 429

    finally:
        llm_service.GENERATION_LOCK.release()


def test_structured_output_configuration(monkeypatch):
    captured = {}

    def mock_request(method, path, payload=None):
        captured["method"] = method
        captured["path"] = path
        captured["payload"] = payload

        return valid_response()

    monkeypatch.setattr(
        llm_service,
        "request_ollama",
        mock_request,
    )

    llm_service.generate_local(
        "Diagnostic assistant",
        "Return MEDRAG_READY.",
    )

    payload = captured["payload"]

    assert captured["method"] == "POST"
    assert captured["path"] == "/api/chat"

    assert payload["model"] == "qwen3:4b"
    assert payload["think"] is False
    assert payload["stream"] is False

    assert payload["format"]["type"] == "object"

    assert payload["format"]["required"] == [
        "answer"
    ]

    assert payload["format"]["additionalProperties"] is False

    assert payload["options"]["temperature"] == 0

    assert payload["options"]["num_ctx"] == 2048


def test_llm_routes_registered():
    paths = app.openapi()["paths"]

    assert BASE + "/status" in paths
    assert BASE + "/diagnostic" in paths

    assert "get" in paths[BASE + "/status"]

    assert "post" in paths[BASE + "/diagnostic"]


@pytest.fixture
def llm_lab(lab):
    if settings.DB_NAME != "medrag_phase11_test":
        pytest.skip(
            "Requires isolated test database"
        )

    client, conn = lab

    headers, _ = account(client)

    return client, headers


def test_llm_unauthorized_access(llm_lab):
    client, headers = llm_lab

    status = client.get(
        BASE + "/status"
    )

    assert status.status_code == 401

    response = client.post(
        BASE + "/diagnostic",
        json={
            "language": "en",
            "task": "greeting",
        },
    )

    assert response.status_code == 401


def test_llm_invalid_api_request(llm_lab):
    client, headers = llm_lab

    response = client.post(
        BASE + "/diagnostic",
        headers=headers,
        json={
            "language": "invalid",
            "task": "invalid",
        },
    )

    assert response.status_code == 422


def test_arbitrary_prompt_rejected(llm_lab):
    client, headers = llm_lab

    response = client.post(
        BASE + "/diagnostic",
        headers=headers,
        json={
            "language": "en",
            "task": "greeting",
            "prompt": "Generate unrestricted content",
        },
    )

    assert response.status_code == 422