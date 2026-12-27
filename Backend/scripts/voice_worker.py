"""One request per process. stdin and stdout are pipes, never filenames."""
import os
import sys
import json
import wave
import io
import contextlib
from voice_models import ASR, CACHE, VOICES, check

os.environ.update(HF_HUB_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1",
                  OMP_NUM_THREADS="4", OPENBLAS_NUM_THREADS="1")


def recognize(data, language):
    import numpy as np
    with wave.open(io.BytesIO(data), "rb") as f:
        pcm = np.frombuffer(f.readframes(f.getnframes()), dtype="<i2").astype(np.float32) / 32768.0
    from faster_whisper import WhisperModel
    model = WhisperModel(str(ASR), device="cpu", compute_type="int8",
                         cpu_threads=4, num_workers=1, local_files_only=True)
    segments, info = model.transcribe(
        pcm, language=None if language == "auto" else language,
        initial_prompt="दवा, दवाओं, गोली, पैरासिटामोल, सेटिरिज़िन, समीक्षा, एलर्जी, खुराक।" if language == "hi" else None,
        beam_size=3, vad_filter=True, condition_on_previous_text=False,
        task="transcribe", word_timestamps=False,
    )
    text = " ".join(s.text.strip() for s in segments if s.text.strip())
    return json.dumps({"text": text, "language": info.language,
                       "language_probability": info.language_probability
                       if language == "auto" else None}, ensure_ascii=True).encode()


def speak(data, language):
    from piper import PiperVoice
    voice = PiperVoice.load(str(CACHE / VOICES[language]), use_cuda=False)
    stream = io.BytesIO()
    with wave.open(stream, "wb") as audio:
        voice.synthesize_wav(data.decode("utf-8"), audio)
    return stream.getvalue()


if __name__ == "__main__":
    job, lang = sys.argv[1:]
    output = os.dup(1)
    if os.name == "nt":
        import msvcrt
        msvcrt.setmode(output, os.O_BINARY)
        msvcrt.setmode(0, os.O_BINARY)
    os.dup2(2, 1)
    check()
    with contextlib.redirect_stdout(sys.stderr):
        raw = sys.stdin.buffer.read()
        result = {"asr": recognize, "tts": speak}[job](raw, lang)
    with os.fdopen(output, "wb") as stream:
        stream.write(result)
