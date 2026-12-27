import io
import os
import subprocess
import threading
import wave
import json
from pathlib import Path

from fastapi import HTTPException

ROOT = Path(__file__).resolve().parents[2]
PYTHON = ROOT / ".venv-voice" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
WORKER = ROOT / "scripts/voice_worker.py"
MAX_BYTES = 900000
BUSY = threading.BoundedSemaphore(1)


def validate_wav(data):
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "Maximum WAV file size is 900000 bytes")
    try:
        with wave.open(io.BytesIO(data), "rb") as f:
            n = f.getnframes()
            if (f.getnchannels(), f.getsampwidth(), f.getframerate(), f.getcomptype()) != (1, 2, 16000, "NONE"):
                raise HTTPException(422, "Use 16 kHz mono PCM16 WAV")
            if not 8000 <= n <= 400000:
                raise HTTPException(422, "Record between 0.5 and 25 seconds")
            pcm = f.readframes(n)
            if len(pcm) != n * 2 or not any(pcm):
                raise HTTPException(422, "Incomplete or silent audio")
    except (wave.Error, EOFError, ValueError, OverflowError):
        raise HTTPException(422, "Invalid WAV") from None
    # Rebuild from PCM. Do not send arbitrary container metadata to the decoder.
    out = io.BytesIO()
    with wave.open(out, "wb") as f:
        f.setparams((1, 2, 16000, 0, "NONE", "not compressed"))
        f.writeframes(pcm)
    return out.getvalue()


def run(job, language, data):
    if not BUSY.acquire(blocking=False):
        raise HTTPException(429, "Speech worker busy")
    try:
        result = subprocess.run(
            [str(PYTHON), "-X", "utf8", str(WORKER), job, language],
            input=data, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            timeout=120, cwd=ROOT, check=True,
        )
        return result.stdout
    except subprocess.TimeoutExpired:
        raise HTTPException(504, "Speech worker timed out") from None
    except (OSError, subprocess.CalledProcessError):
        raise HTTPException(503, "Check voice environment and offline models") from None
    finally:
        BUSY.release()


def transcribe(data, language):
    raw = run("asr", language, validate_wav(data))
    try:
        item = json.loads(raw)
        if not isinstance(item, dict) or not isinstance(item.get("text"), str):
            raise ValueError
        text = item["text"].strip()
        if not 3 <= len(text) <= 250 or any(ord(c) < 32 for c in text):
            raise HTTPException(422, "No usable transcript. Repeat or type the question.")
        if item.get("language") not in ("en", "hi"):
            raise HTTPException(422, "Select English or Hindi and try again")
        return {"text": text, "language": item["language"],
                "language_probability": item.get("language_probability")}
    except (ValueError, TypeError):
        raise HTTPException(503, "Invalid speech worker response") from None


def synthesize(text, language):
    if not 1 <= len(text) <= 3000:
        raise HTTPException(422, "Unsupported speech length")
    data = run("tts", language, text.encode("utf-8"))
    try:
        with wave.open(io.BytesIO(data), "rb") as f:
            if f.getnframes() < 1 or f.getnchannels() != 1 or f.getsampwidth() != 2:
                raise ValueError
            if len(f.readframes(f.getnframes())) != f.getnframes() * 2:
                raise ValueError
    except (wave.Error, EOFError, ValueError, OverflowError):
        raise HTTPException(503, "Invalid synthesized WAV") from None
    return data
