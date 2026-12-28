# MEDRAG | Bilingual medication journal
[Interactive synthetic portfolio](https://medrag-aditya-demo.peakedtune128.chatgpt.site) · [Measured development results](RESEARCH.md)

The portfolio uses fictional, pre-extracted samples, scripted questions and browser memory. It sends no reminders. The local integrated application uses the API described below. Use synthetic accounts only.

## Architecture
React and TypeScript send requests through Vite on 127.0.0.1:5173 to FastAPI on 127.0.0.1:8025. PostgreSQL stores owner-linked records, profile revisions, schedules, events and refills. PaddleOCR supplies text and spatial evidence to extraction and package comparison. A human checks the draft before scheduling. A separate reminder worker processes events. Explicit outcomes drive stock changes. Unacknowledged events do not establish missed doses.

The safety router screens questions. Local 384-dimensional multilingual MiniLM and FAISS retrieve versioned passages. Qwen3 4B runs through Ollama and the application checks evidence. Voice uses separate speech models and requires transcript confirmation. Keep Backend/venv, .venv-retrieval and .venv-voice separate.

## Existing workstation
From Backend start venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8025 and in a second terminal venv/Scripts/python.exe -m scripts.reminder_worker once. From Frontend run npm run dev. Keep the synthetic development database separate from medrag_phase11_test. Check alembic current and alembic check before changing schemas. Phase 17 used revision b11d8f72c305, 20 tables and 56 API methods. Interactive API contracts are at http://127.0.0.1:8025/docs and /openapi.json.

## Reproduce from the repository root
Use Backend/venv/Scripts/python.exe research/evaluate.py Backend/data/evaluation research/local. It selects the last timestamped export for each family, recomputes record-based metrics and labels exported field F1. It never invokes the models. Keep the raw JSON private. Open research/local/index.html. The bundled baseline contains aggregate results only. Run python research/test_eval.py for unit checks and python research/probe.py for a bounded health check with four clients and 20 requests per port. This probes health endpoints only. Benchmark inference separately.

## Portfolio deployment
From the root run docker build -t medrag-preview deploy/portfolio and docker run --rm -p 127.0.0.1:8080:8080 medrag-preview. Open http://127.0.0.1:8080. Only deploy/portfolio/site belongs on a static host. The CI workflow checks evaluation code, builds the React application, checks the demo container and exports the static site artifact. Publication is manual. Roll back by redeploying the previously tested artifact. Confirm the Hindi toggle, mismatch block, stock adjustment and reset after publishing. Never upload the backend, database, patient media or local environment to the public demo.

## Remaining release checks
- Run research/acceptance.sql against synthetic medrag_db. For schedule 2 check worker processing and actual notification visibility separately. For a due or overdue test event log Taken once, verify 3 to 2 if no intervening change and one unit per event, then retry that same outcome using the same ID. Verify no double deduction, low-stock display, missed-dose context and stop only the test schedule. Keep the original schedule intact.
- Verify with two synthetic users that unshared profiles and originals stay private, grant and revoke behave as intended and a fresh request is denied after revocation. Check login expiry, logout/back, uploads, rejected drafts, unresolved comparisons, Hindi draft preservation, keyboard focus, contrast and phone menu. Test denied microphone permission and corrected transcripts.
- Independent safety, language, catalogue and older-adult accessibility review remain open. Collect reviewer outcomes and corrections. Never infer medication times from frequency alone.
- Full backend deployment still needs a reviewed hosting target and secrets, runtime isolation, TLS, access-control review, dependency review, rate and upload limits, private model endpoints, single worker coordination, redacted logs, restore drills, monitoring and rollback tests. Do not expose the development server. The static demo does not validate this deployment.
