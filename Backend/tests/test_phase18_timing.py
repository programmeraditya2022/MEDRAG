import pytest

from app.services.extraction_service import (
    explicit_times,
    extract_medications,
)


@pytest.mark.parametrize(
    "text,expected",
    [
        ("Timing: 08:00 and 20:00", "08:00, 20:00"),
        ("8:00 AM and 8:00 PM", "08:00, 20:00"),
        ("08:00, 14:00, 20:00", "08:00, 14:00, 20:00"),
        ("12:00 AM", "00:00"),
        ("12:00 PM", "12:00"),
        ("09:30", "09:30"),
        ("23:59", "23:59"),
        ("00:00", "00:00"),
        ("Timing: 06:00; 18:00", "06:00, 18:00"),
        ("7:30 am", "07:30"),
        ("7:30 pm", "19:30"),
    ],
)
def test_valid_timing(text, expected):
    assert explicit_times(text) == expected


@pytest.mark.parametrize(
    "text",
    [
        "25:00",
        "24:00",
        "08:60",
        "00:30 PM",
        "13:00 AM",
        "08:00 and 08:00",
        "08:00 or 20:00",
        "08:00 and 8:00 PM",
        "twice daily",
        "three times daily",
        "after food",
        "at bedtime",
        "morning",
        "as needed",
        "08:00 unless advised",
        "Not specified",
        "",
    ],
)
def test_invalid_timing(text):
    assert explicit_times(text) is None


def extract(line, score=0.99):

    lines = [
        "Demo Paracetamol 500 mg tablet",
        "1 tablet twice daily for 5 days",
        line,
    ]

    regions = []

    for i, text in enumerate(lines):

        y = 40 * i

        regions.append({
            "text": text,
            "recognition_score": score,
            "bounding_box": [
                [10, y],
                [500, y],
                [500, y + 30],
                [10, y + 30],
            ],
        })

    result = extract_medications(
        "",
        {"regions": regions},
        [],
    )

    assert len(result["items"]) == 1

    return result["items"][0]


def test_complete_timing_extraction():

    item = extract("Timing: 08:00 and 20:00")

    timing = item["fields"]["timing"]

    assert len(timing) == 1
    assert timing[0]["value"] == "08:00, 20:00"

    assert timing[0]["evidence"][0]["text"] == (
        "Timing: 08:00 and 20:00"
    )


def test_low_confidence_timing():

    item = extract("Timing: 08:00", 0.40)

    assert not item["fields"]["timing"]
    assert "timing_requires_review" in item["issues"]


def test_invalid_time_requires_review():

    item = extract("Timing: 29:00")

    assert not item["fields"]["timing"]
    assert "timing_requires_review" in item["issues"]


def test_no_invented_clock_time():

    item = extract("twice daily")

    assert not item["fields"]["timing"]


def test_duplicate_time_rejected():

    item = extract("Timing: 08:00 and 08:00")

    assert not item["fields"]["timing"]
