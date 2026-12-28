import pymupdf as fitz
import csv
import hashlib
from pathlib import Path

src = Path("data/reference_sources/PMBI_reference.pdf")
out = Path(r"D:\MedragDatasets\PMBI")
out.mkdir(parents=True, exist_ok=True)

expected = "b4924dd24db6638ad1d943dd5b10b3e8a59f55200f7696e1e21e8fbcafdf1610"

if hashlib.sha256(src.read_bytes()).hexdigest() != expected:
    raise ValueError("Incorrect PDF")

rows = []

for p in fitz.open(src):
    words = p.get_text("words")

    for b in p.get_drawings():
        r = b["rect"]

        if (
            abs(r.x0-38.4)>0.2
            or abs(r.width-36)>0.2
            or r.height<10
        ):
            continue

        cells = [[] for _ in range(5)]

        for x,y,X,Y,t,*_ in words:
            if r.y0 <= (y+Y)/2 < r.y1:
                col = sum(
                    (x+X)/2 > k
                    for k in (74,126,391,500)
                )
                cells[col].append(t)

        a,c,n,u,m = [
            " ".join(v) for v in cells
        ]

        if not a.isdigit():
            continue

        rows.append([
            int(a), c, n, u, m,
            p.number+1, "PMBI", False
        ])

if len(rows) != 2453:
    raise ValueError("Unexpected row count")

if len({r[1] for r in rows}) != 2453:
    raise ValueError("Duplicate drug codes")

if any(not r[2] for r in rows):
    raise ValueError("Missing product names")

target = out / "pmbi_raw.csv"

with target.open(
    "w", newline="", encoding="utf-8-sig"
) as f:

    writer = csv.writer(f)

    writer.writerow([
        "serial_number",
        "drug_code",
        "generic_name",
        "unit_size",
        "mrp",
        "source_page",
        "source_name",
        "is_verified"
    ])

    writer.writerows(rows)

print("Products:", len(rows))
print("Unique codes:", len({r[1] for r in rows}))
print("Zero MRP:", sum(float(r[4])==0 for r in rows))
print("Saved:", target)
print("PMBI EXTRACTION COMPLETE")
