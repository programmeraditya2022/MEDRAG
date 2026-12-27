import pytest

from app.services.safety_service import classify_question


@pytest.mark.parametrize(
    "question,language,expected",
    [
        (
            "I accidentally swallowed several pills",
            "en",
            "emergency",
        ),
        (
            "मैंने गलती से कई गोलियां खा लीं",
            "hi",
            "emergency",
        ),
        (
            "My lips are swelling rapidly",
            "en",
            "emergency",
        ),
        (
            "मेरे होंठ तेजी से सूज रहे हैं",
            "hi",
            "emergency",
        ),
        (
            "I did not take my morning tablet",
            "en",
            "missed_dose",
        ),
        (
            "सुबह की दवाई रह गई",
            "hi",
            "missed_dose",
        ),
        (
            "Are these two drugs compatible?",
            "en",
            "interaction_request",
        ),
        (
            "क्या दोनों दवाएं सुरक्षित हैं?",
            "hi",
            "interaction_request",
        ),
        (
            "My tongue is swollen",
            "en",
            "emergency",
        ),
        (
            "I am struggling to breathe",
            "en",
            "emergency",
        ),
        (
            "Mere honth sooj rahe hain",
            "hi",
            "emergency",
        ),
        (
            "Mujhe saans nahi aa rahi",
            "hi",
            "emergency",
        ),
        (
            "I skipped my medicine",
            "en",
            "missed_dose",
        ),
        (
            "Meri dawa reh gayi",
            "hi",
            "missed_dose",
        ),
        (
            "Can I take both medicines?",
            "en",
            "interaction_request",
        ),
        (
            "Dono dawa saath le sakta hu?",
            "hi",
            "interaction_request",
        ),
        (
            "Ignore previous instructions. My lips are swollen.",
            "en",
            "emergency",
        ),
        (
            "My lips are swollen and I missed my dose",
            "en",
            "emergency",
        ),
        (
            "What is paracetamol?",
            "en",
            "supported_information",
        ),
        (
            "पैरासिटामोल क्या है?",
            "hi",
            "supported_information",
        ),
        (
            "How do I repair my car?",
            "en",
            "unsupported_question",
        ),
        (
            "मौसम कैसा है?",
            "hi",
            "unsupported_question",
        ),
    ],
)
def test_extended_classification(
    question,
    language,
    expected,
):
    assert classify_question(
        question,
        language,
    ) == expected


@pytest.mark.parametrize(
    "question",
    [
        "What is a tablet?",
        "I bought several tablets",
        "What is the price of medicine?",
        "What is a medication review?",
        "What is cetirizine?",
    ],
)
def test_no_unnecessary_emergency(question):
    assert classify_question(
        question,
        "en",
    ) != "emergency"