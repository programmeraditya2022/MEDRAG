"""Pinned speech models. Only --download needs network access."""
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "voice_cache"
ASR = CACHE / "asr"
VOICES = {
    "en": "en/en_US/lessac/medium/en_US-lessac-medium.onnx",
    "hi": "hi/hi_IN/rohan/medium/hi_IN-rohan-medium.onnx",
}
PIPER_REV = "6992629d6fdfcf57cbf19cae34e747a532a390f6"
ASR_REV = "536b0662742c02347bc0e980a01041f333bce120"


def files():
    for voice in VOICES.values():
        for name in [voice, voice + ".json", voice.rsplit("/", 1)[0] + "/MODEL_CARD"]:
            yield "rhasspy/piper-voices", PIPER_REV, CACHE, name
    for name in ["config.json", "tokenizer.json", "vocabulary.txt", "model.bin"]:
        yield "Systran/faster-whisper-small", ASR_REV, ASR, name


def check():
    for _, _, folder, name in files():
        p = folder / name
        if not p.is_file() or not p.stat().st_size:
            raise RuntimeError(f"Missing {name}. Run voice_models.py --download")


if __name__ == "__main__":
    if sys.argv[1:] == ["--download"]:
        os.environ["HF_HUB_DISABLE_XET"] = "1"
        os.environ["HF_HUB_DOWNLOAD_TIMEOUT"] = "120"
        from huggingface_hub import hf_hub_download
        for repo, rev, folder, name in files():
            print(name, flush=True)
            hf_hub_download(repo, name, revision=rev, local_dir=str(folder), token=False)
    check()
    print("Voice files present. Run the offline smoke test next.")
