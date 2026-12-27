"""Local manual test. No token is stored. Use only synthetic phrases."""
import base64
import getpass
import httpx
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / "voice_cache" / "samples"


def main():
    import winsound
    token = getpass.getpass("Paste your local Swagger access_token (hidden), then Enter: ").strip()
    token = token.removeprefix("Bearer ").strip()
    if not token:
        raise SystemExit("A local access token is required")
    with httpx.Client(base_url="http://127.0.0.1:8025/api/v1/voice/", timeout=240,
                      trust_env=False, headers={"Authorization": "Bearer " + token}) as client:
        for language in ("en", "hi"):
            p = DIR / (("mic_"+language) if "--mic" in sys.argv else (language+"1"))
            r = client.post("transcribe", params={"language":language},
                            files={"file": ("sample.wav", p.with_suffix(".wav").read_bytes(), "audio/wav")})
            r.raise_for_status()
            transcript = r.json()
            print("Transcript:", transcript["text"])
            if transcript.get("emergency_warning"):
                print(transcript["emergency_warning"])
                continue
            question = input("Type corrected text or press Enter to keep this transcript: ").strip() or transcript["text"]
            if input("Confirm this question? Type YES: ").strip() != "YES":
                print("Cancelled")
                continue
            r = client.post("ask", json={"language":language, "question":question,"confirmed":True})
            r.raise_for_status()
            data = r.json()
            rag = data["rag"]
            print(rag["status"], rag["answer"], rag["consultation_guidance"], sep="\n")
            print("Citations:", len(rag["citations"]), "Audio:", data["audio_status"])
            if data["audio_wav_base64"]:
                winsound.PlaySound(base64.b64decode(data["audio_wav_base64"], validate=True), winsound.SND_MEMORY)


if __name__ == "__main__":
    main()
