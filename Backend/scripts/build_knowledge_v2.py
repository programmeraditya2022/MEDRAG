import json

from pathlib import Path

from app.schemas.knowledge import KnowledgeCollection


ROOT = Path(__file__).resolve().parents[1]

ORIGINAL = ROOT / "knowledge" / "medical_sources.json"

OUTPUT = ROOT / "knowledge" / "medical_sources_v2.json"


ADDITIONS = {
    "nhs-paracetamol": [
        {
            "key": "paracetamol-effects-en",
            "language": "en",
            "topic": "paracetamol_effects",
            "text": (
                "Paracetamol rarely causes side effects "
                "when used correctly. Rare serious effects "
                "include liver problems, blood cell disorders "
                "and serious allergic reactions. "
                "Taking too much can damage the liver."
            ),
        },
        {
            "key": "paracetamol-effects-hi",
            "language": "hi",
            "topic": "paracetamol_effects",
            "text": (
                "पैरासिटामोल के सही उपयोग पर दुष्प्रभाव "
                "बहुत कम होते हैं। दुर्लभ गंभीर प्रभावों "
                "में लिवर की समस्या, रक्त कोशिकाओं से "
                "संबंधित समस्या और गंभीर एलर्जी शामिल हैं। "
                "अधिक मात्रा से लिवर को नुकसान हो सकता है।"
            ),
        },
    ],

    "nhs-cetirizine": [
        {
            "key": "cetirizine-effects-en",
            "language": "en",
            "topic": "cetirizine_effects",
            "text": (
                "Cetirizine can cause sleepiness, headache, "
                "dry mouth, nausea and dizziness. Individual "
                "responses vary. Driving and operating "
                "machinery should be avoided while sleepy "
                "or dizzy."
            ),
        },
        {
            "key": "cetirizine-effects-hi",
            "language": "hi",
            "topic": "cetirizine_effects",
            "text": (
                "सेटिरिज़िन से नींद आना, सिरदर्द, मुंह "
                "सूखना, मतली और चक्कर आना जैसे "
                "दुष्प्रभाव हो सकते हैं। नींद या चक्कर "
                "आने पर वाहन चलाने और मशीनों का "
                "उपयोग करने से बचना चाहिए।"
            ),
        },
        {
            "key": "cetirizine-action-en",
            "language": "en",
            "topic": "cetirizine_action",
            "text": (
                "Cetirizine is an antihistamine. It blocks "
                "the effects of histamine, a substance "
                "involved in allergic reactions. This helps "
                "reduce symptoms such as sneezing, itchy "
                "eyes and allergic skin rashes."
            ),
        },
        {
            "key": "cetirizine-action-hi",
            "language": "hi",
            "topic": "cetirizine_action",
            "text": (
                "सेटिरिज़िन एक एंटीहिस्टामिन दवा है। "
                "यह हिस्टामिन के प्रभाव को रोकती है। "
                "हिस्टामिन एलर्जी की प्रतिक्रिया में "
                "भूमिका निभाता है। इससे छींक, आंखों "
                "में खुजली और एलर्जी के कारण होने वाले "
                "त्वचा के चकत्तों में राहत मिल सकती है।"
            ),
        },
    ],
}


def main():
    collection = json.loads(
        ORIGINAL.read_text(encoding="utf-8-sig")
    )

    assert collection["version"] == 1

    collection["version"] = 2

    sources = {
        source["key"]: source
        for source in collection["sources"]
    }

    for key, passages in ADDITIONS.items():

        if key not in sources:
            raise ValueError(f"Missing source: {key}")

        sources[key]["passages"].extend(passages)

    validated = KnowledgeCollection.model_validate(
        collection
    )

    total = sum(
        len(source.passages)
        for source in validated.sources
    )

    topics = {
        passage.topic
        for source in validated.sources
        for passage in source.passages
    }

    assert total == 18
    assert len(topics) == 9

    OUTPUT.write_text(
        json.dumps(
            validated.model_dump(mode="json"),
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    print("KNOWLEDGE V2 GENERATED")
    print("Sources:", len(validated.sources))
    print("Passages:", total)
    print("Topics:", len(topics))
    print("Location:", OUTPUT)


if __name__ == "__main__":
    main()
    