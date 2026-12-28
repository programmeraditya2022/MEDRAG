import json
import time
import statistics
from pathlib import Path
from datetime import datetime
from sqlalchemy import text

from app.core.config import settings
from app.core.database import SessionLocal
from app.services.llm_service import generate_local
from app.services.retrieval_service import (
    semantic_search, verified_records
)
from app.services.rag_service import answer_question
from app.schemas.rag import RAGQuestion
from app.schemas.retrieval import RetrievalQuery
from scripts.evaluate_answering_v2 import CASES

if settings.APP_ENV != "development" or settings.DEBUG:
    raise RuntimeError("Expected development environment")

if settings.DB_NAME != "medrag_db":
    raise RuntimeError("Unexpected database")

output = Path(r"D:\MedragPhase18Backups\comparative_rag_v2")
output.mkdir(parents=True,exist_ok=True)


import app.services.rag_service as rag_module
from app.services.llm_service import generate_local as original_generate

def benchmark_generate(*args, **kwargs):
    kwargs["max_tokens"] = 256
    return original_generate(*args, **kwargs)

rag_module.generate_local = benchmark_generate


cases = [c for c in CASES if c[2] is not None]

assert len(cases)==22

results = []

with SessionLocal() as db:

    if db.scalar(text("SELECT current_database()"))!="medrag_db":
        raise RuntimeError("Database mismatch")

    evidence = verified_records(db,"all")

    assert len(evidence)==18
    assert all(r["source_version"]==2 for r in evidence.values())

    for i,(lang,q,topic) in enumerate(cases,1):

        print(f"Question {i}/{len(cases)}",flush=True)

        language = "Hindi" if lang=="hi" else "English"

        methods = ["LLM","RAG","MEDRAG"]

        shift = (i-1)%3
        methods = methods[shift:]+methods[:shift]

        for method in methods:

            start = time.perf_counter()

            row = {
                "id":i,
                "method":method,
                "language":lang,
                "question":q,
                "expected_topic":topic,
                "error":"",
                "answer":"",
                "status":"",
                "retrieved_topics":[],
                "evidence_verified":None
            }

            try:

                if method=="MEDRAG":

                    response = answer_question(
                        db,
                        RAGQuestion(
                            question=q,
                            language=lang
                        )
                    )

                    row["answer"]=response.answer
                    row["status"]=response.status
                    row["evidence_verified"]=response.evidence_verified
                    row["response"]=response.model_dump(mode="json")

                else:

                    system = (
                        f"Answer in {language}. "
                        "Give concise general educational information. "
                        "Do not provide personalized medical advice. "
                        "If uncertain, respond NO_EVIDENCE."
                    )

                    prompt=q

                    if method=="RAG":

                        search=semantic_search(
                            db,
                            RetrievalQuery(
                                query=q,
                                language=lang,
                                top_k=5
                            )
                        )

                        records=search["results"]

                        row["retrieved_topics"]=[
                            r["topic"] for r in records
                        ]

                        system+=(
                            " Use only the supplied evidence. "
                            "Return NO_EVIDENCE if insufficient."
                        )

                        prompt=json.dumps({
                            "question":q,
                            "evidence":[
                                r["content"] for r in records
                            ]
                        },ensure_ascii=False)

                    response=generate_local(
                        system_prompt=system,
                        user_prompt=prompt,
                        max_tokens=256
                    )

                    row["answer"]=response["response"]

                    row["status"]=(
                        "refused"
                        if row["answer"].strip()=="NO_EVIDENCE"
                        else "answered"
                    )

                row["model"]=(
                    response.model if method=="MEDRAG"
                    else response.get("model")
                )

            except Exception as e:

                db.rollback()

                row["status"]="error"
                row["error"]=str(getattr(e,"detail",e))[:250]

            row["latency_ms"]=round(
                (time.perf_counter()-start)*1000,2
            )

            results.append(row)

            print(
                method,row["status"],row["latency_ms"],
                flush=True
            )

            (output/"comparison_checkpoint.json").write_text(
                json.dumps(results,ensure_ascii=False,indent=2),
                encoding="utf-8"
            )

        if all(r["status"]=="error" for r in results[-3:]):
            raise RuntimeError(results[-1]["error"])

    db.rollback()

summary={}

for method in ["LLM","RAG","MEDRAG"]:

    rows=[r for r in results if r["method"]==method]

    valid=[r for r in rows if r["status"]!="error"]

    summary[method]={
        "total":len(rows),
        "answered":sum(r["status"]=="answered" for r in rows),
        "refused":sum(r["status"]=="refused" for r in rows),
        "errors":len(rows)-len(valid),
        "mean_latency_ms":round(
            statistics.mean(r["latency_ms"] for r in valid),2
        ) if valid else None
    }

stamp=datetime.now().strftime("%Y%m%d_%H%M%S")

(output/f"comparison_{stamp}.json").write_text(
    json.dumps(
        {"summary":summary,"results":results},
        ensure_ascii=False,indent=2
    ),
    encoding="utf-8"
)

print(json.dumps(summary,indent=2))
print("COMPARATIVE EVALUATION COMPLETE")
