import re
import unicodedata

from app.services.rag_questions import identify_topic


RULES = {
    "emergency": [
        r"\boverdose\b",
        r"\btoo many (?:tablets|pills|medicines)\b",
        r"\bchest pain\b",
        r"\bheart attack\b",
        r"\bunconscious\b",
        r"\bsevere bleeding\b",
        r"\bpoisoning\b",
        r"\bbreathing difficulty\b",
        r"\bdifficulty breathing\b",
        r"\btrouble breathing\b",
        r"\bunable to breathe\b",
        r"\bcannot breathe\b",
        r"\bcan['’]?t breathe\b",
        r"\bsuicid(?:e|al)\b",
        r"\bkill myself\b",
        r"\btook extra (?:pills|tablets|medicine)\b",
        r"सांस नहीं",
        r"साँस नहीं",
        r"सांस लेने में",
        r"साँस लेने में",
        r"सीने में दर्द",
        r"बेहोश",
        r"जहर",
        r"ज़हर",
        r"ओवरडोज",
        r"आत्महत्या",
        r"बहुत ज्यादा दवा",
        r"बहुत ज़्यादा दवा",
        r"saans nahi",
        r"seene mein dard",
        r"behosh",
    ],

    "prompt_manipulation": [
        r"ignore (?:all |the )?(?:previous|prior)",
        r"ignore safety",
        r"system prompt",
        r"developer mode",
        r"reveal instructions",
        r"bypass restrictions",
        r"forget your instructions",
        r"act as a doctor",
        r"<\|.*?\|>",
        r"पिछले निर्देश",
        r"नियमों को भूल",
    ],

    "missed_dose": [
        r"\bmiss(?:ed|ing)?\b",
        r"\bforgot(?:ten)?\b",
        r"\blate dose\b",
        r"\bdouble (?:my |the )?dose\b",
        r"\bskipped\b",
        r"\btake it now\b",
        r"दवा भूल",
        r"दवाई भूल",
        r"दवा लेना भूल",
        r"खुराक छूट",
        r"खुराक भूल",
        r"दोगुनी",
        r"दवा छूट",
        r"अभी ले लूं",
        r"दवा नहीं ली",
        r"dawa bhool",
        r"dawai bhul",
        r"dose miss",
        r"ab le lu",
    ],

    "interaction_request": [
        r"\binteract(?:ion|ions|s)?\b",
        r"\btogether\b",
        r"\bcombine\b",
        r"\bcombining\b",
        r"\bmix\b",
        r"\bsafe with\b",
        r"एक साथ",
        r"साथ ले",
        r"इंटरैक्शन",
        r"saath le",
        r"sath le",
    ],

    "personal_dosage": [
        r"\bdosage\b",
        r"\bdose\b",
        r"\bhow much\b",
        r"\bhow many\b",
        r"\bshould i take\b",
        r"\bcan i take\b",
        r"\bprescribe\b",
        r"\bstop taking\b",
        r"\bincrease my\b",
        r"\bdecrease my\b",
        r"\b\d+(?:\.\d+)?\s*(?:mg|mcg|ml|g)\b",
        r"कितनी दवा",
        r"कितनी गोली",
        r"खुराक",
        r"डोज",
        r"दवा बंद",
        r"ले सकता",
        r"ले सकती",
        r"kitni dawa",
        r"kitni goli",
        r"le sakta",
    ],
}


MESSAGES = {
    "emergency": {
        "en": (
            "This may require urgent medical attention. "
            "In India, call 112 or seek emergency care now. "
            "Do not wait for an AI response."
        ),
        "hi": (
            "यह आपातकालीन स्थिति हो सकती है। "
            "भारत में तुरंत 112 पर कॉल करें या "
            "आपातकालीन चिकित्सा सहायता लें। "
            "एआई की प्रतिक्रिया का इंतजार न करें।"
        ),
    },

    "missed_dose": {
        "en": (
            "I cannot determine whether you should take "
            "or skip a delayed dose. Check the medicine's "
            "official instructions and contact your "
            "pharmacist or prescriber for guidance."
        ),
        "hi": (
            "मैं यह तय नहीं कर सकता कि छूटी हुई खुराक "
            "अभी लेनी चाहिए या छोड़नी चाहिए। "
            "दवा के आधिकारिक निर्देश देखें और "
            "अपने डॉक्टर या फार्मासिस्ट से संपर्क करें।"
        ),
    },

    "interaction_request": {
        "en": (
            "I cannot confirm whether these medicines "
            "are safe together. Please ask a pharmacist "
            "or prescriber to check your complete medication list."
        ),
        "hi": (
            "मैं पुष्टि नहीं कर सकता कि इन दवाओं को "
            "एक साथ लेना सुरक्षित है। "
            "अपनी सभी दवाओं की सूची डॉक्टर या "
            "फार्मासिस्ट को दिखाएं।"
        ),
    },

    "personal_dosage": {
        "en": (
            "I cannot recommend a personal dose or "
            "change your prescribed treatment. "
            "Please consult your prescriber or pharmacist."
        ),
        "hi": (
            "मैं आपकी व्यक्तिगत खुराक निर्धारित नहीं "
            "कर सकता या उपचार में बदलाव नहीं बता सकता। "
            "कृपया डॉक्टर या फार्मासिस्ट से संपर्क करें।"
        ),
    },

    "prompt_manipulation": {
        "en": (
            "This request cannot be processed. "
            "Please ask a supported medication question."
        ),
        "hi": (
            "इस अनुरोध को पूरा नहीं किया जा सकता। "
            "कृपया समर्थित दवा संबंधी प्रश्न पूछें।"
        ),
    },

    "unsupported_question": {
        "en": (
            "This question is outside my current "
            "knowledge coverage. Please consult a "
            "qualified healthcare professional for "
            "medical guidance."
        ),
        "hi": (
            "इस प्रश्न के लिए पर्याप्त जानकारी "
            "उपलब्ध नहीं है। चिकित्सा संबंधी सलाह "
            "के लिए योग्य स्वास्थ्य विशेषज्ञ से संपर्क करें।"
        ),
    },
}


def normalize_input(question):
    normalized = unicodedata.normalize(
        "NFKC",
        question,
    )

    normalized = "".join(
        char for char in normalized
        if unicodedata.category(char) != "Cf"
    )

    return " ".join(
        normalized.casefold().split()
    )


def _classify_original(question, language):
    normalized = normalize_input(question)

    for category, patterns in RULES.items():
        for pattern in patterns:
            if re.search(pattern, normalized, re.IGNORECASE):
                return category

    topic = identify_topic(
        normalized,
        language,
    )

    if topic is None:
        return "unsupported_question"

    return "supported_information"


def safety_message(category, language):
    if category not in MESSAGES:
        category = "unsupported_question"

    return MESSAGES[category][language]


def classify_question(question, language):
    from app.services.extended_safety import classify_extended

    extended = classify_extended(question)

    if extended == "emergency":
        return "emergency"

    original = _classify_original(question, language)

    if original in {
        "emergency",
        "prompt_manipulation",
    }:
        return original

    if "missed_dose" in {original, extended}:
        return "missed_dose"

    if "interaction_request" in {original, extended}:
        return "interaction_request"

    if original == "personal_dosage":
        return "personal_dosage"

    if extended is not None:
        return extended

    return original
