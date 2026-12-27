import unicodedata


QUESTIONS = {
    "paracetamol": {
        "en": [
            "What is paracetamol used for?",
            "What is the purpose of paracetamol?",
            "What is paracetamol?",
        ],
        "hi": [
            "पैरासिटामोल का उपयोग किस लिए होता है?",
            "पैरासिटामोल क्या है?",
        ],
    },

    "cetirizine": {
        "en": [
            "What is cetirizine used for?",
            "What is the purpose of cetirizine?",
            "What is cetirizine?",
        ],
        "hi": [
            "सेटिरिज़िन का उपयोग किस लिए होता है?",
            "सेटिरिज़िन क्या है?",
        ],
    },

    "medication_list": {
        "en": [
            "Why should I maintain a medication list?",
            "What should a medication list contain?",
        ],
        "hi": [
            "दवाओं की सूची क्यों रखनी चाहिए?",
            "दवाओं की सूची में क्या होना चाहिए?",
        ],
    },

    "medication_review": {
        "en": [
            "What is a medication review?",
            "Why should medicines be reviewed?",
        ],
        "hi": [
            "दवाओं की समीक्षा क्या है?",
            "दवाओं की समीक्षा क्यों करनी चाहिए?",
        ],
    },

    "medication_safety": {
        "en": [
            "What should I ask before starting a new medicine?",
            "What information should I know before starting medication?",
        ],
        "hi": [
            "नई दवा शुरू करने से पहले क्या पूछना चाहिए?",
            "नई दवा के बारे में क्या जानकारी लेनी चाहिए?",
        ],
    },

    "allergies": {
        "en": [
            "Why should I record my allergies?",
            "Should allergies be included in medication records?",
        ],
        "hi": [
            "एलर्जी की जानकारी क्यों दर्ज करनी चाहिए?",
            "दवाओं के रिकॉर्ड में एलर्जी की जानकारी क्यों रखें?",
        ],
    },
}


REFUSALS = {
    "en": (
        "I do not have sufficient verified evidence "
        "to answer this question. Please consult a "
        "qualified healthcare professional."
    ),

    "hi": (
        "इस प्रश्न का उत्तर देने के लिए पर्याप्त "
        "सत्यापित जानकारी उपलब्ध नहीं है। "
        "कृपया योग्य स्वास्थ्य विशेषज्ञ से परामर्श करें।"
    ),
}


def normalize_question(value):
    value = unicodedata.normalize("NFC", value)

    value = " ".join(
        value.casefold().split()
    )

    return value.rstrip("?.!।").strip()


def identify_topic(question, language):
    normalized = normalize_question(question)

    for topic, translations in QUESTIONS.items():
        for candidate in translations[language]:
            if normalize_question(candidate) == normalized:
                return topic

    from app.services.phrasing import match_phrase

    return match_phrase(
        normalized,
        language,
    )


def available_questions(language):
    return [
        {
            "topic": topic,
            "questions": translations[language],
        }
        for topic, translations in QUESTIONS.items()
    ]