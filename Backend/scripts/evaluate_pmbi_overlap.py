import sqlite3
import json

from pathlib import Path
from decimal import Decimal
from sqlalchemy import text

from app.core.database import SessionLocal
from app.utils.normalization import normalize_medicine_name

pmbi = sqlite3.connect(
    "file:D:/MedragDatasets/PMBI/pmbi_staging.db?mode=ro",
    uri=True
)

products = pmbi.execute("""
    SELECT code, generic_name, form, mg_text
    FROM pmbi_v1
    WHERE precision_hold=0
""").fetchall()

pmbi.close()

with SessionLocal() as db:

    db.execute(text("SET TRANSACTION READ ONLY"))

    if db.scalar(text("SELECT current_database()"))!="medrag_db":
        raise RuntimeError("Incorrect database")

    medicines = db.execute(text("""
        SELECT
            m.id,
            m.brand_name,
            m.dosage_form,
            a.generic_name,
            c.strength_value,
            c.strength_unit
        FROM medicine_catalogue m
        JOIN medicine_compositions c
            ON c.medicine_id=m.id
        JOIN active_ingredients a
            ON a.id=c.ingredient_id
        WHERE m.source_name='DEMO'
    """)).fetchall()

    db.rollback()

results = []

for mid,brand,form,name,strength,unit in medicines:

    candidates = [
        p for p in products
        if normalize_medicine_name(p[1])
        == normalize_medicine_name(name)
    ]

    exact = [
        p for p in candidates
        if p[2].casefold()==form.casefold()
        and unit.casefold()=="mg"
        and Decimal(p[3])==Decimal(strength)
    ]

    results.append({
        "medicine_id":mid,
        "brand":brand,
        "ingredient":name,
        "name_candidates":len(candidates),
        "exact_component_candidates":len(exact),
        "candidate_codes":[p[0] for p in exact]
    })

    print(
        brand,
        "| Name:",len(candidates),
        "| Exact component:",len(exact)
    )

out = Path(r"D:\MedragPhase18Backups")
out.mkdir(exist_ok=True)

(out/"pmbi_overlap.json").write_text(
    json.dumps(results,indent=2),
    encoding="utf-8"
)

print("\nSUMMARY")
print("Eligible staging rows:",len(products))
print("Demo compositions:",len(results))
print("Ingredient matches:",
      sum(r["name_candidates"]>0 for r in results))
print("Exact component matches:",
      sum(r["exact_component_candidates"]>0 for r in results))

print("OVERLAP EVALUATION COMPLETE")
