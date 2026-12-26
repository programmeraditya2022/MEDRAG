import re
import unicodedata


def normalize_medicine_name(name: str) -> str:

    name = unicodedata.normalize(
        "NFKC",
        name
    )

    name = name.casefold().strip()

    name = re.sub(
        r"[^\w\s]",
        " ",
        name
    )

    name = re.sub(
        r"\s+",
        " ",
        name
    )

    return name.strip()