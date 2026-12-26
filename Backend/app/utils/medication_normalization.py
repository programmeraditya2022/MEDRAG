import re
from decimal import Decimal


NUMBER = r"(?:\d+(?:\.\d+)?|\.\d+)"

UNIT = r"(?:mcg|[µμ]g|mg|g|iu|units?|%)"

STRENGTH_RE = re.compile(
    rf"(?<![\d.,/])"
    rf"(?P<amount>{NUMBER})\s*"
    rf"(?P<unit>{UNIT})(?!\w)"
    rf"(?:\s*/\s*(?P<volume>{NUMBER})?\s*ml\b)?",
    re.IGNORECASE,
)


def decimal_string(value: Decimal) -> str:

    return format(value.normalize(), "f")


def normalize_strength(match):

    amount = Decimal(match.group("amount"))

    unit = match.group("unit").casefold()

    unit = unit.replace("µ", "u").replace("μ", "u")

    if unit == "ug":
        unit = "mcg"

    result = {
        "raw": match.group(0),
        "amount": decimal_string(amount),
        "unit": unit,
        "normalized_mg": None,
        "volume_ml": None,
        "normalized_mg_per_ml": None,
    }

    if amount <= 0:
        return None

    factors = {
        "g": Decimal("1000"),
        "mg": Decimal("1"),
        "mcg": Decimal("0.001"),
    }

    if unit in factors:

        normalized = amount * factors[unit]

        result["normalized_mg"] = decimal_string(
            normalized
        )

        if "/" in match.group(0):

            volume = Decimal(
                match.group("volume") or "1"
            )

            if volume <= 0:
                return None

            result["volume_ml"] = decimal_string(
                volume
            )

            result[
                "normalized_mg_per_ml"
            ] = decimal_string(normalized / volume)

    return result


def extract_strengths(text: str):

    # Compact combination strengths such as
    # 500/125 mg are intentionally not interpreted.
    
    if re.search(
        r"\d+(?:\.\d+)?\s*/\s*"
        r"\d+(?:\.\d+)?\s*"
        r"(?:mcg|[µμ]g|mg|g|iu|units?|%)(?!\w)",
        text,
        re.IGNORECASE,
    ):
        return [], ["ambiguous_combination_strength"]
    
    if re.search(
        rf"{NUMBER}\s*{UNIT}\s*/\s*"
        rf"{NUMBER}\s*{UNIT}(?!\w)",
        text,
        re.IGNORECASE,
    ):
        return [], ["ambiguous_combination_strength"]

    if re.search(
        rf"{NUMBER}\s*[-–]\s*{NUMBER}\s*{UNIT}",
        text,
        re.IGNORECASE,
    ):
        return [], ["ambiguous_strength_range"]

    if re.search(
        rf"(?:^|[\s:])[-−]\s*{NUMBER}\s*{UNIT}",
        text,
        re.IGNORECASE,
    ):
        return [], ["invalid_negative_strength"]

    # Do not guess the intended meaning of decimal
    # commas or thousands separators.
    if re.search(r"\d,\d", text):
        return [], ["ambiguous_numeric_separator"]

    strengths = []
    issues = []

    for match in STRENGTH_RE.finditer(text):

        # Do not accept a partial match for unsupported
        # concentrations such as mg/kg.
        remaining = text[match.end():]

        if remaining.lstrip().startswith("/"):
            issues.append("unsupported_strength_ratio")
            continue

        result = normalize_strength(match)

        if result is None:
            issues.append("invalid_strength_value")
            continue

        strengths.append(result)

        if result["normalized_mg"] is None:
            issues.append("unit_requires_manual_review")

    return strengths, sorted(set(issues))