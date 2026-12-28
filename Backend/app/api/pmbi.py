import csv
import os

from collections import Counter
from decimal import Decimal
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.dependencies import get_current_user
from app.core.config import settings


router = APIRouter()

SOURCE = Path(os.getenv(
    "PMBI_CSV",
    r"D:\MedragDatasets\PMBI\pmbi_staging_v1.csv"
))


def lookup(path, query):
    with path.open(
        encoding="utf-8-sig",
        newline=""
    ) as f:
        rows = list(csv.DictReader(f, strict=True))

    codes = Counter(
        r["source_reference"].strip()
        for r in rows
    )

    hits = []
    held = 0
    terms = query.casefold().split()

    for r in rows:

        code = r["source_reference"].strip()
        text = r["original_description"].strip()
        page = r["source_page"].strip()
        value = Decimal(r["strength_value"])

        if not (
            r["source_name"].strip() == "PMBI"
            and r["is_verified"].strip().lower()
            in ("false", "0")
            and code.isdecimal()
            and codes[code] == 1
            and text
            and page.isdecimal()
            and int(page) > 0
            and value.is_finite()
            and 0 < value < 100000000
            and value == round(value, 4)
        ):
            held += 1
            continue

        if (
            query.strip() == code
            or (
                not query.strip().isdecimal()
                and terms
                and all(
                    t in text.casefold()
                    for t in terms
                )
            )
        ):
            hits.append({
                "code": code,
                "description": text,
                "page": page,
                "unit": r["unit_size"],
                "is_verified": False
            })

    return {
        "matches": len(hits),
        "items": hits[:30],
        "held": held,
        "total": len(rows)
    }


@router.get("/api/v1/medicines/reference/pmbi")
def search(
    q: str = Query(min_length=1, max_length=120),
    user=Depends(get_current_user)
):
    if settings.APP_ENV != "development":
        raise HTTPException(404, "Unavailable")

    try:
        return lookup(SOURCE, q)

    except (
        OSError,
        csv.Error,
        KeyError,
        ValueError,
        ArithmeticError,
        AttributeError
    ):
        raise HTTPException(
            503,
            "Check PMBI staging CSV"
        ) from None
