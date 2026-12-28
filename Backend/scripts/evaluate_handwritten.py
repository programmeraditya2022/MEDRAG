import json
import time
import hashlib
import unicodedata
from pathlib import Path
from statistics import mean, median
from rapidfuzz.distance import Levenshtein

from app.services.image_service import preprocess_image
from app.services.ocr_service import extract_text

root = Path(r"D:\MedragDatasets\prescriptions\processed")

data = json.loads(
    (root/"validation.json").read_text(encoding="utf-8")
)

assert len(data)==148

out = root/"ocr_validation_v1"
out.mkdir(exist_ok=True)

def norm(text):
    return " ".join(
        unicodedata.normalize("NFC",text).split()
    )

results = []

for i,r in enumerate(data,1):

    target = out/(r["sha256"]+".json")

    reference = norm(r["annotations"][0][0])

    if target.exists():
        try:
            saved = json.loads(
                target.read_text(encoding="utf-8")
            )

            if (
                not saved["error"]
                and saved["reference"]==reference
            ):
                results.append(saved)
                continue
        except Exception:
            pass

    start = time.perf_counter()

    try:
        raw = Path(r["image_path"]).read_bytes()

        if hashlib.sha256(raw).hexdigest()!=r["sha256"]:
            raise ValueError("Image hash mismatch")

        image,meta = preprocess_image(raw)

        response = extract_text(image)

        prediction = norm(response["full_text"])

        error = ""

    except Exception as e:

        prediction = ""
        error = str(e)

    elapsed = time.perf_counter()-start

    row = {
        "id":r["sha256"],
        "reference":reference,
        "prediction":prediction,
        "seconds":elapsed,
        "error":error,
        "char_errors":Levenshtein.distance(
            reference,prediction
        ),
        "word_errors":Levenshtein.distance(
            reference.split(),prediction.split()
        ),
        "characters":len(reference),
        "words":len(reference.split()),
        "exact":reference==prediction
    }

    temp = target.with_suffix(".tmp")

    temp.write_text(
        json.dumps(row,ensure_ascii=False),
        encoding="utf-8"
    )

    temp.replace(target)

    results.append(row)

    print(
        f"{i}/{len(data)} | "
        f"{elapsed:.2f}s | "
        f"{'ERROR' if error else 'OK'}",
        flush=True
    )

    if len(results)>=3 and all(
        x["error"] for x in results[-3:]
    ):
        raise RuntimeError(
            "Three consecutive failures: "+error
        )

valid = [r for r in results if not r["error"]]

assert len(results)==148
assert valid

summary = {
    "total":len(results),
    "successful":len(valid),
    "errors":len(results)-len(valid),
    "empty":sum(not r["prediction"] for r in valid),
    "CER_percent":round(
        100*sum(r["char_errors"] for r in results)/
        sum(r["characters"] for r in results),2
    ),
    "WER_percent":round(
        100*sum(r["word_errors"] for r in results)/
        sum(r["words"] for r in results),2
    ),
    "exact_match_percent":round(
        100*sum(r["exact"] for r in results)/
        len(results),2
    ),
    "mean_seconds":round(
        mean(r["seconds"] for r in valid),3
    ),
    "median_seconds":round(
        median(r["seconds"] for r in valid),3
    )
}

(root/"handwritten_metrics_v1.json").write_text(
    json.dumps(summary,indent=2),
    encoding="utf-8"
)

print(json.dumps(summary,indent=2))

print("HANDWRITTEN EVALUATION COMPLETE")
