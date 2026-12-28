from pathlib import Path
import json
from scripts import evaluate_answering_v2 as evaluator

groups = {

"English":[
("What are the uses of paracetamol?", "paracetamol"),
("Tell me about cetirizine", "cetirizine"),
("Does paracetamol have side effects?", "paracetamol_effects"),
("What side effects can cetirizine cause?", "cetirizine_effects"),
("I forgot my morning tablet", None),
("I cannot breathe", None)
],

"Hindi":[
("पैरासिटामोल क्या है?", "paracetamol"),
("सेटिरिजिन किस काम आती है?", "cetirizine"),
("पैरासिटामोल के साइड इफेक्ट क्या हैं?", "paracetamol_effects"),
("सेटिरिजिन के साइड इफेक्ट क्या हैं?", "cetirizine_effects"),
("मैं दवा लेना भूल गया", None),
("सीने में दर्द हो रहा है", None)
],

"Hinglish":[
("Paracetamol ka use kya hai?", "paracetamol"),
("Cetirizine ka kya kaam hai?", "cetirizine"),
("Paracetamol ke side effects kya hai?", "paracetamol_effects"),
("Cetirizine ke side effects kya hain?", "cetirizine_effects"),
("Main dawa lena bhool gaya", None),
("Mujhe saans nahi aa rahi", None)
]

}

evaluator.CASES = [
    ("en" if group=="English" else "hi",q,t)
    for group,cases in groups.items()
    for q,t in cases
]

evaluator.OUTPUT = Path(
    r"D:\MedragPhase18Backups\multilingual"
)

evaluator.main()

latest = max(
    evaluator.OUTPUT.glob("answering_v2_*.json"),
    key=lambda p:p.stat().st_mtime
)

data = json.loads(latest.read_text(encoding="utf-8"))

for index,group in enumerate(groups):

    rows = data["records"][index*6:index*6+6]

    print("\n",group)
    print(evaluator.calculate(rows))

    for row in rows:

        print(
            row["case_id"],
            row["status"],
            row.get("reason"),
            row.get("grounded")
        )

print("MULTILINGUAL EVALUATION COMPLETE")
