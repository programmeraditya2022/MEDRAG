import csv
import hashlib
import json
import sqlite3
import sys

from decimal import Decimal
from pathlib import Path

src = Path(sys.argv[1])

dest = Path(
    r"D:\MedragDatasets\PMBI\pmbi_staging.db"
)

fields = (
    "source_name source_reference original_description "
    "generic_name dosage_form strength_value strength_unit "
    "unit_size source_page is_verified"
).split()

rows = []

with src.open(encoding="utf-8-sig", newline="") as f:

    reader = csv.reader(f)

    if next(reader) != fields:
        raise ValueError("Unexpected CSV header")

    for row in reader:

        if (
            len(row)!=10
            or row[9]!="False"
            or row[0]!="PMBI"
            or row[6]!="mg"
        ):
            raise ValueError("Unexpected row")

        value = Decimal(row[5])

        if not value.is_finite() or not 0 < value < 10**8:
            raise ValueError("Invalid strength")

        row[5] = str(value.normalize())

        rows.append(tuple(row))

rows.sort()

digest = hashlib.sha256(
    json.dumps(rows).encode()
).hexdigest()

expected = "fdb05fd90b434562891b3aa6cbf28dd3039507d3008dcfe24b48a2bfc7b7a273"

if digest != expected:
    print("Actual hash:",digest)
    raise ValueError("Source mismatch. No import.")

dest.parent.mkdir(parents=True,exist_ok=True)

db = sqlite3.connect(dest)

try:

    with db:

        db.execute("BEGIN IMMEDIATE")

        db.execute("""
            CREATE TABLE IF NOT EXISTS pmbi_v1(
                source TEXT,
                code TEXT PRIMARY KEY,
                description TEXT,
                generic_name TEXT,
                form TEXT,
                mg_text TEXT,
                unit TEXT,
                pack TEXT,
                page TEXT,
                verified TEXT CHECK(verified='False'),
                precision_hold INTEGER NOT NULL
            )
        """)

        for row in rows:

            hold = int(
                Decimal(row[5]).as_tuple().exponent < -4
            )

            db.execute("""
                INSERT INTO pmbi_v1
                VALUES(?,?,?,?,?,?,?,?,?,?,?)
                ON CONFLICT(code) DO NOTHING
            """,row+(hold,))

        saved = sorted(
            db.execute("SELECT * FROM pmbi_v1")
        )

        if saved != [
            r+(int(r[1]=='815'),) for r in rows
        ]:
            raise ValueError(
                "Conflict. Transaction rolled back."
            )

        print("Rows:",len(saved))
        print("Verified: 0")

        print(
            "Precision holds:",
            [r[1] for r in saved if r[-1]]
        )

finally:
    db.close()

print("STAGING OK",dest)
