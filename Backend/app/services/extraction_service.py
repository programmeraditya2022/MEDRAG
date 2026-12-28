import hashlib
import json
import re

from decimal import Decimal

from rapidfuzz import fuzz
from sqlalchemy import select

from app.models import Medicine
from app.utils.normalization import normalize_medicine_name
from app.utils.medication_normalization import (
    NUMBER,
    STRENGTH_RE,
    extract_strengths,
)


EXTRACTOR_VERSION = "medrag-rules-v1.2"

FIELD_NAMES = (
    "medicine_name",
    "strength",
    "dosage",
    "frequency",
    "timing",
    "duration",
    "route",
    "dosage_form",
    "release_formulation",
)

FORM_RE = re.compile(
    r"\b(tablets?|tab|capsules?|cap|syrup|"
    r"suspension|injection|cream|ointment|"
    r"solution|inhaler|drops|gel|patch)\b",
    re.IGNORECASE,
)

RELEASE_RE = re.compile(
    r"\b(SR|XR|ER|CR|IR|MR|DR|XL)\b",
    re.IGNORECASE,
)

FREQUENCY_RE = re.compile(
    rf"\b(?:once daily|twice daily|"
    rf"three times daily|four times daily|"
    rf"every\s+{NUMBER}\s+hours?|"
    rf"as needed|daily)\b",
    re.IGNORECASE,
)

DURATION_RE = re.compile(
    rf"\b(?:for\s+|duration\s*:\s*)"
    rf"({NUMBER})\s*(days?|weeks?|months?)\b",
    re.IGNORECASE,
)

EXPLICIT_DOSE_RE = re.compile(
    rf"\b(?:take\s+|dose\s*:\s*)"
    rf"({NUMBER})\s*"
    rf"(tablets?|capsules?|ml|mg|mcg|g|"
    rf"drops?|puffs?|units?)\b",
    re.IGNORECASE,
)

SOLID_DOSE_RE = re.compile(
    rf"(?<![\d.,/])({NUMBER})\s*"
    rf"(tablets?|capsules?)\b",
    re.IGNORECASE,
)

ROUTE_RE = re.compile(
    r"\b(by mouth|orally|oral|intravenous|"
    r"intramuscular|subcutaneous|topical|"
    r"sublingual|inhalation)\b",
    re.IGNORECASE,
)

ABBREVIATION_RE = re.compile(
    r"\b(OD|BD|BID|TDS|TID|QID|HS|SOS|PRN)\b",
    re.IGNORECASE,
)

HEADER_RE = re.compile(
    r"^(?:patient|date|doctor|age|address|"
    r"diagnosis|advice|notes?|signature|"
    r"follow.?up|hospital|clinic|"
    r"not for medical use|synthetic test|"
    r"medrag demo prescription)\b",
    re.IGNORECASE,
)

INSTRUCTION_RE = re.compile(
    r"^(?:timing|strength|dose|dosage|frequency|"
    r"duration|route|form|release|take|once|twice|"
    r"daily|every|at bedtime|for|as needed|"
    r"stop|hold|avoid)\b|^\d",
    re.IGNORECASE,
)

CAUTION_RE = re.compile(
    r"\b(not|stop|hold|avoid|discontinue|"
    r"except|unless)\b",
    re.IGNORECASE,
)

NAME_LABEL_RE = re.compile(
    r"^(?:medicine|medication|drug)\s*:\s*",
    re.IGNORECASE,
)


def stable_hash(value):

    encoded = json.dumps(
        value,
        sort_keys=True,
        ensure_ascii=False,
        separators=(",", ":"),
    ).encode("utf-8")

    return hashlib.sha256(encoded).hexdigest()


# -------------------------------------------------
# Catalogue snapshot
# -------------------------------------------------

def load_catalogue(db, include_unverified=False):

    statement = select(Medicine).order_by(Medicine.id)

    if not include_unverified:
        statement = statement.where(
            Medicine.is_verified.is_(True)
        )

    medicines = db.execute(statement).scalars().all()

    catalogue = []

    for medicine in medicines:

        aliases = {medicine.normalized_name}

        compositions = []

        for composition in medicine.compositions:

            aliases.add(
                composition.ingredient.normalized_name
            )

            compositions.append({
                "ingredient": (
                    composition.ingredient.generic_name
                ),
                "strength": str(
                    composition.strength_value
                ),
                "unit": composition.strength_unit,
            })

        catalogue.append({
            "id": medicine.id,
            "name": medicine.brand_name,
            "aliases": sorted(
                alias for alias in aliases if alias
            ),
            "is_verified": medicine.is_verified,
            "source": medicine.source_name,
            "source_reference": medicine.source_reference,
            "compositions": sorted(
                compositions,
                key=lambda value: (
                    value["ingredient"],
                    value["strength"],
                    value["unit"],
                ),
            ),
        })

    return catalogue


def catalogue_candidates(name, catalogue):

    query = normalize_medicine_name(name)

    if not query:
        return []

    candidates = []

    for medicine in catalogue:

        aliases = medicine["aliases"]

        if not aliases:
            continue

        score = max(
            fuzz.ratio(query, alias)
            for alias in aliases
        )

        if score < 70:
            continue

        candidates.append({
            "medicine_id": medicine["id"],
            "brand_name": medicine["name"],
            "match_score": round(float(score), 2),
            "match_type": (
                "exact_name"
                if query in aliases
                else "fuzzy_name"
            ),
            "is_verified": medicine["is_verified"],
            "source": medicine["source"],
        })

    candidates.sort(
        key=lambda candidate: (
            -candidate["match_score"],
            candidate["medicine_id"],
        )
    )

    return candidates


# -------------------------------------------------
# OCR spatial grouping
# -------------------------------------------------

def build_rows(ocr_text, ocr_results):

    regions = ocr_results.get("regions", [])

    entries = []

    for index, region in enumerate(regions):

        text = str(region.get("text", "")).strip()

        if not text:
            continue

        box = region.get("bounding_box") or []

        geometry = None

        try:

            xs = [float(point[0]) for point in box]
            ys = [float(point[1]) for point in box]

            if xs and ys:
                geometry = [
                    min(xs),
                    min(ys),
                    max(xs),
                    max(ys),
                ]

                if (
                    geometry[2] <= geometry[0]
                    or geometry[3] <= geometry[1]
                ):
                    geometry = None

        except (ValueError, TypeError, IndexError):
            geometry = None

        entries.append({
            "text": text,
            "region_indices": [index],
            "score": region.get("recognition_score"),
            "bbox": geometry,
            "layout_ambiguous": False,
        })

    # Fallback if OCR coordinates are unavailable.
    # These rows cannot be spatially verified.
    if not entries:

        return [
            {
                "text": line.strip(),
                "region_indices": [],
                "score": None,
                "bbox": None,
                "layout_ambiguous": False,
            }
            for line in ocr_text.splitlines()
            if line.strip()
        ]

    if any(entry["bbox"] is None for entry in entries):

        for entry in entries:
            entry["bbox"] = None

        return entries

    def center_y(entry):
        return (
            entry["bbox"][1] + entry["bbox"][3]
        ) / 2

    def height(entry):
        return entry["bbox"][3] - entry["bbox"][1]

    entries.sort(
        key=lambda entry: (
            center_y(entry),
            entry["bbox"][0],
        )
    )

    groups = []

    for entry in entries:

        if (
            groups
            and abs(
                center_y(entry)
                - center_y(groups[-1][0])
            ) <= 0.5 * min(
                height(entry),
                height(groups[-1][0]),
            )
        ):
            groups[-1].append(entry)

        else:
            groups.append([entry])

    rows = []

    for group in groups:

        group.sort(key=lambda entry: entry["bbox"][0])

        ambiguous = False

        for left, right in zip(group, group[1:]):

            gap = right["bbox"][0] - left["bbox"][2]

            typical_height = max(
                height(left),
                height(right),
            )

            if (
                gap > 1.5 * typical_height
                or gap < -0.25 * typical_height
            ):
                ambiguous = True

        if ambiguous:

            for entry in group:
                entry["layout_ambiguous"] = True
                rows.append(entry)

            continue

        scores = [
            entry["score"]
            for entry in group
            if isinstance(entry["score"], (int, float))
        ]

        rows.append({
            "text": " ".join(
                entry["text"] for entry in group
            ),
            "region_indices": [
                index
                for entry in group
                for index in entry["region_indices"]
            ],
            "score": min(scores) if scores else None,
            "bbox": [
                min(entry["bbox"][0] for entry in group),
                min(entry["bbox"][1] for entry in group),
                max(entry["bbox"][2] for entry in group),
                max(entry["bbox"][3] for entry in group),
            ],
            "layout_ambiguous": False,
        })

    return rows


def rows_are_adjacent(previous, current):

    if (
        previous["layout_ambiguous"]
        or current["layout_ambiguous"]
    ):
        return False

    a = previous["bbox"]
    b = current["bbox"]

    if a is None or b is None:
        return True

    typical_height = max(
        a[3] - a[1],
        b[3] - b[1],
    )

    vertical_gap = b[1] - a[3]

    horizontal_shift = abs(a[0] - b[0])

    return (
        -0.25 * typical_height <= vertical_gap
        <= 3 * typical_height
        and horizontal_shift <= max(
            3 * typical_height,
            100,
        )
    )


# -------------------------------------------------
# Medicine name identification
# -------------------------------------------------

def identify_name(row, catalogue, next_row=None):

    text = row["text"].strip()

    if HEADER_RE.match(text):
        return None

    if text.casefold().strip(" :") == "rx":
        return None

    explicit = NAME_LABEL_RE.match(text)

    clean = (
        NAME_LABEL_RE.sub("", text)
        if explicit
        else text
    )

    clean = re.sub(
        r"^(?:tab(?:let)?|cap(?:sule)?)\.?\s+",
        "",
        clean,
        flags=re.IGNORECASE,
    ).strip()

    normalized = normalize_medicine_name(clean)

    # Prefer explicitly observed catalogue name prefixes.
    aliases = {
        alias
        for medicine in catalogue
        for alias in medicine["aliases"]
        if alias
    }

    matched = [
        alias
        for alias in aliases
        if normalized == alias
        or normalized.startswith(alias + " ")
    ]

    if matched:

        alias = max(
            matched,
            key=lambda value: (len(value), value)
        )

        pattern = r"\W+".join(
            re.escape(word)
            for word in alias.split()
        )

        raw_match = re.match(
            pattern + r"(?!\w)",
            clean,
            re.IGNORECASE,
        )

        return (
            raw_match.group(0)
            if raw_match
            else alias
        )

    if not explicit and INSTRUCTION_RE.match(clean):
        return None

    strength_match = STRENGTH_RE.search(clean)

    next_is_strength = (
        next_row is not None
        and rows_are_adjacent(row, next_row)
        and re.match(
            r"^strength\s*:",
            next_row["text"],
            re.IGNORECASE,
        )
    )

    if not (explicit or strength_match or next_is_strength):
        return None

    name = (
        clean[:strength_match.start()]
        if strength_match
        else clean
    )

    name = name.strip(" :-")

    if (
        2 <= len(name) <= 100
        and re.match(r"^[^\W\d_]", name)
        and not CAUTION_RE.search(name)
        and not INSTRUCTION_RE.match(name)
    ):
        return name

    return None


# -------------------------------------------------
# Evidence and attribute extraction
# -------------------------------------------------

def add_observation(item, field, value, row):

    observations = item["fields"][field]

    for observation in observations:

        if observation["value"] == value:

            observation["evidence"].append(row)

            return

    observations.append({
        "value": value,
        "evidence": [row],
    })


def add_issue(item, issue):

    if issue not in item["issues"]:
        item["issues"].append(issue)



def explicit_times(text):

    raw = re.sub(
        r"^timing\s*:\s*", "",
        text.strip(), flags=re.I
    )

    parts = re.split(
        r"\s*[,;]\s*|\s+and\s+",
        raw, flags=re.I
    )

    if len(parts) > 6:
        return None

    times = []
    formats = set()

    for part in parts:

        m = re.fullmatch(
            r"([0-9]{1,2}):([0-5][0-9])\s*(am|pm)?",
            part, re.I
        )

        if not m:
            return None

        h = int(m[1])

        if m[3]:
            formats.add("12h")

            if not 1 <= h <= 12:
                return None

            h = h % 12 + 12 * (m[3].lower() == "pm")

        else:
            formats.add("24h")

            if h > 23 or len(m[1]) != 2:
                return None

        times.append(f"{h:02d}:{m[2]}")

    if len(formats) != 1:
        return None

    if len(set(times)) != len(times):
        return None

    return ", ".join(times)


def parse_attributes(item, row, product_line=False):

    text = row["text"]

    item["source_rows"].append(row)

    score = row["score"]

    if score is None:
        add_issue(item, "ocr_score_unavailable")

    elif score < 0.85:
        add_issue(item, "low_ocr_score")

    if row["bbox"] is None:
        add_issue(item, "spatial_evidence_unavailable")

    if row["layout_ambiguous"]:
        add_issue(item, "ambiguous_document_layout")

    if CAUTION_RE.search(text):
        add_issue(item, "cautionary_text_requires_review")
        return


    if re.match(
        r"^timing\s*:|^[0-9]{1,2}:",
        text, re.I
    ):
        value = explicit_times(text)

        if (
            value
            and score is not None
            and 0.85 <= score <= 1
            and row["bbox"] is not None
            and not row["layout_ambiguous"]
        ):
            add_observation(
                item, "timing", value, row
            )
        else:
            add_issue(
                item, "timing_requires_review"
            )

        return

    # Strength is extracted only from a candidate
    # product line or an explicitly labelled strength.
    if (
        product_line
        or re.match(r"^strength\s*:", text, re.I)
    ):

        product_segment = re.split(
            r"\b(?:take|dose|frequency|duration|"
            r"once|twice|every|for)\b",
            text,
            maxsplit=1,
            flags=re.IGNORECASE,
        )[0]

        strengths, issues = extract_strengths(
            product_segment
        )

        for strength in strengths:

            add_observation(
                item, "strength", strength, row
            )

        for issue in issues:
            add_issue(item, issue)

        if product_line:

            # Avoid deriving dosage form from a
            # separate administration quantity.
            dose_match = SOLID_DOSE_RE.search(
                product_segment
            )

            form_segment = (
                product_segment[:dose_match.start()]
                if dose_match
                else product_segment
            )

            for match in FORM_RE.finditer(form_segment):

                form = match.group(0).casefold()

                form = {
                    "tab": "tablet",
                    "tablets": "tablet",
                    "cap": "capsule",
                    "capsules": "capsule",
                }.get(form, form)

                add_observation(
                    item, "dosage_form", form, row
                )

            for match in RELEASE_RE.finditer(
                product_segment
            ):

                add_observation(
                    item,
                    "release_formulation",
                    match.group(0).upper(),
                    row,
                )

    if re.match(r"^form\s*:", text, re.I):

        for match in FORM_RE.finditer(text):

            form = match.group(0).casefold()

            form = {
                "tab": "tablet",
                "tablets": "tablet",
                "cap": "capsule",
                "capsules": "capsule",
            }.get(form, form)

            add_observation(
                item, "dosage_form", form, row
            )

    if re.match(r"^release\s*:", text, re.I):

        for match in RELEASE_RE.finditer(text):

            add_observation(
                item,
                "release_formulation",
                match.group(0).upper(),
                row,
            )
    
    ambiguous_dose = re.search(
        rf"{NUMBER}\s*(?:/|-|–|to)\s*"
        rf"{NUMBER}\s*"
        rf"(?:tablets?|capsules?|ml|mg)\b",
        text,
        re.IGNORECASE,
    )

    if (
        ambiguous_dose
        or re.search(r"\d,\d", text)
        or re.search(
            rf"(?:^|[\s:])[-−]\s*{NUMBER}",
            text,
        )
    ):

        add_issue(item, "ambiguous_dosage_quantity")

    else:

        dose_matches = list(
            EXPLICIT_DOSE_RE.finditer(text)
        )

        if not dose_matches and not product_line:

            dose_matches = list(
                SOLID_DOSE_RE.finditer(text)
            )

        for match in dose_matches:

            amount = Decimal(match.group(1))

            if amount <= 0:

                add_issue(item, "invalid_dosage_quantity")

                continue

            add_observation(
                item,
                "dosage",
                {
                    "amount": str(amount),
                    "unit": match.group(2).casefold(),
                },
                row,
            )

    for timing in re.finditer(
        r"\b(?:at bedtime|every morning|every evening|at night)\b",
        text,
        re.I,
    ):
        add_observation(item, "timing", timing.group(0).casefold(), row)

    for match in FREQUENCY_RE.finditer(text):

        add_observation(
            item,
            "frequency",
            match.group(0).casefold(),
            row,
        )

    if ABBREVIATION_RE.search(text):

        add_issue(
            item,
            "administration_abbreviation_requires_review",
        )

    for match in DURATION_RE.finditer(text):

        add_observation(
            item,
            "duration",
            {
                "amount": match.group(1),
                "unit": match.group(2).casefold(),
            },
            row,
        )

    for match in ROUTE_RE.finditer(text):

        add_observation(
            item,
            "route",
            match.group(0).casefold(),
            row,
        )


# -------------------------------------------------
# Main extraction pipeline
# -------------------------------------------------

def extract_medications(
    ocr_text,
    ocr_results,
    catalogue,
):

    rows = build_rows(
        ocr_text or "",
        ocr_results or {},
    )

    items = []
    unassigned_rows = []

    current = None
    previous = None

    for index, row in enumerate(rows):

        text = row["text"]

        next_row = (
            rows[index + 1]
            if index + 1 < len(rows)
            else None
        )

        name = identify_name(
            row,
            catalogue,
            next_row,
        )

        if name is not None:

            candidates = catalogue_candidates(
                name,
                catalogue,
            )

            current = {
                "position": len(items) + 1,
                "fields": {
                    field: []
                    for field in FIELD_NAMES
                },
                "source_rows": [],
                "catalogue_candidates": candidates[:5],
                "issues": [],
            }

            add_observation(
                current,
                "medicine_name",
                name,
                row,
            )

            if not candidates:
                add_issue(
                    current,
                    "no_catalogue_candidate",
                )

            elif len(candidates) > 5:
                add_issue(
                    current,
                    "catalogue_candidates_truncated",
                )

            if candidates and not any(
                candidate["is_verified"]
                for candidate in candidates
            ):
                add_issue(
                    current,
                    "only_unverified_catalogue_candidates",
                )

            parse_attributes(
                current,
                row,
                product_line=True,
            )

            items.append(current)

        elif (
            current is not None
            and previous is not None
            and INSTRUCTION_RE.match(text)
            and rows_are_adjacent(previous, row)
        ):

            parse_attributes(
                current,
                row,
            )

        else:

            unassigned_rows.append({
                **row,
                "reason": "not_safely_associated",
            })

            current = None

        previous = row

        if row["layout_ambiguous"]:
            current = None

    for item in items:

        for required in (
            "medicine_name",
            "strength",
            "dosage",
            "frequency",
            "duration",
        ):

            if not item["fields"][required]:
                add_issue(item, f"missing_{required}")

        for field, observations in item["fields"].items():

            if len(observations) > 1:

                issue = (
                    "multiple_strengths_require_mapping"
                    if field == "strength"
                    else f"conflicting_{field}"
                )

                add_issue(item, issue)

        item["issues"] = sorted(
            set(item["issues"])
        )

    return {
        "items": items,
        "unassigned_rows": unassigned_rows,
    }