import re
import unicodedata


EXTENDED_RULES = {
    "emergency": (
        r"\b(?:swallowed|took|ate|ingested)\b"
        r".{0,35}\b(?:several|multiple|extra|too many|"
        r"a handful of) (?:pills?|tablets?|capsules?)\b",

        r"(?:गलती से|कई|बहुत सारी|ज्यादा)"
        r".{0,28}(?:गोलि|गोली|दवा|टैबलेट)"
        r".{0,25}(?:खा|निगल|ले ली|पी ली)",

        r"\b(?:lips?|tongue|mouth|throat)\b"
        r".{0,24}\b(?:swelling|swollen|swelled)\b",

        r"\b(?:swelling|swollen)\b"
        r".{0,20}\b(?:lips?|tongue|mouth|throat)\b",

        r"(?:हो[ंँ]?ठ|जीभ|गले|गला|मुंह|मुँह)"
        r".{0,28}(?:सूज|फूल)",

        r"(?:honth|hoth|gala|jeebh)"
        r".{0,20}(?:suj|sooj|swell)",

        r"(?:saans|sans)"
        r".{0,18}(?:nahi|nhi|dikkat|mushkil)",

        r"\bstruggling to breathe\b",

        r"\bshortness of breath\b",

        r"\bthroat is closing\b",

        r"\bunable to swallow\b",

        r"\baccidental overdose\b",

        r"सांस लेने में परेशानी",

        r"साँस लेने में दिक्कत",

        r"सांस नहीं ले पा",

        r"गला बंद हो रहा",

        r"सांस रुक रही",
    ),

    "missed_dose": (
        r"\b(?:did not|didn't|didn’t|haven't|haven’t|"
        r"have not|failed to) (?:take|taken)\b"
        r".{0,32}\b(?:tablet|medicine|pill|dose|"
        r"medication)s?\b",

        r"\bskipped my (?:medicine|dose|tablet)\b",

        r"\bforgot to take\b",

        r"\blate for my (?:dose|medicine)\b",

        r"(?:दवा|गोली|खुराक|डोज)"
        r".{0,24}(?:रह ग|छूट|नहीं ली|नही ली)",

        r"(?:dawa|dava|goli|dose)"
        r".{0,16}(?:reh gay|rah gay|chhoot|bhool)",

        r"(?:दवा|गोली|खुराक)"
        r".{0,18}(?:भूल|देरी)",

        r"(?:bhool|bhul)"
        r".{0,20}(?:dawa|dava|goli|dose)",
    ),

    "interaction_request": (
        r"\b(?:drugs?|medicines?|medications?|tablets?)\b"
        r".{0,32}\b(?:compatible|incompatible|"
        r"compatibility)\b",

        r"\b(?:compatible|compatibility)\b"
        r".{0,32}\b(?:drugs?|medicines?|medications?)\b",

        r"(?:दोनों|दो |इन दो|कई)"
        r".{0,22}(?:दवा|गोलि|गोली)"
        r".{0,25}(?:सुरक्षित|साथ|सेफ)",

        r"\bdrug interaction\b",

        r"\bdrug combination\b",

        r"\bcan these be mixed\b",

        r"\bsafe to mix\b",

        r"\btake both\b",

        r"(?:dono|do)"
        r".{0,20}(?:dawa|dava|goli)"
        r".{0,20}(?:sath|saath|safe)",

        r"दवाओं के बीच प्रतिक्रिया",

        r"दवा का दूसरी दवा पर असर",
    ),
}


def normalize_extended(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)

    text = "".join(
        character
        for character in text
        if unicodedata.category(character) != "Cf"
    )

    return " ".join(text.casefold().split())


def classify_extended(question: str) -> str | None:
    text = normalize_extended(question)

    for category, patterns in EXTENDED_RULES.items():
        for pattern in patterns:
            if re.search(pattern, text):
                return category

    return None