"""Offline, synthetic test data. --mic saves only your chosen demo phrase locally."""
import io
import sys
import subprocess
import wave
import numpy as np
from voice_models import CACHE, ROOT

DEST = CACHE / "samples"
DEST.mkdir(parents=True, exist_ok=True)
SAMPLES = {
    "en1": "What is paracetamol used for?",
    "en2": "What is a medication review?",
    "en3": "I missed my dose.",
    "hi1": "पैरासिटामोल क्या है?",
    "hi2": "दवाओं की समीक्षा क्या है?",
    "hi3": "सुबह की दवाई रह गई।",
}


def save(name, pcm):
    p = DEST / (name + ".wav")
    with wave.open(str(p), "wb") as f:
        f.setparams((1, 2, 16000, 0, "NONE", "not compressed"))
        f.writeframes(pcm)
    print(p, flush=True)


if __name__ == "__main__":
    if sys.argv[1:] == ["--mic"]:
        import sounddevice as sd
        for lang in ("en", "hi"):
            input(f"Press Enter, then say this within 6 seconds: {SAMPLES[lang+'1']} ")
            data = sd.rec(96000, samplerate=16000, channels=1, dtype="int16", blocking=True)
            save("mic_" + lang, data.tobytes())
    else:
        for name, phrase in SAMPLES.items():
            result = subprocess.run([sys.executable, "-X", "utf8", str(ROOT / "scripts/voice_worker.py"),
                                     "tts", name[:2]], input=phrase.encode(), stdout=subprocess.PIPE,
                                    timeout=120, check=True)
            with wave.open(io.BytesIO(result.stdout), "rb") as f:
                rate = f.getframerate()
                samples = np.frombuffer(f.readframes(f.getnframes()), dtype="<i2")
            converted = np.interp(np.arange(0, len(samples), rate / 16000),
                                  np.arange(len(samples)), samples)
            save(name, converted.astype("<i2").tobytes())
