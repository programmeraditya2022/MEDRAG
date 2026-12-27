import io
import wave
import base64
import subprocess
from types import SimpleNamespace

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

from app.api import voice
from app.services import voice_service as service
from scripts.evaluate_voice import words, distance


def wav(channels=1, rate=16000, n=16000, silent=False):
    out = io.BytesIO()
    with wave.open(out, "wb") as f:
        f.setparams((channels, 2, rate, 0, "NONE", "not compressed"))
        f.writeframes((b"\x00\x00" if silent else b"\x01\x00")*n*channels)
    return out.getvalue()


@pytest.fixture
def client(monkeypatch):
    api = FastAPI()
    api.include_router(voice.router)
    api.dependency_overrides.update({
        voice.get_db: lambda: None, voice.development_only: lambda: None,
        voice.get_current_user: lambda: object()})
    def unexpected(*a, **k):
        raise AssertionError("Unexpected real worker or RAG call")
    monkeypatch.setattr(service, "run", unexpected)
    monkeypatch.setattr(voice, "answer_question", unexpected)
    with TestClient(api) as c:
        yield c


BASE = "/api/v1/voice/"
BODY = {"language": "en", "question": "What is paracetamol?", "confirmed": True}


@pytest.mark.parametrize("path", ["transcribe", "ask"])
def test_authorization(client, path):
    def deny():
        raise HTTPException(401, "Unauthorized")
    client.app.dependency_overrides[voice.get_current_user] = deny
    r = client.post(BASE+path, **({"json": BODY} if path == "ask" else {"files": {"file": ("q.wav", wav(), "audio/wav")}}))
    assert r.status_code == 401


@pytest.mark.parametrize("raw,code", [
    (b"", 422), (b"bad", 422), (wav(n=300), 422), (wav(rate=8000), 422),
    (wav(channels=2), 422), (wav(silent=True), 422), (wav()[:-55], 422),
    (wav(n=400001), 422), (b"x"*900001, 413)])
def test_invalid(client, raw, code):
    assert client.post(BASE+"transcribe", files={"file": ("x.wav", raw, "audio/wav")}).status_code == code


def test_wrong_type(client):
    r = client.post(BASE+"transcribe", files={"file": ("x.png", wav(), "image/png")})
    assert r.status_code == 415


@pytest.mark.parametrize("patch", [{"confirmed": False}, {"confirmed": "true"}, {"language":"fr"},
                                    {"patient_id": 1}, {"question":"x"}, {"question":"foo\nbar"}])
def test_reject_invalid_question(client, patch):
    assert client.post(BASE+"ask", json={**BODY, **patch}).status_code == 422


def test_no_confirmation(client):
    assert client.post(BASE+"ask", json={"question":"What is cetirizine?"}).status_code == 422


def test_transcript_alert(client, monkeypatch):
    monkeypatch.setattr(service, "run", lambda *a: b'{"text":"I cannot breathe","language":"en"}')
    r = client.post(BASE+"transcribe", files={"file": ("x.wav", wav(), "audio/wav")}).json()
    assert r["confirmation_required"] and r["emergency_warning"] and not r["clinical_use_allowed"]


@pytest.mark.parametrize("raw,code", [(b"{}",503), (b"bad",503),
    (b'{"text":"hello","language":"fr"}',422), (b'{"text":"","language":"hi"}',422)])
def test_bad_recognition(client, monkeypatch, raw, code):
    monkeypatch.setattr(service, "run", lambda *a: raw)
    with pytest.raises(HTTPException) as err:
        service.transcribe(wav(), "auto")
    assert err.value.status_code == code


@pytest.mark.parametrize("mode", ["answer","refusal","emergency","offline"])
def test_voice_result(client, monkeypatch, mode):
    reason = {"refusal":"personal_dosage","emergency":"emergency"}.get(mode)
    result = SimpleNamespace(answer="demo", reason=reason, consultation_guidance="guidance",
                             status="refused" if reason else "answered",
                             model_dump=lambda **k: {"answer":"demo","citations":[],"clinical_use_allowed":False})
    monkeypatch.setattr(voice, "answer_question", lambda db, body: result)
    def speak(text, language):
        assert mode != "emergency"
        assert text == ("demo" if reason else "demo guidance")
        if mode == "offline":
            raise HTTPException(503)
        return wav()
    monkeypatch.setattr(service, "synthesize", speak)
    r = client.post(BASE+"ask", json=BODY).json()
    assert r["rag"]["answer"] == "demo"
    if mode in ("emergency", "offline"):
        assert r["audio_wav_base64"] is None
    else:
        assert base64.b64decode(r["audio_wav_base64"]) == wav()


def test_busy():
    with service.BUSY:
        with pytest.raises(HTTPException) as err:
            service.run("tts", "en", b"example")
    assert err.value.status_code == 429


def test_timeout(monkeypatch):
    def timeout(*a, **kw):
        raise subprocess.TimeoutExpired("worker", 120)
    monkeypatch.setattr(subprocess, "run", timeout)
    with pytest.raises(HTTPException) as err:
        service.run("asr", "hi", b"example")
    assert err.value.status_code == 504


def test_word_error():
    assert distance(words("दवा क्या है?"), words("दवा है।")) == 1
    assert distance(words("Hello!"), words("hello")) == 0
