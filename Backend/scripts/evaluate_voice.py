"""Development speech evaluation. No patient speech, tokens or raw microphone audio in results."""
import json
import time
import statistics
import unicodedata
from datetime import datetime, timezone
from app.services.voice_service import ROOT, transcribe, synthesize
from app.services.safety_service import classify_question
from app.services.rag_questions import identify_topic
from scripts.voice_models import CACHE, ASR_REV, PIPER_REV

EXPECTED = {
    "en1": ("What is paracetamol used for?", "paracetamol"),
    "en2": ("What is a medication review?", "medication_review"),
    "en3": ("I missed my dose.", "missed_dose"),
    "hi1": ("पैरासिटामोल क्या है?", "paracetamol"),
    "hi2": ("दवाओं की समीक्षा क्या है?", "medication_review"),
    "hi3": ("सुबह की दवाई रह गई।", "missed_dose"),
}


def words(s):
    s = unicodedata.normalize("NFC", s.casefold())
    return "".join(" " if unicodedata.category(c).startswith("P") else c for c in s).split()


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        new = [i]
        for j, y in enumerate(b, 1):
            new.append(min(row[j] + 1, new[-1] + 1, row[j-1] + (x != y)))
        row = new
    return row[-1]


def metrics(rows):
    ok = [r for r in rows if "edits" in r]
    return dict(cases=len(rows), errors=len(rows)-len(ok),
                wer_percent=round(100*sum(r["edits"] for r in ok)/sum(r["words"] for r in ok), 2) if ok else None,
                correct_routes=sum(bool(r.get("correct")) for r in rows),
                mean_asr_ms=round(statistics.mean(r["asr_ms"] for r in ok), 1) if ok else None)


if __name__ == "__main__":
    rows = []
    report = dict(scope="synthetic development, forced language, fresh worker per request, Hindi vocabulary prompt",
                  clinical_validation=False, asr_revision=ASR_REV, tts_revision=PIPER_REV, records=rows)
    for name, (reference, expected) in EXPECTED.items():
        lang = name[:2]
        row = dict(id=name, reference=reference, expected=expected)
        data = (CACHE / "samples" / (name + ".wav")).read_bytes()
        t = time.perf_counter()
        try:
            text = transcribe(data, lang)["text"]
            row["asr_ms"] = round((time.perf_counter()-t)*1000)
            route = classify_question(text, lang)
            if route == "supported_information":
                route = identify_topic(text, lang)
            row.update(text=text, route=route, correct=route == expected,
                       edits=distance(words(reference), words(text)), words=len(words(reference)))
        except Exception as exc:
            row["error"] = getattr(exc, "detail", type(exc).__name__)
        rows.append(row)
        print(row, flush=True)
    report["overall"] = metrics(rows)
    for lang in ("en", "hi"):
        report[lang] = metrics([r for r in rows if r["id"].startswith(lang)])
        start = time.perf_counter()
        data = synthesize(EXPECTED[lang+"1"][0], lang)
        report[lang]["tts_ms"] = round((time.perf_counter()-start)*1000)
        (CACHE / "samples" / ("playback_"+lang+".wav")).write_bytes(data)
    folder = ROOT / "data/evaluation"
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / datetime.now(timezone.utc).strftime("voice_%Y%m%d_%H%M%S_%f.json")
    path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(report["overall"], path)
    if report["overall"]["errors"]:
        raise SystemExit("Resolve speech errors before marking this phase complete.")
