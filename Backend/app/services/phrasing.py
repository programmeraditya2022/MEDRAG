import re
import unicodedata


MEDICINE_NAMES = {
    "paracetamol": (
        "paracetamol|acetaminophen|"
        "पैरासिटामोल|पेरासिटामोल"
    ),
    "cetirizine": (
        "cetirizine|सेटिरिज़िन|"
        "सेटिरिजिन|सिटिरिज़िन"
    ),
}


QUESTION_PATTERNS = {
    "": (
        r"what does @ do|"
        r"what is @ for|"
        r"what are the uses of @|"
        r"uses of @|"
        r"explain @|"
        r"tell me about @|"
        r"why is @ used|"
        r"what is @ used for|"
        r"what is the use of @|"
        r"what is @|"
        r"@ uses|"
        r"@ किस काम (?:की है|आती है|आता है)|"
        r"@ के उपयोग|"
        r"@ (?:का )?क्या काम है|"
        r"@ किस लिए इस्तेमाल होती है|"
        r"@ क्या है|"
        r"@ kis (?:kaam|kam) "
        r"(?:ki hai|aati hai|aata hai)|"
        r"@ kya hai|"
        r"@ ka use kya hai|"
        r"@ ka kya kaam hai"
    ),

    "_effects": (
        r"(?:what are (?:the )?(?:common )?)?"
        r"side effects of @|"
        r"@ (?:ke )?side effects"
        r"(?: kya hain| kya hai)?|"
        r"what side effects (?:can|does) @ "
        r"(?:cause|have)|"
        r"does @ have side effects|"
        r"@ के (?:दुष्प्रभाव|साइड इफेक्ट)"
        r"(?: क्या हैं| क्या है)?"
    ),

    "_action": (
        r"how does @ work|"
        r"how @ works|"
        r"@ कैसे काम करती है|"
        r"@ कैसे काम करता है|"
        r"@ kaise kaam karti hai|"
        r"@ kaise kaam karta hai"
    ),
}


GENERAL_PATTERNS = {
    "medication_list": (
        r"what goes (?:in|on) a medication list|"
        r"why keep a medication list|"
        r"what should a medicine list contain|"
        r"दवाओं की लिस्ट में क्या लिखें|"
        r"दवाओं की सूची क्यों बनाएं"
    ),

    "medication_review": (
        r"what is a medicine review|"
        r"explain medication review|"
        r"why review medicines|"
        r"दवा की समीक्षा क्या है"
    ),

    "medication_safety": (
        r"what should i ask about a new medicine|"
        r"what should i know about a new medicine|"
        r"नई दवा के बारे में क्या पूछें"
    ),

    "allergies": (
        r"why list my allergies|"
        r"why should i document my allergies|"
        r"एलर्जी की जानकारी क्यों लिखें"
    ),
}


def normalize_phrase(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)

    text = "".join(
        character
        for character in text
        if unicodedata.category(character) != "Cf"
    )

    text = " ".join(text.casefold().split())

    text = text.rstrip("?.!।").strip()

    return re.sub(
        r"^(?:please |कृपया |kripya )",
        "",
        text,
    )


def match_phrase(
    text: str,
    language: str,
) -> str | None:

    if language not in {"en", "hi"}:
        return None

    text = normalize_phrase(text)

    for drug, aliases in MEDICINE_NAMES.items():

        for suffix, pattern in QUESTION_PATTERNS.items():

            if suffix == "_action" and drug != "cetirizine":
                continue

            expression = pattern.replace(
                "@",
                f"(?:{aliases})",
            )

            if re.fullmatch(expression, text):
                return drug + suffix

    for topic, pattern in GENERAL_PATTERNS.items():

        if re.fullmatch(pattern, text):
            return topic

    return None